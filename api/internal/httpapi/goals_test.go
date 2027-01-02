package httpapi

import (
	"net/http"
	"slices"
	"strings"
	"testing"
	"time"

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

	res := send(t, srv, http.MethodPut, "/api/v1/goals/"+goalID.String()+"?timeZone=UTC", `{
		"name": "Emergency fund", "targetCents": 300000, "isRecurring": true, "period": "month"
	}`)

	res.want(t, http.StatusOK)
	if got := store.updated; got.ID != goalID || got.UserID != testUser.ID || got.TargetCents != 300000 {
		t.Fatalf("updated %+v", got)
	}
}

func TestUpdateGoalThatIsntTheUsers(t *testing.T) {
	srv := newTestServer(t, &fakeStore{err: pgx.ErrNoRows})

	res := send(t, srv, http.MethodPut, "/api/v1/goals/"+goalID.String()+"?timeZone=UTC", `{
		"name": "Emergency fund", "targetCents": 300000, "period": "month"
	}`)

	res.want(t, http.StatusNotFound)
}

func TestUpdateGoalNeedsATimeZone(t *testing.T) {
	srv := newTestServer(t, &fakeStore{})

	res := send(t, srv, http.MethodPut, "/api/v1/goals/"+goalID.String(), `{
		"name": "Emergency fund", "targetCents": 300000, "period": "month"
	}`)

	res.want(t, http.StatusBadRequest)
}

func TestUpdateGoalRecordsWhatCameDueOnTheOldSchedule(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)
	oldSchedule := scheduledGoal(58300, "15", time.Date(2026, 10, 20, 0, 0, 0, 0, time.UTC))

	send(t, srv, http.MethodPut, "/api/v1/goals/"+goalID.String()+"?timeZone=UTC", `{
		"name": "Roth IRA", "targetCents": 700000, "isRecurring": true, "period": "month"
	}`).want(t, http.StatusOK)

	if got := dueAmounts(t, store.due, oldSchedule); !slices.Equal(got, []int64{58300}) {
		t.Fatalf("due = %v, want November's contribution before the schedule is turned off", got)
	}
}

func TestDeleteGoal(t *testing.T) {
	tests := []struct {
		query       string
		status      int
		keepHistory bool
	}{
		{"?timeZone=UTC", http.StatusNoContent, false},
		{"?keepHistory=true&timeZone=UTC", http.StatusNoContent, true},
		{"?keepHistory=false&timeZone=UTC", http.StatusNoContent, false},
		{"?keepHistory=maybe&timeZone=UTC", http.StatusBadRequest, false},
		{"?keepHistory=true", http.StatusBadRequest, false},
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

func TestDeleteGoalKeepingHistoryRecordsWhatCameDue(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)
	goal := scheduledGoal(58300, "15", time.Date(2026, 10, 20, 0, 0, 0, 0, time.UTC))

	send(t, srv, http.MethodDelete, "/api/v1/goals/"+goalID.String()+"?keepHistory=true&timeZone=UTC", "").want(t, http.StatusNoContent)

	if got := dueAmounts(t, store.due, goal); !slices.Equal(got, []int64{58300}) {
		t.Fatalf("due = %v, want November's contribution kept with the history", got)
	}
}

func TestDeleteGoalWithoutHistoryRecordsNothing(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)

	send(t, srv, http.MethodDelete, "/api/v1/goals/"+goalID.String()+"?timeZone=UTC", "").want(t, http.StatusNoContent)

	if store.due != nil {
		t.Fatal("due function passed for a delete that drops the history")
	}
}

func TestDeleteGoalThatIsntTheUsers(t *testing.T) {
	srv := newTestServer(t, &fakeStore{err: pgx.ErrNoRows})

	send(t, srv, http.MethodDelete, "/api/v1/goals/"+goalID.String()+"?timeZone=UTC", "").want(t, http.StatusNotFound)
}

func TestEndGoal(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)

	res := send(t, srv, http.MethodPut, "/api/v1/goals/"+goalID.String()+"/end?timeZone=UTC", "")

	res.want(t, http.StatusOK)
	if got := store.ended; got.ID != goalID || got.UserID != testUser.ID {
		t.Fatalf("ended %+v", got)
	}
	var body struct {
		EndedAt *time.Time `json:"endedAt"`
	}
	res.decode(t, &body)
	if body.EndedAt == nil || !body.EndedAt.Equal(testNow) {
		t.Fatalf("endedAt = %v, want %s", body.EndedAt, testNow)
	}
}

func TestEndGoalRecordsWhatCameDue(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)
	goal := scheduledGoal(58300, "15", time.Date(2026, 10, 20, 0, 0, 0, 0, time.UTC))

	send(t, srv, http.MethodPut, "/api/v1/goals/"+goalID.String()+"/end?timeZone=UTC", "").want(t, http.StatusOK)

	if got := dueAmounts(t, store.due, goal); !slices.Equal(got, []int64{58300}) {
		t.Fatalf("due = %v, want November's contribution before the goal ends", got)
	}
}

func TestEndGoalNeedsATimeZone(t *testing.T) {
	srv := newTestServer(t, &fakeStore{})

	send(t, srv, http.MethodPut, "/api/v1/goals/"+goalID.String()+"/end", "").want(t, http.StatusBadRequest)
}

func TestEndGoalThatIsntTheUsers(t *testing.T) {
	srv := newTestServer(t, &fakeStore{err: pgx.ErrNoRows})

	send(t, srv, http.MethodPut, "/api/v1/goals/"+goalID.String()+"/end?timeZone=UTC", "").want(t, http.StatusNotFound)
}

func TestResumeGoal(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)

	res := send(t, srv, http.MethodDelete, "/api/v1/goals/"+goalID.String()+"/end", "")

	res.want(t, http.StatusOK)
	if got := store.resumed; got.ID != goalID || got.UserID != testUser.ID {
		t.Fatalf("resumed %+v", got)
	}
	if !strings.Contains(res.body, `"endedAt":null`) {
		t.Fatalf("body = %s, want endedAt null", res.body)
	}
}

func TestResumeGoalThatIsntTheUsers(t *testing.T) {
	srv := newTestServer(t, &fakeStore{err: pgx.ErrNoRows})

	send(t, srv, http.MethodDelete, "/api/v1/goals/"+goalID.String()+"/end", "").want(t, http.StatusNotFound)
}
