package httpapi

import (
	"net/http"
	"testing"

	"github.com/jackc/pgx/v5"
	"github.com/jameshschuler/cubby/api/internal/db"
)

func TestCreateGoal(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)

	res := send(t, srv, http.MethodPost, "/api/v1/goals", `{
		"name": "  Roth IRA ", "institution": " Fidelity ", "accountType": "roth ira",
		"targetCents": 700000, "isRecurring": true, "period": "year",
		"autoContributionCents": 700000, "autoContributionDay": "04-15"
	}`)

	res.want(t, http.StatusCreated)
	got := store.created
	if got.UserID != testUser.ID || got.Name != "Roth IRA" || got.Institution != "Fidelity" {
		t.Errorf("created %+v", got)
	}
	if got.AccountType != (db.NullAccountType{AccountType: "roth ira", Valid: true}) {
		t.Errorf("account type = %+v", got.AccountType)
	}
	if *got.AutoContributionCents != 700000 || *got.AutoContributionDay != "04-15" {
		t.Errorf("schedule = %d on %s", *got.AutoContributionCents, *got.AutoContributionDay)
	}
}

func TestCreateGoalUsesThePeriodsDefaultDay(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)

	send(t, srv, http.MethodPost, "/api/v1/goals", `{
		"name": "Brokerage", "targetCents": 520000, "isRecurring": true, "period": "week",
		"autoContributionCents": 10000
	}`).want(t, http.StatusCreated)

	if got := *store.created.AutoContributionDay; got != "5" {
		t.Fatalf("day = %q, want 5", got)
	}
}

func TestCreateGoalRejectsInvalidInput(t *testing.T) {
	tests := []struct {
		name string
		body string
	}{
		{"blank name", `{"name": "  ", "targetCents": 100, "period": "month"}`},
		{"long name", `{"name": "` + longText + `", "targetCents": 100, "period": "month"}`},
		{"zero target", `{"name": "Laptop", "targetCents": 0, "period": "month"}`},
		{"unknown period", `{"name": "Laptop", "targetCents": 100, "period": "day"}`},
		{"unknown account type", `{"name": "Laptop", "targetCents": 100, "period": "month", "accountType": "pension"}`},
		{"schedule on a one-time goal", `{"name": "Laptop", "targetCents": 100, "period": "month", "autoContributionCents": 100}`},
		{"zero contribution", `{"name": "HYSA", "targetCents": 100, "isRecurring": true, "period": "month", "autoContributionCents": 0}`},
		{"day that doesn't fit the period", `{"name": "HYSA", "targetCents": 100, "isRecurring": true, "period": "week", "autoContributionCents": 100, "autoContributionDay": "15"}`},
		{"day without an amount", `{"name": "HYSA", "targetCents": 100, "isRecurring": true, "period": "month", "autoContributionDay": "15"}`},
		{"not json", `name=Laptop`},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			store := &fakeStore{}
			srv := newTestServer(t, store)

			send(t, srv, http.MethodPost, "/api/v1/goals", tt.body).want(t, http.StatusBadRequest)

			if store.created != nil {
				t.Fatal("goal was saved")
			}
		})
	}
}

const longText = "Emergency fund for the roof, the car, the dog, the dentist and everything else that comes up all year"

func TestUpdateGoal(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)

	res := send(t, srv, http.MethodPut, "/api/v1/goals/"+goalID.String(), `{
		"name": "Emergency fund", "targetCents": 300000, "isRecurring": true, "period": "month"
	}`)

	res.want(t, http.StatusOK)
	if got := store.updated; got.ID != goalID || got.UserID != testUser.ID || got.TargetCents != 300000 {
		t.Fatalf("updated %+v", got)
	}
}

func TestUpdateGoalThatIsntTheUsers(t *testing.T) {
	srv := newTestServer(t, &fakeStore{err: pgx.ErrNoRows})

	res := send(t, srv, http.MethodPut, "/api/v1/goals/"+goalID.String(), `{
		"name": "Emergency fund", "targetCents": 300000, "period": "month"
	}`)

	res.want(t, http.StatusNotFound)
}

func TestDeleteGoal(t *testing.T) {
	tests := []struct {
		query       string
		status      int
		keepHistory bool
	}{
		{"", http.StatusNoContent, false},
		{"?keepHistory=true", http.StatusNoContent, true},
		{"?keepHistory=false", http.StatusNoContent, false},
		{"?keepHistory=maybe", http.StatusBadRequest, false},
	}

	for _, tt := range tests {
		t.Run(tt.query, func(t *testing.T) {
			store := &fakeStore{}
			srv := newTestServer(t, store)

			send(t, srv, http.MethodDelete, "/api/v1/goals/"+goalID.String()+tt.query, "").want(t, tt.status)

			if tt.status == http.StatusNoContent && (store.removed.ID != goalID || store.removed.UserID != testUser.ID) {
				t.Errorf("removed %+v", store.removed)
			}
			if store.keepHistory != tt.keepHistory {
				t.Errorf("keepHistory = %v, want %v", store.keepHistory, tt.keepHistory)
			}
		})
	}
}

func TestDeleteGoalThatIsntTheUsers(t *testing.T) {
	srv := newTestServer(t, &fakeStore{err: pgx.ErrNoRows})

	send(t, srv, http.MethodDelete, "/api/v1/goals/"+goalID.String(), "").want(t, http.StatusNotFound)
}
