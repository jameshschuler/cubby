package httpapi

import (
	"net/http"
	"slices"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jameshschuler/cubby/api/internal/db"
)

func TestAddProgress(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)

	res := send(t, srv, http.MethodPost, "/api/v1/goals/"+goalID.String()+"/progress",
		`{"amountCents": -2500, "eventDate": "2026-11-01T17:00:00Z"}`)

	res.want(t, http.StatusCreated)
	got := store.newEvent
	if got.UserID != testUser.ID || got.GoalID != goalID || got.AmountCents != -2500 {
		t.Fatalf("added %+v", got)
	}
	if !got.EventDate.Equal(time.Date(2026, 11, 1, 17, 0, 0, 0, time.UTC)) {
		t.Fatalf("event date = %s", got.EventDate)
	}
}

func TestAddProgressRejectsInvalidInput(t *testing.T) {
	tests := []struct {
		name string
		body string
	}{
		{"zero amount", `{"amountCents": 0, "eventDate": "2026-11-01T17:00:00Z"}`},
		{"no date", `{"amountCents": 2500}`},
		{"dollars instead of cents", `{"amountCents": 25.5, "eventDate": "2026-11-01T17:00:00Z"}`},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			srv := newTestServer(t, &fakeStore{})

			send(t, srv, http.MethodPost, "/api/v1/goals/"+goalID.String()+"/progress", tt.body).want(t, http.StatusBadRequest)
		})
	}
}

func TestAddProgressToAGoalThatIsntTheUsers(t *testing.T) {
	srv := newTestServer(t, &fakeStore{err: pgx.ErrNoRows})

	res := send(t, srv, http.MethodPost, "/api/v1/goals/"+goalID.String()+"/progress",
		`{"amountCents": 2500, "eventDate": "2026-11-01T17:00:00Z"}`)

	res.want(t, http.StatusNotFound)
}

func TestReplaceProgressForAPeriod(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)

	res := send(t, srv, http.MethodPut, "/api/v1/goals/"+goalID.String()+"/progress?timeZone=UTC", `{
		"amountCents": 50000, "eventDate": "2026-11-01T17:00:00Z",
		"from": "2026-11-01T04:00:00Z", "to": "2026-12-01T05:00:00Z"
	}`)

	res.want(t, http.StatusNoContent)
	got := store.replaced
	if got.GoalID != goalID || got.AmountCents != 50000 || got.FromDate == nil || got.ToDate == nil {
		t.Fatalf("replaced %+v", got)
	}
}

func TestReplaceProgressForAllTime(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)

	send(t, srv, http.MethodPut, "/api/v1/goals/"+goalID.String()+"/progress?timeZone=UTC",
		`{"amountCents": 0, "eventDate": "2026-11-01T17:00:00Z"}`).want(t, http.StatusNoContent)

	if got := store.replaced; got.FromDate != nil || got.ToDate != nil {
		t.Fatalf("replaced %+v, want no range", got)
	}
}

func TestReplaceProgressRejectsAnOpenRange(t *testing.T) {
	tests := []struct {
		name string
		body string
	}{
		{"from without to", `{"amountCents": 100, "eventDate": "2026-11-01T17:00:00Z", "from": "2026-11-01T04:00:00Z"}`},
		{"to before from", `{"amountCents": 100, "eventDate": "2026-11-01T17:00:00Z", "from": "2026-12-01T05:00:00Z", "to": "2026-11-01T04:00:00Z"}`},
		{"no date", `{"amountCents": 100}`},
		{"date after the range", `{"amountCents": 100, "eventDate": "2026-12-01T17:00:00Z", "from": "2026-11-01T04:00:00Z", "to": "2026-12-01T05:00:00Z"}`},
		{"date before the range", `{"amountCents": 100, "eventDate": "2026-10-31T17:00:00Z", "from": "2026-11-01T04:00:00Z", "to": "2026-12-01T05:00:00Z"}`},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			store := &fakeStore{}
			srv := newTestServer(t, store)

			send(t, srv, http.MethodPut, "/api/v1/goals/"+goalID.String()+"/progress?timeZone=UTC", tt.body).want(t, http.StatusBadRequest)

			if store.replaced != nil {
				t.Fatal("progress was replaced")
			}
		})
	}
}

func TestReplaceProgressRecordsWhatCameDueFirst(t *testing.T) {
	store := &fakeStore{goals: []db.Goal{scheduledGoal(10000, "1", time.Date(2026, 11, 20, 0, 0, 0, 0, time.UTC))}}
	srv := newTestServer(t, store)

	send(t, srv, http.MethodPut, "/api/v1/goals/"+goalID.String()+"/progress?timeZone=UTC", `{
		"amountCents": 50000, "eventDate": "2026-12-01T12:00:00Z",
		"from": "2026-12-01T00:00:00Z", "to": "2027-01-01T00:00:00Z"
	}`).want(t, http.StatusNoContent)

	if store.recorded == nil || !slices.Equal(store.recorded.AmountsCents, []int64{10000}) {
		t.Fatalf("recorded %+v, want December's contribution before replacing", store.recorded)
	}
	if store.replaced == nil {
		t.Fatal("progress not replaced")
	}
}
