package db

import (
	"context"
	"errors"
	"os"
	"sync"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

// These tests need a migrated database, so they run only when TEST_DATABASE_URL is set.
func newTestStore(t *testing.T) (*Store, uuid.UUID) {
	t.Helper()
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}
	ctx := context.Background()
	pool, err := NewPool(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)

	userID := uuid.New()
	if _, err := pool.Exec(ctx, "insert into auth.users (id) values ($1)", userID); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if _, err := pool.Exec(context.Background(), "delete from auth.users where id = $1", userID); err != nil {
			t.Error(err)
		}
	})
	return NewStore(pool), userID
}

func createMonthlyGoal(t *testing.T, store *Store, userID uuid.UUID) Goal {
	t.Helper()
	cents, day := int64(20000), "15"
	goal, err := store.CreateGoal(context.Background(), CreateGoalParams{
		UserID: userID, Name: "Emergency fund", TargetCents: 250000, IsRecurring: true,
		Period: PeriodMonth, AutoContributionCents: &cents, AutoContributionDay: &day,
	})
	if err != nil {
		t.Fatal(err)
	}
	return goal
}

func addManual(t *testing.T, store *Store, userID, goalID uuid.UUID, cents int64, at time.Time) {
	t.Helper()
	_, err := store.CreateProgressEvent(context.Background(), CreateProgressEventParams{
		UserID: userID, GoalID: goalID, AmountCents: cents, EventDate: at,
	})
	if err != nil {
		t.Fatal(err)
	}
}

func recordContribution(t *testing.T, store *Store, userID, goalID uuid.UUID, period Period, cents int64, periodStart, at time.Time) {
	t.Helper()
	err := store.RecordAutomaticContributions(context.Background(), RecordAutomaticContributionsParams{
		UserID: userID, GoalIDs: []uuid.UUID{goalID}, AmountsCents: []int64{cents},
		EventDates: []time.Time{at}, Periods: []string{string(period)}, PeriodStarts: []time.Time{periodStart},
	})
	if err != nil {
		t.Fatal(err)
	}
}

func progressTotal(t *testing.T, store *Store, userID uuid.UUID) (int64, int) {
	t.Helper()
	events, err := store.ListProgressEvents(context.Background(), userID)
	if err != nil {
		t.Fatal(err)
	}
	var total int64
	for _, event := range events {
		total += event.AmountCents
	}
	return total, len(events)
}

func TestCreateGoalCompletesOnboarding(t *testing.T) {
	store, userID := newTestStore(t)

	createMonthlyGoal(t, store, userID)

	settings, err := store.GetOrCreateSettings(context.Background(), userID)
	if err != nil {
		t.Fatal(err)
	}
	if !settings.HasCompletedOnboarding {
		t.Fatal("onboarding not completed")
	}
}

func TestRecordAutomaticContributionsOncePerPeriod(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	november := time.Date(2026, 11, 1, 0, 0, 0, 0, time.UTC)

	recordContribution(t, store, userID, goal.ID, PeriodMonth, 20000, november, time.Date(2026, 11, 15, 17, 0, 0, 0, time.UTC))
	recordContribution(t, store, userID, goal.ID, PeriodMonth, 20000, november, time.Date(2026, 11, 20, 17, 0, 0, 0, time.UTC))

	if total, count := progressTotal(t, store, userID); total != 20000 || count != 1 {
		t.Fatalf("total = %d over %d events, want 20000 over 1", total, count)
	}
}

func TestRecordAutomaticContributionsSkipsGoalsThatAreGoneOrNotTheUsers(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	_, otherUser := newTestStore(t)
	november := time.Date(2026, 11, 1, 0, 0, 0, 0, time.UTC)
	if err := store.RemoveGoal(context.Background(), DeleteGoalParams{ID: goal.ID, UserID: userID}, false, nil); err != nil {
		t.Fatal(err)
	}
	stillThere := createMonthlyGoal(t, store, userID)

	recordContribution(t, store, userID, goal.ID, PeriodMonth, 20000, november, time.Date(2026, 11, 15, 17, 0, 0, 0, time.UTC))
	recordContribution(t, store, otherUser, stillThere.ID, PeriodMonth, 20000, november, time.Date(2026, 11, 15, 17, 0, 0, 0, time.UTC))

	if _, count := progressTotal(t, store, userID); count != 0 {
		t.Fatalf("%d events recorded, want none", count)
	}
	if _, count := progressTotal(t, store, otherUser); count != 0 {
		t.Fatalf("%d events recorded for another user's goal, want none", count)
	}
}

