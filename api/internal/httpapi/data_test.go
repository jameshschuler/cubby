package httpapi

import (
	"net/http"
	"slices"
	"testing"
	"time"

	"github.com/jameshschuler/cubby/api/internal/db"
)

func scheduledGoal(cents int64, day string, startAt time.Time) db.Goal {
	return db.Goal{
		ID:                      goalID,
		UserID:                  testUser.ID,
		Name:                    "Roth IRA",
		TargetCents:             700000,
		IsRecurring:             true,
		Period:                  db.PeriodMonth,
		AutoContributionCents:   &cents,
		AutoContributionDay:     &day,
		AutoContributionStartAt: startAt,
	}
}

func TestGetDataNeedsATimeZone(t *testing.T) {
	srv := newTestServer(t, &fakeStore{})

	for _, path := range []string{"/api/v1/data", "/api/v1/data?timeZone=Mars/Olympus", "/api/v1/data?timeZone=Local"} {
		send(t, srv, http.MethodGet, path, "").want(t, http.StatusBadRequest)
	}
}

func TestGetDataRecordsDueContributions(t *testing.T) {
	store := &fakeStore{goals: []db.Goal{scheduledGoal(58300, "15", time.Date(2026, 10, 20, 0, 0, 0, 0, time.UTC))}}
	srv := newTestServer(t, store)

	send(t, srv, http.MethodGet, "/api/v1/data?timeZone=America/New_York", "").want(t, http.StatusOK)

	if store.recorded == nil {
		t.Fatal("no contributions recorded")
	}
	if !slices.Equal(store.recorded.AmountsCents, []int64{58300}) {
		t.Errorf("amounts = %v, want [58300]", store.recorded.AmountsCents)
	}
	if !slices.Equal(store.recorded.Periods, []string{"month"}) {
		t.Errorf("periods = %v, want [month]", store.recorded.Periods)
	}
	if got := store.recorded.PeriodStarts[0].Format(time.DateOnly); got != "2026-11-01" {
		t.Errorf("period start = %s, want 2026-11-01", got)
	}
	if got := store.recorded.EventDates[0].UTC(); !got.Equal(time.Date(2026, 11, 15, 17, 0, 0, 0, time.UTC)) {
		t.Errorf("event date = %s, want noon on Nov 15 in New York", got)
	}
}

func TestGetDataSkipsSavingWhenNothingIsDue(t *testing.T) {
	store := &fakeStore{goals: []db.Goal{
		{ID: goalID, Name: "New laptop", TargetCents: 180000, Period: db.PeriodMonth},
		scheduledGoal(10000, "20", testNow),
	}}
	srv := newTestServer(t, store)

	send(t, srv, http.MethodGet, "/api/v1/data?timeZone=UTC", "").want(t, http.StatusOK)

	if store.recorded != nil {
		t.Fatalf("recorded %+v, want nothing", store.recorded)
	}
}

func TestGetDataRecordsNothingForAnEndedGoal(t *testing.T) {
	goal := scheduledGoal(58300, "15", time.Date(2026, 10, 20, 0, 0, 0, 0, time.UTC))
	endedAt := time.Date(2026, 10, 25, 0, 0, 0, 0, time.UTC)
	goal.EndedAt = &endedAt
	store := &fakeStore{goals: []db.Goal{goal}}
	srv := newTestServer(t, store)

	send(t, srv, http.MethodGet, "/api/v1/data?timeZone=UTC", "").want(t, http.StatusOK)

	if store.recorded != nil {
		t.Fatalf("recorded %+v, want nothing after the goal ended", store.recorded)
	}
}

func TestGetDataReturnsEverythingTheAppShows(t *testing.T) {
	store := &fakeStore{
		goals: []db.Goal{{
			ID: goalID, Name: "Emergency fund", Institution: "Ally", TargetCents: 250000, Period: db.PeriodMonth,
			AccountType: db.NullAccountType{AccountType: "hysa", Valid: true},
		}},
		events: []db.ProgressEvent{{
			ID: eventID, GoalID: goalID, AmountCents: 20000, Source: db.ProgressSourceManual,
			EventDate: time.Date(2026, 11, 3, 12, 0, 0, 0, time.UTC),
		}},
		settings: db.Settings{SavingsTargetMode: "rate", TargetRateBPS: 1500, IncomeFrequency: "monthly"},
	}
	srv := newTestServer(t, store)

	res := send(t, srv, http.MethodGet, "/api/v1/data?timeZone=UTC", "")

	res.want(t, http.StatusOK)
	var got appDataResponse
	res.decode(t, &got)
	if len(got.Goals) != 1 || got.Goals[0].Institution != "Ally" || *got.Goals[0].AccountType != "hysa" {
		t.Errorf("goals = %+v", got.Goals)
	}
	if len(got.ProgressEvents) != 1 || got.ProgressEvents[0].AmountCents != 20000 {
		t.Errorf("progress = %+v", got.ProgressEvents)
	}
	if got.Settings.TargetRateBPS != 1500 {
		t.Errorf("settings = %+v", got.Settings)
	}
}

func TestGetDataSendsEmptyListsForANewUser(t *testing.T) {
	srv := newTestServer(t, &fakeStore{})

	res := send(t, srv, http.MethodGet, "/api/v1/data?timeZone=UTC", "")

	res.want(t, http.StatusOK)
	var got map[string]any
	res.decode(t, &got)
	if got["goals"] == nil || got["progressEvents"] == nil {
		t.Fatalf("body = %s, want empty lists", res.body)
	}
}

func TestDeleteDataErasesTheUsersData(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)

	send(t, srv, http.MethodDelete, "/api/v1/data", "").want(t, http.StatusNoContent)

	if store.deletedUser != testUser.ID {
		t.Fatalf("deleted user = %s, want %s", store.deletedUser, testUser.ID)
	}
}
