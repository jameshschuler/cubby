package httpapi

import (
	"cmp"
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jameshschuler/cubby/api/internal/auth"
	"github.com/jameshschuler/cubby/api/internal/db"
)

const allowedOrigin = "http://localhost:5173"

var (
	testUser = auth.User{ID: uuid.MustParse("6f1c2a4e-8d3b-4c5a-9e7f-1a2b3c4d5e6f"), Anonymous: true}
	goalID   = uuid.MustParse("0b9a3f6e-2c1d-4e5f-8a7b-9c0d1e2f3a4b")
	eventID  = uuid.MustParse("5d2c8e1a-7b3f-4a6d-9e0c-1f2a3b4c5d6e")
	testNow  = time.Date(2026, 12, 1, 18, 0, 0, 0, time.UTC)
)

type fakeAuthenticator struct {
	user   auth.User
	tokens map[string]auth.User
	err    error
}

func (f fakeAuthenticator) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		next.ServeHTTP(w, r.WithContext(auth.WithUser(r.Context(), f.user)))
	})
}

func (f fakeAuthenticator) Verify(_ context.Context, token string) (auth.User, error) {
	if f.err != nil {
		return auth.User{}, f.err
	}
	user, ok := f.tokens[token]
	if !ok {
		return auth.User{}, auth.ErrInvalidToken
	}
	return user, nil
}

type fakeStore struct {
	goals         []db.Goal
	events        []db.ProgressEvent
	settings      db.Settings
	err           error
	created       *db.CreateGoalParams
	updated       *db.UpdateGoalParams
	removed       *db.DeleteGoalParams
	ended         *db.MarkGoalEndedParams
	resumed       *db.ResumeGoalParams
	keepHistory   bool
	due           db.DueFunc
	newEvent      *db.CreateProgressEventParams
	recorded      *db.RecordAutomaticContributionsParams
	editedEvent   *db.UpdateProgressAmountParams
	deletedEvent  *db.DeleteManualProgressEventParams
	eventSource   db.ProgressSource
	savedSettings *db.UpdateSettingsParams
	logoTaps      int
	deletedUser   uuid.UUID
	moved         [2]uuid.UUID
}

func (f *fakeStore) ListGoals(context.Context, uuid.UUID) ([]db.Goal, error) {
	return f.goals, f.err
}

func (f *fakeStore) CreateGoal(_ context.Context, arg db.CreateGoalParams) (db.Goal, error) {
	f.created = &arg
	return db.Goal{ID: goalID, UserID: arg.UserID, Name: arg.Name, Period: arg.Period, TargetCents: arg.TargetCents}, f.err
}

func (f *fakeStore) SaveGoal(_ context.Context, arg db.UpdateGoalParams, due db.DueFunc) (db.Goal, error) {
	f.due = due
	f.updated = &arg
	return db.Goal{ID: arg.ID, UserID: arg.UserID, Name: arg.Name, Period: arg.Period, TargetCents: arg.TargetCents}, f.err
}

func (f *fakeStore) RemoveGoal(_ context.Context, arg db.DeleteGoalParams, keepHistory bool, due db.DueFunc) error {
	f.due = due
	f.removed = &arg
	f.keepHistory = keepHistory
	return f.err
}

func (f *fakeStore) EndGoal(_ context.Context, arg db.MarkGoalEndedParams, due db.DueFunc) (db.Goal, error) {
	f.due = due
	f.ended = &arg
	endedAt := testNow
	return db.Goal{ID: arg.ID, UserID: arg.UserID, Period: db.PeriodMonth, EndedAt: &endedAt}, f.err
}

func (f *fakeStore) ResumeGoal(_ context.Context, arg db.ResumeGoalParams) (db.Goal, error) {
	f.resumed = &arg
	return db.Goal{ID: arg.ID, UserID: arg.UserID, Period: db.PeriodMonth}, f.err
}

func (f *fakeStore) ListProgressEvents(context.Context, uuid.UUID) ([]db.ProgressEvent, error) {
	return f.events, f.err
}

func (f *fakeStore) CreateProgressEvent(_ context.Context, arg db.CreateProgressEventParams) (db.ProgressEvent, error) {
	f.newEvent = &arg
	return db.ProgressEvent{ID: eventID, GoalID: arg.GoalID, AmountCents: arg.AmountCents, EventDate: arg.EventDate, Source: db.ProgressSourceManual}, f.err
}

func (f *fakeStore) RecordAutomaticContributions(_ context.Context, arg db.RecordAutomaticContributionsParams) error {
	f.recorded = &arg
	return f.err
}