func TestRecordAutomaticContributionsAtTheSameTime(t *testing.T) {
	store, userID := newTestStore(t)
	first := createMonthlyGoal(t, store, userID)
	second := createMonthlyGoal(t, store, userID)
	november := time.Date(2026, 11, 1, 0, 0, 0, 0, time.UTC)
	at := time.Date(2026, 11, 15, 17, 0, 0, 0, time.UTC)
	both := func(ids ...uuid.UUID) RecordAutomaticContributionsParams {
		return RecordAutomaticContributionsParams{
			UserID: userID, GoalIDs: ids, AmountsCents: []int64{20000, 20000},
			EventDates: []time.Time{at, at}, Periods: []string{"month", "month"},
			PeriodStarts: []time.Time{november, november},
		}
	}

	var wg sync.WaitGroup
	errs := make(chan error, 20)
	for i := range 20 {
		arg := both(first.ID, second.ID)
		if i%2 == 1 {
			arg = both(second.ID, first.ID)
		}
		wg.Go(func() {
			errs <- store.RecordAutomaticContributions(context.Background(), arg)
		})
	}
	wg.Wait()
	close(errs)

	for err := range errs {
		if err != nil {
			t.Fatal(err)
		}
	}
	if total, count := progressTotal(t, store, userID); total != 40000 || count != 2 {
		t.Fatalf("total = %d over %d events, want 40000 over 2", total, count)
	}
}

func TestRecordAutomaticContributionsAfterAFrequencyChange(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	january := time.Date(2027, 1, 1, 0, 0, 0, 0, time.UTC)

	recordContribution(t, store, userID, goal.ID, PeriodMonth, 20000, january, time.Date(2027, 1, 1, 17, 0, 0, 0, time.UTC))
	recordContribution(t, store, userID, goal.ID, PeriodYear, 700000, january, time.Date(2027, 1, 20, 17, 0, 0, 0, time.UTC))

	if total, count := progressTotal(t, store, userID); total != 720000 || count != 2 {
		t.Fatalf("total = %d over %d events, want 720000 over 2", total, count)
	}
}

func TestUpdateGoalRestartsAChangedSchedule(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	ctx := context.Background()
	if _, err := store.pool.Exec(ctx, "update cubby.goals set auto_contribution_start_at = '2026-01-01' where id = $1", goal.ID); err != nil {
		t.Fatal(err)
	}
	update := UpdateGoalParams{
		ID: goal.ID, UserID: userID, Name: "Rainy day fund", TargetCents: 300000, IsRecurring: true,
		Period: PeriodMonth, AutoContributionCents: goal.AutoContributionCents, AutoContributionDay: goal.AutoContributionDay,
	}

	renamed, err := store.UpdateGoal(ctx, update)
	if err != nil {
		t.Fatal(err)
	}
	if !renamed.AutoContributionStartAt.Equal(time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)) {
		t.Fatalf("start = %s, want unchanged when only the name changes", renamed.AutoContributionStartAt)
	}

	day := "20"
	update.AutoContributionDay = &day
	moved, err := store.UpdateGoal(ctx, update)
	if err != nil {
		t.Fatal(err)
	}
	if time.Since(moved.AutoContributionStartAt) > time.Minute {
		t.Fatalf("start = %s, want now when the day changes", moved.AutoContributionStartAt)
	}
}

func TestCreateProgressEventOnAnotherUsersGoal(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	_, otherUser := newTestStore(t)

	_, err := store.CreateProgressEvent(context.Background(), CreateProgressEventParams{
		UserID: otherUser, GoalID: goal.ID, AmountCents: 100, EventDate: time.Now(),
	})

	if !errors.Is(err, pgx.ErrNoRows) {
		t.Fatalf("err = %v, want pgx.ErrNoRows", err)
	}
}

