package httpapi

import (
	"errors"
	"fmt"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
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

var errProgressNotFound = notFound("contribution not found")

func (s *Server) updateProgress(w http.ResponseWriter, r *http.Request) error {
	eventID, err := eventIDParam(r)
	if err != nil {
		return err
	}
	var body struct {
		AmountCents *int64 `json:"amountCents"`
	}
	if err := decodeJSON(w, r, &body); err != nil {
		return err
	}
	if body.AmountCents == nil {
		return badRequest("amountCents is required")
	}

	event, err := s.store.UpdateProgressAmount(r.Context(), db.UpdateProgressAmountParams{
		ID:          eventID,
		UserID:      auth.FromContext(r.Context()).ID,
		AmountCents: *body.AmountCents,
	})
	if errors.Is(err, pgx.ErrNoRows) {
		return errProgressNotFound
	}
	if err != nil {
		return fmt.Errorf("update progress: %w", err)
	}
	httpjson.Write(w, http.StatusOK, newProgressEventResponse(event))
	return nil
}

func (s *Server) deleteProgress(w http.ResponseWriter, r *http.Request) error {
	eventID, err := eventIDParam(r)
	if err != nil {
		return err
	}

	source, err := s.store.DeleteManualProgressEvent(r.Context(), db.DeleteManualProgressEventParams{
		ID:     eventID,
		UserID: auth.FromContext(r.Context()).ID,
	})
	if errors.Is(err, pgx.ErrNoRows) {
		return errProgressNotFound
	}
	if err != nil {
		return fmt.Errorf("delete progress: %w", err)
	}
	if source == db.ProgressSourceAutomatic {
		return conflict("scheduled contributions can't be deleted; set the amount to 0 instead")
	}
	w.WriteHeader(http.StatusNoContent)
	return nil
}

func eventIDParam(r *http.Request) (uuid.UUID, error) {
	eventID, err := uuid.Parse(chi.URLParam(r, "eventID"))
	if err != nil {
		return uuid.Nil, errProgressNotFound
	}
	return eventID, nil
}
