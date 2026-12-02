package httpapi

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jameshschuler/cubby/api/internal/auth"
	"github.com/jameshschuler/cubby/api/internal/db"
	"github.com/jameshschuler/cubby/api/internal/httpjson"
	"github.com/jameshschuler/cubby/api/internal/schedule"
)

// getData records the scheduled contributions that have come due in the user's time zone, then
// returns everything the app shows.
func (s *Server) getData(w http.ResponseWriter, r *http.Request) error {
	loc, err := timeZone(r.URL.Query().Get("timeZone"))
	if err != nil {
		return err
	}
	ctx := r.Context()
	userID := auth.FromContext(ctx).ID

	goals, err := s.store.ListGoals(ctx, userID)
	if err != nil {
		return fmt.Errorf("list goals: %w", err)
	}
	if err := s.recordDue(ctx, userID, goals, loc); err != nil {
		return err
	}
	events, err := s.store.ListProgressEvents(ctx, userID)
	if err != nil {
		return fmt.Errorf("list progress: %w", err)
	}
	settings, err := s.store.GetOrCreateSettings(ctx, userID)
	if err != nil {
		return fmt.Errorf("load settings: %w", err)
	}

	httpjson.Write(w, http.StatusOK, newAppDataResponse(goals, events, settings))
	return nil
}

func (s *Server) deleteData(w http.ResponseWriter, r *http.Request) error {
	if err := s.store.DeleteUserData(r.Context(), auth.FromContext(r.Context()).ID); err != nil {
		return fmt.Errorf("delete user data: %w", err)
	}
	w.WriteHeader(http.StatusNoContent)
	return nil
}

func (s *Server) recordDue(ctx context.Context, userID uuid.UUID, goals []db.Goal, loc *time.Location) error {
	due, err := dueContributions(userID, goals, s.now(), loc)
	if err != nil {
		return err
	}
	if len(due.GoalIDs) == 0 {
		return nil
	}
	if err := s.store.RecordAutomaticContributions(ctx, due); err != nil {
		return fmt.Errorf("record scheduled contributions: %w", err)
	}
	return nil
}

// recordDueForGoal runs before a change to a goal's schedule or progress, so contributions that
// came due since the last load are counted under the schedule they came due on.
func (s *Server) recordDueForGoal(r *http.Request, goalID uuid.UUID) error {
	loc, err := timeZone(r.URL.Query().Get("timeZone"))
	if err != nil {
		return err
	}
	userID := auth.FromContext(r.Context()).ID
	goal, err := s.store.GetGoal(r.Context(), db.GetGoalParams{ID: goalID, UserID: userID})
	if errors.Is(err, pgx.ErrNoRows) {
		return errGoalNotFound
	}
	if err != nil {
		return fmt.Errorf("get goal: %w", err)
	}
	return s.recordDue(r.Context(), userID, []db.Goal{goal}, loc)
}

func timeZone(name string) (*time.Location, error) {
	if name == "" || name == "Local" {
		return nil, badRequest("timeZone must be an IANA time zone, like America/New_York")
	}
	loc, err := time.LoadLocation(name)
	if err != nil {
		return nil, badRequest("timeZone must be an IANA time zone, like America/New_York")
	}
	return loc, nil
}

// dueContributions lists every scheduled contribution up to now. Ones already recorded are
// skipped when they're saved.
func dueContributions(userID uuid.UUID, goals []db.Goal, now time.Time, loc *time.Location) (db.RecordAutomaticContributionsParams, error) {
	due := db.RecordAutomaticContributionsParams{UserID: userID}
	for _, goal := range goals {
		if goal.AutoContributionCents == nil || goal.AutoContributionDay == nil {
			continue
		}
		day, err := schedule.ParseDay(goal.Period, *goal.AutoContributionDay)
		if err != nil {
			return due, fmt.Errorf("goal %s: %w", goal.ID, err)
		}
		for _, c := range day.Due(goal.AutoContributionStartAt, now, loc) {
			due.GoalIDs = append(due.GoalIDs, goal.ID)
			due.AmountsCents = append(due.AmountsCents, *goal.AutoContributionCents)
			due.EventDates = append(due.EventDates, c.At)
			due.Periods = append(due.Periods, string(goal.Period))
			due.PeriodStarts = append(due.PeriodStarts, c.PeriodStart)
		}
	}
	return due, nil
}
