package httpapi

import (
	"errors"
	"fmt"
	"net/http"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jameshschuler/cubby/api/internal/auth"
	"github.com/jameshschuler/cubby/api/internal/db"
	"github.com/jameshschuler/cubby/api/internal/httpjson"
)

func (s *Server) addProgress(w http.ResponseWriter, r *http.Request) error {
	goalID, err := goalIDParam(r)
	if err != nil {
		return err
	}
	var body struct {
		AmountCents int64     `json:"amountCents"`
		EventDate   time.Time `json:"eventDate"`
	}
	if err := decodeJSON(w, r, &body); err != nil {
		return err
	}
	if body.AmountCents == 0 {
		return badRequest("amountCents must not be 0")
	}
	if body.EventDate.IsZero() {
		return badRequest("eventDate is required")
	}

	event, err := s.store.CreateProgressEvent(r.Context(), db.CreateProgressEventParams{
		UserID:      auth.FromContext(r.Context()).ID,
		GoalID:      goalID,
		AmountCents: body.AmountCents,
		EventDate:   body.EventDate,
	})
	if errors.Is(err, pgx.ErrNoRows) {
		return errGoalNotFound
	}
	if err != nil {
		return fmt.Errorf("add progress: %w", err)
	}
	httpjson.Write(w, http.StatusCreated, newProgressEventResponse(event))
	return nil
}

// replaceProgress sets a goal's total from `from` up to `to` (or for all time, without them).
func (s *Server) replaceProgress(w http.ResponseWriter, r *http.Request) error {
	goalID, err := goalIDParam(r)
	if err != nil {
		return err
	}
	var body struct {
		AmountCents int64      `json:"amountCents"`
		EventDate   time.Time  `json:"eventDate"`
		From        *time.Time `json:"from"`
		To          *time.Time `json:"to"`
	}
	if err := decodeJSON(w, r, &body); err != nil {
		return err
	}
	if body.EventDate.IsZero() {
		return badRequest("eventDate is required")
	}
	if (body.From == nil) != (body.To == nil) || (body.From != nil && !body.From.Before(*body.To)) {
		return badRequest("from and to must both be set, with from before to, or both left out")
	}
	if body.From != nil && (body.EventDate.Before(*body.From) || !body.EventDate.Before(*body.To)) {
		return badRequest("eventDate must be between from and to")
	}
	if err := s.recordDueForGoal(r, goalID); err != nil {
		return err
	}

	err = s.store.ReplaceProgress(r.Context(), db.ReplaceProgressParams{
		UserID:      auth.FromContext(r.Context()).ID,
		GoalID:      goalID,
		AmountCents: body.AmountCents,
		EventDate:   body.EventDate,
		FromDate:    body.From,
		ToDate:      body.To,
	})
	if errors.Is(err, pgx.ErrNoRows) {
		return errGoalNotFound
	}
	if err != nil {
		return fmt.Errorf("replace progress: %w", err)
	}
	w.WriteHeader(http.StatusNoContent)
	return nil
}
