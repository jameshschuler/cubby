package httpapi

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jameshschuler/cubby/api/internal/auth"
)

var (
	account = auth.User{ID: uuid.MustParse("9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d")}
	guest   = auth.User{ID: testUser.ID, Anonymous: true}
	tokens  = map[string]auth.User{
		"guest-token":   guest,
		"account-token": {ID: uuid.MustParse("3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f")},
	}
)

func newMergeServer(t *testing.T, store *fakeStore, authenticator fakeAuthenticator) *httptest.Server {
	t.Helper()
	srv := httptest.NewServer(NewHandler(store, authenticator, []string{allowedOrigin}, func() time.Time { return testNow }))
	t.Cleanup(srv.Close)
	return srv
}

func TestMergeUserMovesTheGuestsData(t *testing.T) {
	store := &fakeStore{}
	srv := newMergeServer(t, store, fakeAuthenticator{user: account, tokens: tokens})

	send(t, srv, http.MethodPost, "/api/v1/me/merge", `{"anonymousToken":"guest-token"}`).want(t, http.StatusNoContent)

	if store.moved != [2]uuid.UUID{guest.ID, account.ID} {
		t.Errorf("moved = %v, want guest to account", store.moved)
	}
}

func TestMergeUserRejects(t *testing.T) {
	tests := []struct {
		name     string
		caller   auth.User
		body     string
		wantCode int
		wantBody string
	}{
		{"a missing token", account, `{}`, http.StatusBadRequest, `{"error":"anonymousToken is required"}`},
		{"an expired or made-up token", account, `{"anonymousToken":"made-up"}`, http.StatusBadRequest, `{"error":"guest session is not valid"}`},
		{"a token for an account", account, `{"anonymousToken":"account-token"}`, http.StatusBadRequest, `{"error":"session is not a guest"}`},
		{"a caller who is still a guest", guest, `{"anonymousToken":"guest-token"}`, http.StatusForbidden, `{"error":"log in before moving a guest's data"}`},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			store := &fakeStore{}
			srv := newMergeServer(t, store, fakeAuthenticator{user: tt.caller, tokens: tokens})

			res := send(t, srv, http.MethodPost, "/api/v1/me/merge", tt.body)

			res.want(t, tt.wantCode)
			if res.body != tt.wantBody {
				t.Errorf("body = %s, want %s", res.body, tt.wantBody)
			}
			if store.moved != [2]uuid.UUID{} {
				t.Errorf("moved = %v, want nothing", store.moved)
			}
		})
	}
}

func TestMergeUserFails(t *testing.T) {
	tests := []struct {
		name          string
		authenticator fakeAuthenticator
		store         *fakeStore
	}{
		{"when Supabase can't be reached", fakeAuthenticator{user: account, err: errors.New("supabase returned 503")}, &fakeStore{}},
		{"when the move fails", fakeAuthenticator{user: account, tokens: tokens}, &fakeStore{err: errors.New("connection reset")}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			srv := newMergeServer(t, tt.store, tt.authenticator)

			send(t, srv, http.MethodPost, "/api/v1/me/merge", `{"anonymousToken":"guest-token"}`).want(t, http.StatusInternalServerError)
		})
	}
}
