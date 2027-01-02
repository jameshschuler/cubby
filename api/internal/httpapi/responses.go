package httpapi

import (
	"time"

	"github.com/google/uuid"
	"github.com/jameshschuler/cubby/api/internal/db"
)

type goalResponse struct {
	ID                      uuid.UUID       `json:"id"`
	Name                    string          `json:"name"`
	Institution             string          `json:"institution"`
	AccountType             *db.AccountType `json:"accountType"`
	TargetCents             int64           `json:"targetCents"`
	IsRecurring             bool            `json:"isRecurring"`
	Period                  db.Period       `json:"period"`
	AutoContributionCents   *int64          `json:"autoContributionCents"`
	AutoContributionDay     *string         `json:"autoContributionDay"`
	AutoContributionStartAt time.Time       `json:"autoContributionStartAt"`
	EndedAt                 *time.Time      `json:"endedAt"`
	CreatedAt               time.Time       `json:"createdAt"`
	UpdatedAt               time.Time       `json:"updatedAt"`
}

func newGoalResponse(goal db.Goal) goalResponse {
	res := goalResponse{
		ID:                      goal.ID,
		Name:                    goal.Name,
		Institution:             goal.Institution,
		TargetCents:             goal.TargetCents,
		IsRecurring:             goal.IsRecurring,
		Period:                  goal.Period,
		AutoContributionCents:   goal.AutoContributionCents,
		AutoContributionDay:     goal.AutoContributionDay,
		AutoContributionStartAt: goal.AutoContributionStartAt,
		EndedAt:                 goal.EndedAt,
		CreatedAt:               goal.CreatedAt,
		UpdatedAt:               goal.UpdatedAt,
	}
	if goal.AccountType.Valid {
		res.AccountType = &goal.AccountType.AccountType
	}
	return res
}

type progressEventResponse struct {
	ID          uuid.UUID         `json:"id"`
	GoalID      uuid.UUID         `json:"goalId"`
	AmountCents int64             `json:"amountCents"`
	EventDate   time.Time         `json:"eventDate"`
	Source      db.ProgressSource `json:"source"`
	CreatedAt   time.Time         `json:"createdAt"`
}

func newProgressEventResponse(event db.ProgressEvent) progressEventResponse {
	return progressEventResponse{
		ID:          event.ID,
		GoalID:      event.GoalID,
		AmountCents: event.AmountCents,
		EventDate:   event.EventDate,
		Source:      event.Source,
		CreatedAt:   event.CreatedAt,
	}
}

type settingsResponse struct {
	SavingsTargetMode      db.SavingsTargetMode `json:"savingsTargetMode"`
	TargetRateBPS          int32                `json:"targetRateBps"`
	YearlyGoalCents        int64                `json:"yearlyGoalCents"`
	IncomeCents            int64                `json:"incomeCents"`
	IncomeFrequency        db.IncomeFrequency   `json:"incomeFrequency"`
	HasCompletedOnboarding bool                 `json:"hasCompletedOnboarding"`
	LogoTapCount           int32                `json:"logoTapCount"`
}

func newSettingsResponse(settings db.Settings) settingsResponse {
	return settingsResponse{
		SavingsTargetMode:      settings.SavingsTargetMode,
		TargetRateBPS:          settings.TargetRateBPS,
		YearlyGoalCents:        settings.YearlyGoalCents,
		IncomeCents:            settings.IncomeCents,
		IncomeFrequency:        settings.IncomeFrequency,
		HasCompletedOnboarding: settings.HasCompletedOnboarding,
		LogoTapCount:           settings.LogoTapCount,
	}
}

type appDataResponse struct {
	Goals          []goalResponse          `json:"goals"`
	ProgressEvents []progressEventResponse `json:"progressEvents"`
	Settings       settingsResponse        `json:"settings"`
}

func newAppDataResponse(goals []db.Goal, events []db.ProgressEvent, settings db.Settings) appDataResponse {
	res := appDataResponse{
		Goals:          make([]goalResponse, 0, len(goals)),
		ProgressEvents: make([]progressEventResponse, 0, len(events)),
		Settings:       newSettingsResponse(settings),
	}
	for _, goal := range goals {
		res.Goals = append(res.Goals, newGoalResponse(goal))
	}
	for _, event := range events {
		res.ProgressEvents = append(res.ProgressEvents, newProgressEventResponse(event))
	}
	return res
}