func TestRemoveGoal(t *testing.T) {
	for _, keepHistory := range []bool{true, false} {
		store, userID := newTestStore(t)
		goal := createMonthlyGoal(t, store, userID)
		addManual(t, store, userID, goal.ID, 5000, time.Now())

		if err := store.RemoveGoal(context.Background(), DeleteGoalParams{ID: goal.ID, UserID: userID}, keepHistory, nil); err != nil {
			t.Fatal(err)
		}

		_, count := progressTotal(t, store, userID)
		if keepHistory != (count == 1) {
			t.Errorf("keepHistory = %v left %d events", keepHistory, count)
		}
	}
}

func TestRemoveGoalThatIsntTheUsers(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	_, otherUser := newTestStore(t)

	err := store.RemoveGoal(context.Background(), DeleteGoalParams{ID: goal.ID, UserID: otherUser}, false, nil)

	if !errors.Is(err, pgx.ErrNoRows) {
		t.Fatalf("err = %v, want pgx.ErrNoRows", err)
	}
	if _, count := progressTotal(t, store, userID); count != 0 {
		t.Fatal("unexpected progress")
	}
}

func TestSettings(t *testing.T) {
	store, userID := newTestStore(t)
	ctx := context.Background()

	defaults, err := store.GetOrCreateSettings(ctx, userID)
	if err != nil {
		t.Fatal(err)
	}
	if defaults.TargetRateBPS != 1500 || defaults.SavingsTargetMode != SavingsTargetModeRate {
		t.Fatalf("defaults = %+v", defaults)
	}

	income := int64(500000)
	saved, err := store.SaveSettings(ctx, UpdateSettingsParams{UserID: userID, IncomeCents: &income})
	if err != nil {
		t.Fatal(err)
	}
	if saved.IncomeCents != 500000 || saved.TargetRateBPS != 1500 {
		t.Fatalf("saved = %+v, want only income changed", saved)
	}

	if _, err := store.RegisterLogoTap(ctx, userID); err != nil {
		t.Fatal(err)
	}
	tapped, err := store.RegisterLogoTap(ctx, userID)
	if err != nil {
		t.Fatal(err)
	}
	if tapped.LogoTapCount != 2 {
		t.Fatalf("logo taps = %d, want 2", tapped.LogoTapCount)
	}
}

func TestDeleteUserData(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	addManual(t, store, userID, goal.ID, 5000, time.Now())
	ctx := context.Background()

	if err := store.DeleteUserData(ctx, userID); err != nil {
		t.Fatal(err)
	}

	goals, err := store.ListGoals(ctx, userID)
	if err != nil {
		t.Fatal(err)
	}
	if _, count := progressTotal(t, store, userID); len(goals) != 0 || count != 0 {
		t.Fatalf("%d goals and %d events left", len(goals), count)
	}
	var settingsRows int
	if err := store.pool.QueryRow(ctx, "select count(*) from cubby.settings where user_id = $1", userID).Scan(&settingsRows); err != nil {
		t.Fatal(err)
	}
	if settingsRows != 0 {
		t.Fatal("settings left")
	}
}

func newUser(t *testing.T, store *Store) uuid.UUID {
	t.Helper()
	userID := uuid.New()
	if _, err := store.pool.Exec(context.Background(), "insert into auth.users (id) values ($1)", userID); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if _, err := store.pool.Exec(context.Background(), "delete from auth.users where id = $1", userID); err != nil {
			t.Error(err)
		}
	})
	return userID
}

func saveIncome(t *testing.T, store *Store, userID uuid.UUID, cents int64, onboarded bool) {
	t.Helper()
	if _, err := store.SaveSettings(context.Background(), UpdateSettingsParams{UserID: userID, IncomeCents: &cents, HasCompletedOnboarding: &onboarded}); err != nil {
		t.Fatal(err)
	}
}

func TestMoveUserData(t *testing.T) {
	store, guest := newTestStore(t)
	account := newUser(t, store)
	ctx := context.Background()
	goal := createMonthlyGoal(t, store, guest)
	addManual(t, store, guest, goal.ID, 5000, time.Now())

	if err := store.MoveUserData(ctx, guest, account); err != nil {
		t.Fatal(err)
	}

	goals, err := store.ListGoals(ctx, account)
	if err != nil {
		t.Fatal(err)
	}
	if total, _ := progressTotal(t, store, account); len(goals) != 1 || goals[0].ID != goal.ID || total != 5000 {
		t.Fatalf("account has %d goals and %d cents of progress, want the guest's goal and 5000", len(goals), total)
	}
	guestGoals, err := store.ListGoals(ctx, guest)
	if err != nil {
		t.Fatal(err)
	}
	var guestSettings int
	if err := store.pool.QueryRow(ctx, "select count(*) from cubby.settings where user_id = $1", guest).Scan(&guestSettings); err != nil {
		t.Fatal(err)
	}
	if _, count := progressTotal(t, store, guest); len(guestGoals) != 0 || count != 0 || guestSettings != 0 {
		t.Fatalf("guest still has %d goals, %d events and %d settings rows", len(guestGoals), count, guestSettings)
	}
}

