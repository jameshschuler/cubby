package httpapi

import (
	"net/http"
	"testing"

	"github.com/jameshschuler/cubby/api/internal/db"
)

func TestUpdateSettingsOnlyChangesWhatIsSent(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)

	send(t, srv, http.MethodPatch, "/api/v1/settings",
		`{"savingsTargetMode": "yearly-goal", "yearlyGoalCents": 1200000}`).want(t, http.StatusOK)

	got := store.savedSettings
	if got.UserID != testUser.ID || *got.YearlyGoalCents != 1200000 {
		t.Errorf("saved %+v", got)
	}
	if got.SavingsTargetMode != (db.NullSavingsTargetMode{SavingsTargetMode: "yearly-goal", Valid: true}) {
		t.Errorf("mode = %+v", got.SavingsTargetMode)
	}
	if got.TargetRateBPS != nil || got.IncomeCents != nil || got.IncomeFrequency.Valid || got.HasCompletedOnboarding != nil {
		t.Errorf("saved fields that weren't sent: %+v", got)
	}
}

func TestUpdateSettingsRejectsInvalidInput(t *testing.T) {
	tests := []struct {
		name string
		body string
	}{
		{"unknown mode", `{"savingsTargetMode": "percent"}`},
		{"rate over 100%", `{"targetRateBps": 10001}`},
		{"negative rate", `{"targetRateBps": -1}`},
		{"negative yearly goal", `{"yearlyGoalCents": -1}`},
		{"negative income", `{"incomeCents": -1}`},
		{"unknown frequency", `{"incomeFrequency": "weekly"}`},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			store := &fakeStore{}
			srv := newTestServer(t, store)

			send(t, srv, http.MethodPatch, "/api/v1/settings", tt.body).want(t, http.StatusBadRequest)

			if store.savedSettings != nil {
				t.Fatal("settings were saved")
			}
		})
	}
}

func TestRegisterLogoTap(t *testing.T) {
	store := &fakeStore{settings: db.Settings{LogoTapCount: 3}}
	srv := newTestServer(t, store)

	res := send(t, srv, http.MethodPost, "/api/v1/settings/logo-taps", "")

	res.want(t, http.StatusOK)
	var got settingsResponse
	res.decode(t, &got)
	if store.logoTaps != 1 || got.LogoTapCount != 3 {
		t.Fatalf("taps = %d, response = %+v", store.logoTaps, got)
	}
}
