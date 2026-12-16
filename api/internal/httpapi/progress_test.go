package httpapi

import (
	"net/http"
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

func TestUpdateProgress(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)

	res := send(t, srv, http.MethodPatch, "/api/v1/progress/"+eventID.String(), `{"amountCents": 0}`)

	res.want(t, http.StatusOK)
	got := store.editedEvent
	if got.ID != eventID || got.UserID != testUser.ID || got.AmountCents != 0 {
		t.Fatalf("updated %+v", got)
	}
}

func TestUpdateProgressRequiresAnAmount(t *testing.T) {
	store := &fakeStore{}
	srv := newTestServer(t, store)

	send(t, srv, http.MethodPatch, "/api/v1/progress/"+eventID.String(), `{}`).want(t, http.StatusBadRequest)
	if store.editedEvent != nil {
		t.Fatalf("updated %+v", store.editedEvent)
	}
}

func TestUpdateProgressThatIsntTheUsers(t *testing.T) {
	srv := newTestServer(t, &fakeStore{err: pgx.ErrNoRows})

	send(t, srv, http.MethodPatch, "/api/v1/progress/"+eventID.String(), `{"amountCents": 2500}`).
		want(t, http.StatusNotFound)
}

func TestDeleteProgress(t *testing.T) {
	tests := []struct {
		name   string
		store  *fakeStore
		status int
	}{
		{"manual entry", &fakeStore{}, http.StatusNoContent},
		{"scheduled entry", &fakeStore{eventSource: db.ProgressSourceAutomatic}, http.StatusConflict},
		{"missing or another user's", &fakeStore{err: pgx.ErrNoRows}, http.StatusNotFound},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			srv := newTestServer(t, tt.store)

			send(t, srv, http.MethodDelete, "/api/v1/progress/"+eventID.String(), "").want(t, tt.status)
			if got := tt.store.deletedEvent; got.ID != eventID || got.UserID != testUser.ID {
				t.Fatalf("deleted %+v", got)
			}
		})
	}
}