func TestMoveUserDataSettings(t *testing.T) {
	tests := []struct {
		name             string
		accountOnboarded *bool
		want             int64
	}{
		{"an account with no settings takes the guest's", nil, 400000},
		{"an account that hasn't onboarded takes the guest's", new(false), 400000},
		{"an account that has onboarded keeps its own", new(true), 900000},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			store, guest := newTestStore(t)
			account := newUser(t, store)
			ctx := context.Background()
			saveIncome(t, store, guest, 400000, true)
			if tt.accountOnboarded != nil {
				saveIncome(t, store, account, 900000, *tt.accountOnboarded)
			}

			if err := store.MoveUserData(ctx, guest, account); err != nil {
				t.Fatal(err)
			}

			settings, err := store.GetOrCreateSettings(ctx, account)
			if err != nil {
				t.Fatal(err)
			}
			if settings.IncomeCents != tt.want || !settings.HasCompletedOnboarding {
				t.Errorf("income = %d, onboarded = %v, want %d and onboarded", settings.IncomeCents, settings.HasCompletedOnboarding, tt.want)
			}
		})
	}
}

func TestMoveUserDataWithNothingToMove(t *testing.T) {
	store, guest := newTestStore(t)

	if err := store.MoveUserData(context.Background(), guest, newUser(t, store)); err != nil {
		t.Errorf("err = %v, want nil", err)
	}
}

func dueNovember(seen *Goal) DueFunc {
	return func(goal Goal) (RecordAutomaticContributionsParams, error) {
		*seen = goal
		return RecordAutomaticContributionsParams{
			UserID: goal.UserID, GoalIDs: []uuid.UUID{goal.ID}, AmountsCents: []int64{*goal.AutoContributionCents},
			EventDates:   []time.Time{time.Date(2026, 11, 15, 17, 0, 0, 0, time.UTC)},
			Periods:      []string{string(goal.Period)},
			PeriodStarts: []time.Time{time.Date(2026, 11, 1, 0, 0, 0, 0, time.UTC)},
		}, nil
	}
}

func TestSaveGoalRecordsWhatTheOldScheduleMadeDue(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	var seen Goal

	saved, err := store.SaveGoal(context.Background(), UpdateGoalParams{
		ID: goal.ID, UserID: userID, Name: goal.Name, TargetCents: goal.TargetCents, IsRecurring: true, Period: PeriodMonth,
	}, dueNovember(&seen))
	if err != nil {
		t.Fatal(err)
	}

	if seen.AutoContributionCents == nil || *seen.AutoContributionCents != 20000 {
		t.Fatalf("due saw %+v, want the schedule from before the change", seen)
	}
	if saved.AutoContributionCents != nil {
		t.Fatalf("saved %+v, want the schedule turned off", saved)
	}
	if total, count := progressTotal(t, store, userID); total != 20000 || count != 1 {
		t.Fatalf("total = %d over %d events, want November's 20000", total, count)
	}
}

func TestEndGoalRecordsWhatCameDueAndKeepsHistory(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	addManual(t, store, userID, goal.ID, 5000, time.Now())
	var seen Goal

	ended, err := store.EndGoal(context.Background(), MarkGoalEndedParams{ID: goal.ID, UserID: userID}, dueNovember(&seen))
	if err != nil {
		t.Fatal(err)
	}

	if ended.EndedAt == nil || time.Since(*ended.EndedAt) > time.Minute {
		t.Fatalf("endedAt = %v, want now", ended.EndedAt)
	}
	if total, count := progressTotal(t, store, userID); total != 25000 || count != 2 {
		t.Fatalf("total = %d over %d events, want the history plus November's 20000", total, count)
	}
}

