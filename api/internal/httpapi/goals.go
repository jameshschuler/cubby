package httpapi

import (
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jameshschuler/cubby/api/internal/auth"
	"github.com/jameshschuler/cubby/api/internal/db"
	"github.com/jameshschuler/cubby/api/internal/httpjson"
	"github.com/jameshschuler/cubby/api/internal/schedule"
)

const maxTextLength = 100

var errGoalNotFound = notFound("goal not found")

type goalInput struct {
	Name                  string          `json:"name"`
	Institution           string          `json:"institution"`
	AccountType           *db.AccountType `json:"accountType"`
	TargetCents           int64           `json:"targetCents"`
	IsRecurring           bool            `json:"isRecurring"`
	Period                db.Period       `json:"period"`
	AutoContributionCents *int64          `json:"autoContributionCents"`
	AutoContributionDay   *string         `json:"autoContributionDay"`
}

func (s *Server) createGoal(w http.ResponseWriter, r *http.Request) error {
	params, err := decodeGoal(w, r)
	if err != nil {
		return err
	}
	goal, err := s.store.CreateGoal(r.Context(), params)
	if err != nil {
		return fmt.Errorf("create goal: %w", err)
	}
	httpjson.Write(w, http.StatusCreated, newGoalResponse(goal))
	return nil
}

func (s *Server) updateGoal(w http.ResponseWriter, r *http.Request) error {
	goalID, err := goalIDParam(r)
	if err != nil {
		return err
	}
	params, err := decodeGoal(w, r)
	if err != nil {
		return err
	}
	due, err := s.dueFunc(r)
	if err != nil {
		return err
	}
	goal, err := s.store.SaveGoal(r.Context(), db.UpdateGoalParams{
		ID:                    goalID,
		UserID:                params.UserID,
		Name:                  params.Name,
		Institution:           params.Institution,
		AccountType:           params.AccountType,
		TargetCents:           params.TargetCents,
		IsRecurring:           params.IsRecurring,
		Period:                params.Period,
		AutoContributionCents: params.AutoContributionCents,
		AutoContributionDay:   params.AutoContributionDay,
	}, due)
	if errors.Is(err, pgx.ErrNoRows) {
		return errGoalNotFound
	}
	if err != nil {
		return fmt.Errorf("update goal: %w", err)
	}
	httpjson.Write(w, http.StatusOK, newGoalResponse(goal))
	return nil
}

func (s *Server) deleteGoal(w http.ResponseWriter, r *http.Request) error {
	goalID, err := goalIDParam(r)
	if err != nil {
		return err
	}
	keepHistory := false
	if value := r.URL.Query().Get("keepHistory"); value != "" {
		if keepHistory, err = strconv.ParseBool(value); err != nil {
			return badRequest("keepHistory must be true or false")
		}
	}
	due, err := s.dueFunc(r)
	if err != nil {
		return err
	}
	if !keepHistory {
		due = nil
	}
	params := db.DeleteGoalParams{ID: goalID, UserID: auth.FromContext(r.Context()).ID}
	err = s.store.RemoveGoal(r.Context(), params, keepHistory, due)
	if errors.Is(err, pgx.ErrNoRows) {
		return errGoalNotFound
	}
	if err != nil {
		return fmt.Errorf("delete goal: %w", err)
	}
	w.WriteHeader(http.StatusNoContent)
	return nil
}

func (s *Server) endGoal(w http.ResponseWriter, r *http.Request) error {
	goalID, err := goalIDParam(r)
	if err != nil {
		return err
	}
	due, err := s.dueFunc(r)
	if err != nil {
		return err
	}
	params := db.MarkGoalEndedParams{ID: goalID, UserID: auth.FromContext(r.Context()).ID}
	goal, err := s.store.EndGoal(r.Context(), params, due)
	if errors.Is(err, pgx.ErrNoRows) {
		return errGoalNotFound
	}
	if err != nil {
		return fmt.Errorf("end goal: %w", err)
	}
	httpjson.Write(w, http.StatusOK, newGoalResponse(goal))
	return nil
}

func (s *Server) resumeGoal(w http.ResponseWriter, r *http.Request) error {
	goalID, err := goalIDParam(r)
	if err != nil {
		return err
	}
	goal, err := s.store.ResumeGoal(r.Context(), db.ResumeGoalParams{ID: goalID, UserID: auth.FromContext(r.Context()).ID})
	if errors.Is(err, pgx.ErrNoRows) {
		return errGoalNotFound
	}
	if err != nil {
		return fmt.Errorf("resume goal: %w", err)
	}
	httpjson.Write(w, http.StatusOK, newGoalResponse(goal))
	return nil
}

func goalIDParam(r *http.Request) (uuid.UUID, error) {
	goalID, err := uuid.Parse(chi.URLParam(r, "goalID"))
	if err != nil {
		return uuid.Nil, errGoalNotFound
	}
	return goalID, nil
}

func decodeGoal(w http.ResponseWriter, r *http.Request) (db.CreateGoalParams, error) {
	var body goalInput
	if err := decodeJSON(w, r, &body); err != nil {
		return db.CreateGoalParams{}, err
	}
	params, err := body.validate()
	params.UserID = auth.FromContext(r.Context()).ID
	return params, err
}

func (in goalInput) validate() (db.CreateGoalParams, error) {
	name := strings.TrimSpace(in.Name)
	if name == "" {
		return db.CreateGoalParams{}, badRequest("name is required")
	}
	institution := strings.TrimSpace(in.Institution)
	if utf8.RuneCountInString(name) > maxTextLength || utf8.RuneCountInString(institution) > maxTextLength {
		return db.CreateGoalParams{}, badRequest("name and institution must be 100 characters or fewer")
	}
	if in.AccountType != nil && !in.AccountType.Valid() {
		return db.CreateGoalParams{}, badRequest("accountType is not a known account type")
	}
	if in.TargetCents <= 0 {
		return db.CreateGoalParams{}, badRequest("targetCents must be greater than 0")
	}
	if !in.Period.Valid() {
		return db.CreateGoalParams{}, badRequest("period must be week, month or year")
	}
	day, err := in.contributionDay()
	if err != nil {
		return db.CreateGoalParams{}, err
	}

	params := db.CreateGoalParams{
		Name:                  name,
		Institution:           institution,
		TargetCents:           in.TargetCents,
		IsRecurring:           in.IsRecurring,
		Period:                in.Period,
		AutoContributionCents: in.AutoContributionCents,
		AutoContributionDay:   day,
	}
	if in.AccountType != nil {
		params.AccountType = db.NullAccountType{AccountType: *in.AccountType, Valid: true}
	}
	return params, nil
}

// contributionDay checks the scheduled contribution and returns its day, using the period's
// default day when none is given.
func (in goalInput) contributionDay() (*string, error) {
	if in.AutoContributionCents == nil {
		if in.AutoContributionDay != nil {
			return nil, badRequest("autoContributionDay needs autoContributionCents")
		}
		return nil, nil
	}
	if !in.IsRecurring {
		return nil, badRequest("only recurring goals can have a scheduled contribution")
	}
	if *in.AutoContributionCents <= 0 {
		return nil, badRequest("autoContributionCents must be greater than 0")
	}
	if in.AutoContributionDay == nil {
		day := schedule.DefaultDay(in.Period)
		return &day, nil
	}
	if _, err := schedule.ParseDay(in.Period, *in.AutoContributionDay); err != nil {
		return nil, badRequest("autoContributionDay doesn't fit the period")
	}
	return in.AutoContributionDay, nil
}
