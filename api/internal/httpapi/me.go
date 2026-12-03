package httpapi

import (
	"errors"
	"fmt"
	"net/http"

	"github.com/jameshschuler/cubby/api/internal/auth"
)

// mergeUser moves a guest's data into the account the caller just logged into. Holding the guest
// session's live token is the proof that the caller controls it.
func (s *Server) mergeUser(w http.ResponseWriter, r *http.Request) error {
	var body struct {
		AnonymousToken string `json:"anonymousToken"`
	}
	if err := decodeJSON(w, r, &body); err != nil {
		return err
	}
	if body.AnonymousToken == "" {
		return badRequest("anonymousToken is required")
	}
	user := auth.FromContext(r.Context())
	if user.Anonymous {
		return forbidden("log in before moving a guest's data")
	}

	guest, err := s.auth.Verify(r.Context(), body.AnonymousToken)
	if errors.Is(err, auth.ErrInvalidToken) {
		return badRequest("guest session is not valid")
	}
	if err != nil {
		return fmt.Errorf("verify guest session: %w", err)
	}
	if !guest.Anonymous {
		return badRequest("session is not a guest")
	}

	if err := s.store.MoveUserData(r.Context(), guest.ID, user.ID); err != nil {
		return fmt.Errorf("move guest data: %w", err)
	}
	w.WriteHeader(http.StatusNoContent)
	return nil
}