func TestEndGoalKeepsTheFirstEndDate(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	arg := MarkGoalEndedParams{ID: goal.ID, UserID: userID}
	first, err := store.EndGoal(context.Background(), arg, nil)
	if err != nil {
		t.Fatal(err)
	}

	again, err := store.EndGoal(context.Background(), arg, nil)
	if err != nil {
		t.Fatal(err)
	}

	if !again.EndedAt.Equal(*first.EndedAt) {
		t.Fatalf("endedAt = %s, want the first %s", again.EndedAt, first.EndedAt)
	}
}

func TestEndGoalThatIsntTheUsers(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	_, otherUser := newTestStore(t)

	_, err := store.EndGoal(context.Background(), MarkGoalEndedParams{ID: goal.ID, UserID: otherUser}, nil)

	if !errors.Is(err, pgx.ErrNoRows) {
		t.Fatalf("err = %v, want pgx.ErrNoRows", err)
	}
}

func TestResumeGoalRestartsTheSchedule(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	ctx := context.Background()
	if _, err := store.pool.Exec(ctx, "update cubby.goals set ended_at = '2026-03-01', auto_contribution_start_at = '2026-01-01' where id = $1", goal.ID); err != nil {
		t.Fatal(err)
	}

	resumed, err := store.ResumeGoal(ctx, ResumeGoalParams{ID: goal.ID, UserID: userID})
	if err != nil {
		t.Fatal(err)
	}

	if resumed.EndedAt != nil {
		t.Fatalf("endedAt = %s, want none", resumed.EndedAt)
	}
	if time.Since(resumed.AutoContributionStartAt) > time.Minute {
		t.Fatalf("start = %s, want now so the ended months get nothing", resumed.AutoContributionStartAt)
	}
}

func TestResumeGoalThatHasntEndedKeepsTheSchedule(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)

	resumed, err := store.ResumeGoal(context.Background(), ResumeGoalParams{ID: goal.ID, UserID: userID})
	if err != nil {
		t.Fatal(err)
	}

	if !resumed.AutoContributionStartAt.Equal(goal.AutoContributionStartAt) {
		t.Fatalf("start = %s, want unchanged %s", resumed.AutoContributionStartAt, goal.AutoContributionStartAt)
	}
}

func TestRemoveGoalKeepingHistoryRecordsWhatCameDue(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	var seen Goal

	if err := store.RemoveGoal(context.Background(), DeleteGoalParams{ID: goal.ID, UserID: userID}, true, dueNovember(&seen)); err != nil {
		t.Fatal(err)
	}

	if total, count := progressTotal(t, store, userID); total != 20000 || count != 1 {
		t.Fatalf("total = %d over %d events, want November's contribution kept", total, count)
	}
}

func TestChangesToAnotherUsersGoalRecordNothing(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	_, otherUser := newTestStore(t)
	var seen Goal

	_, err := store.SaveGoal(context.Background(), UpdateGoalParams{
		ID: goal.ID, UserID: otherUser, Name: "Mine now", TargetCents: 100, Period: PeriodMonth,
	}, dueNovember(&seen))

	if !errors.Is(err, pgx.ErrNoRows) {
		t.Fatalf("err = %v, want pgx.ErrNoRows", err)
	}
	if seen.ID != uuid.Nil {
		t.Fatal("due ran for another user's goal")
	}
	if _, count := progressTotal(t, store, userID); count != 0 {
		t.Fatalf("%d events recorded, want none", count)
	}
}

func TestDeleteUserDataWaitsForASaveInProgress(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	ctx := context.Background()

	saving, err := store.pool.Begin(ctx)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = saving.Rollback(ctx) }()
	if _, err := store.WithTx(saving).CreateProgressEvent(ctx, CreateProgressEventParams{
		UserID: userID, GoalID: goal.ID, AmountCents: 5000, EventDate: time.Now(),
	}); err != nil {
		t.Fatal(err)
	}

	erased := make(chan error, 1)
	go func() { erased <- store.DeleteUserData(ctx, userID) }()
	waitForBlockedQuery(t, store)
	if err := saving.Commit(ctx); err != nil {
		t.Fatal(err)
	}

	if err := <-erased; err != nil {
		t.Fatal(err)
	}
	if _, count := progressTotal(t, store, userID); count != 0 {
		t.Fatalf("%d events survived the erase, want none", count)
	}
}

