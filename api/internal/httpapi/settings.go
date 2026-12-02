package httpapi

import (
	"fmt"
	"net/http"

	"github.com/jameshschuler/cubby/api/internal/auth"
	"github.com/jameshschuler/cubby/api/internal/db"
	"github.com/jameshschuler/cubby/api/internal/httpjson"
)

const maxRateBPS = 10000

func (s *Server) updateSettings(w http.ResponseWriter, r *http.Request) error {
	var body struct {
		SavingsTargetMode      *db.SavingsTargetMode `json:"savingsTargetMode"`
		TargetRateBPS          *int32                `json:"targetRateBps"`
		YearlyGoalCents        *int64                `json:"yearlyGoalCents"`
		IncomeCents            *int64                `json:"incomeCents"`
		IncomeFrequency        *db.IncomeFrequency   `json:"incomeFrequency"`
		HasCompletedOnboarding *bool                 `json:"hasCompletedOnboarding"`
	}
	if err := decodeJSON(w, r, &body); err != nil {
		return err
	}

	params := db.UpdateSettingsParams{
		UserID:                 auth.FromContext(r.Context()).ID,
		TargetRateBPS:          body.TargetRateBPS,
		YearlyGoalCents:        body.YearlyGoalCents,
		IncomeCents:            body.IncomeCents,
		HasCompletedOnboarding: body.HasCompletedOnboarding,
	}
	if mode := body.SavingsTargetMode; mode != nil {
		if !mode.Valid() {
			return badRequest("savingsTargetMode must be rate or yearly-goal")
		}
		params.SavingsTargetMode = db.NullSavingsTargetMode{SavingsTargetMode: *mode, Valid: true}
	}
	if frequency := body.IncomeFrequency; frequency != nil {
		if !frequency.Valid() {
			return badRequest("incomeFrequency must be monthly or yearly")
		}
		params.IncomeFrequency = db.NullIncomeFrequency{IncomeFrequency: *frequency, Valid: true}
	}
	if rate := body.TargetRateBPS; rate != nil && (*rate < 0 || *rate > maxRateBPS) {
		return badRequest("targetRateBps must be between 0 and 10000")
	}
	if cents := body.YearlyGoalCents; cents != nil && *cents < 0 {
		return badRequest("yearlyGoalCents must be 0 or more")
	}
	if cents := body.IncomeCents; cents != nil && *cents < 0 {
		return badRequest("incomeCents must be 0 or more")
	}

	settings, err := s.store.SaveSettings(r.Context(), params)
	if err != nil {
		return fmt.Errorf("save settings: %w", err)
	}
	httpjson.Write(w, http.StatusOK, newSettingsResponse(settings))
	return nil
}

func (s *Server) registerLogoTap(w http.ResponseWriter, r *http.Request) error {
	settings, err := s.store.RegisterLogoTap(r.Context(), auth.FromContext(r.Context()).ID)
	if err != nil {
		return fmt.Errorf("register logo tap: %w", err)
	}
	httpjson.Write(w, http.StatusOK, newSettingsResponse(settings))
	return nil
}