func (f *fakeStore) UpdateProgressAmount(_ context.Context, arg db.UpdateProgressAmountParams) (db.ProgressEvent, error) {
	f.editedEvent = &arg
	return db.ProgressEvent{ID: arg.ID, GoalID: goalID, AmountCents: arg.AmountCents, Source: db.ProgressSourceManual}, f.err
}

func (f *fakeStore) DeleteManualProgressEvent(_ context.Context, arg db.DeleteManualProgressEventParams) (db.ProgressSource, error) {
	f.deletedEvent = &arg
	return cmp.Or(f.eventSource, db.ProgressSourceManual), f.err
}

func (f *fakeStore) GetOrCreateSettings(context.Context, uuid.UUID) (db.Settings, error) {
	return f.settings, f.err
}

func (f *fakeStore) SaveSettings(_ context.Context, arg db.UpdateSettingsParams) (db.Settings, error) {
	f.savedSettings = &arg
	return f.settings, f.err
}

func (f *fakeStore) RegisterLogoTap(context.Context, uuid.UUID) (db.Settings, error) {
	f.logoTaps++
	return f.settings, f.err
}

func (f *fakeStore) DeleteUserData(_ context.Context, userID uuid.UUID) error {
	f.deletedUser = userID
	return f.err
}

func (f *fakeStore) MoveUserData(_ context.Context, from, to uuid.UUID) error {
	f.moved = [2]uuid.UUID{from, to}
	return f.err
}

// dueAmounts runs the due function a handler gave the store, as the store would under the lock.
func dueAmounts(t *testing.T, due db.DueFunc, goal db.Goal) []int64 {
	t.Helper()
	if due == nil {
		t.Fatal("no due function passed to the store")
	}
	arg, err := due(goal)
	if err != nil {
		t.Fatal(err)
	}
	return arg.AmountsCents
}

func newTestServer(t *testing.T, store *fakeStore) *httptest.Server {
	t.Helper()
	now := func() time.Time { return testNow }
	srv := httptest.NewServer(NewHandler(store, fakeAuthenticator{user: testUser}, []string{allowedOrigin}, now))
	t.Cleanup(srv.Close)
	return srv
}

type response struct {
	status int
	body   string
}

func send(t *testing.T, srv *httptest.Server, method, path, body string) response {
	t.Helper()
	req, err := http.NewRequest(method, srv.URL+path, strings.NewReader(body))
	if err != nil {
		t.Fatal(err)
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = res.Body.Close() }()
	data, err := io.ReadAll(res.Body)
	if err != nil {
		t.Fatal(err)
	}
	return response{status: res.StatusCode, body: strings.TrimSpace(string(data))}
}

func (r response) want(t *testing.T, status int) {
	t.Helper()
	if r.status != status {
		t.Fatalf("status = %d, want %d (body %s)", r.status, status, r.body)
	}
}

func (r response) decode(t *testing.T, dst any) {
	t.Helper()
	if err := json.Unmarshal([]byte(r.body), dst); err != nil {
		t.Fatalf("decode %s: %v", r.body, err)
	}
}

func TestRoutes(t *testing.T) {
	srv := newTestServer(t, &fakeStore{})

	tests := []struct {
		name   string
		method string
		path   string
		status int
	}{
		{"health", http.MethodGet, "/health", http.StatusOK},
		{"health wrong method", http.MethodPost, "/health", http.StatusMethodNotAllowed},
		{"unknown path", http.MethodGet, "/nope", http.StatusNotFound},
		{"goal id that isn't a uuid", http.MethodDelete, "/api/v1/goals/nope", http.StatusNotFound},
		{"contribution id that isn't a uuid", http.MethodDelete, "/api/v1/progress/nope", http.StatusNotFound},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			send(t, srv, tt.method, tt.path, "").want(t, tt.status)
		})
	}
}

func TestCORSAllowsTheWebApp(t *testing.T) {
	srv := newTestServer(t, &fakeStore{})
	req, err := http.NewRequest(http.MethodOptions, srv.URL+"/api/v1/goals", nil)
	if err != nil {
		t.Fatal(err)
	}
	req.Header.Set("Origin", allowedOrigin)
	req.Header.Set("Access-Control-Request-Method", http.MethodPatch)
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = res.Body.Close() })

	if got := res.Header.Get("Access-Control-Allow-Origin"); got != allowedOrigin {
		t.Fatalf("Access-Control-Allow-Origin = %q, want %q", got, allowedOrigin)
	}
}

func TestRejectsUnknownFields(t *testing.T) {
	srv := newTestServer(t, &fakeStore{})

	res := send(t, srv, http.MethodPatch, "/api/v1/settings", `{"targetSavingsRate":0.2}`)

	res.want(t, http.StatusBadRequest)
}