func waitForBlockedQuery(t *testing.T, store *Store) {
	t.Helper()
	for range 100 {
		var blocked bool
		err := store.pool.QueryRow(context.Background(),
			"select exists (select from pg_stat_activity where wait_event_type = 'Lock')").Scan(&blocked)
		if err != nil {
			t.Fatal(err)
		}
		if blocked {
			return
		}
		time.Sleep(20 * time.Millisecond)
	}
	t.Fatal("the erase never waited for the save")
}

func onlyEvent(t *testing.T, store *Store, userID uuid.UUID) ProgressEvent {
	t.Helper()
	events, err := store.ListProgressEvents(context.Background(), userID)
	if err != nil {
		t.Fatal(err)
	}
	if len(events) != 1 {
		t.Fatalf("got %d events, want 1", len(events))
	}
	return events[0]
}

func TestUpdateProgressAmount(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	addManual(t, store, userID, goal.ID, 2500, time.Now())
	event := onlyEvent(t, store, userID)

	updated, err := store.UpdateProgressAmount(context.Background(), UpdateProgressAmountParams{
		ID: event.ID, UserID: userID, AmountCents: 4000,
	})

	if err != nil {
		t.Fatal(err)
	}
	if updated.AmountCents != 4000 || !updated.EventDate.Equal(event.EventDate) {
		t.Fatalf("updated %+v", updated)
	}
}

func TestUpdateProgressAmountOfAnotherUsersEntry(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	addManual(t, store, userID, goal.ID, 2500, time.Now())
	event := onlyEvent(t, store, userID)
	_, otherUser := newTestStore(t)

	_, err := store.UpdateProgressAmount(context.Background(), UpdateProgressAmountParams{
		ID: event.ID, UserID: otherUser, AmountCents: 0,
	})

	if !errors.Is(err, pgx.ErrNoRows) {
		t.Fatalf("err = %v, want pgx.ErrNoRows", err)
	}
	if total, _ := progressTotal(t, store, userID); total != 2500 {
		t.Fatalf("total = %d, want 2500", total)
	}
}

func TestDeleteManualProgressEvent(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	addManual(t, store, userID, goal.ID, 2500, time.Now())
	event := onlyEvent(t, store, userID)

	source, err := store.DeleteManualProgressEvent(context.Background(), DeleteManualProgressEventParams{
		ID: event.ID, UserID: userID,
	})

	if err != nil || source != ProgressSourceManual {
		t.Fatalf("source = %q, err = %v", source, err)
	}
	if _, count := progressTotal(t, store, userID); count != 0 {
		t.Fatalf("count = %d, want 0", count)
	}
}

func TestDeleteManualProgressEventKeepsScheduledEntries(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	november := time.Date(2026, 11, 1, 0, 0, 0, 0, time.UTC)
	recordContribution(t, store, userID, goal.ID, PeriodMonth, 20000, november, time.Date(2026, 11, 15, 17, 0, 0, 0, time.UTC))
	event := onlyEvent(t, store, userID)

	source, err := store.DeleteManualProgressEvent(context.Background(), DeleteManualProgressEventParams{
		ID: event.ID, UserID: userID,
	})

	if err != nil || source != ProgressSourceAutomatic {
		t.Fatalf("source = %q, err = %v", source, err)
	}
	if _, count := progressTotal(t, store, userID); count != 1 {
		t.Fatalf("count = %d, want 1", count)
	}
}

func TestDeleteManualProgressEventOfAnotherUsersEntry(t *testing.T) {
	store, userID := newTestStore(t)
	goal := createMonthlyGoal(t, store, userID)
	addManual(t, store, userID, goal.ID, 2500, time.Now())
	event := onlyEvent(t, store, userID)
	_, otherUser := newTestStore(t)

	_, err := store.DeleteManualProgressEvent(context.Background(), DeleteManualProgressEventParams{
		ID: event.ID, UserID: otherUser,
	})

	if !errors.Is(err, pgx.ErrNoRows) {
		t.Fatalf("err = %v, want pgx.ErrNoRows", err)
	}
	if _, count := progressTotal(t, store, userID); count != 1 {
		t.Fatalf("count = %d, want 1", count)
	}
}
