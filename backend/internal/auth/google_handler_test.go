package auth

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/examarena/backend/pkg/googleauth"
)

func TestGoogleSignInHandlerRejectsInvalidIdentity(t *testing.T) {
	for _, tc := range []struct {
		name   string
		err    error
		status int
	}{
		{"unconfigured", googleauth.ErrNotConfigured, http.StatusServiceUnavailable},
		{"unverified email", googleauth.ErrEmailNotVerified, http.StatusForbidden},
		{"wrong audience", googleauth.ErrInvalidAudience, http.StatusUnauthorized},
		{"invalid token", googleauth.ErrInvalidGoogleToken, http.StatusUnauthorized},
	} {
		t.Run(tc.name, func(t *testing.T) {
			svc, repo, _, validator := setupTestService()
			validator.err = tc.err
			handler := NewHandler(svc)
			request := httptest.NewRequest(http.MethodPost, "/google", strings.NewReader(`{"id_token":"credential"}`))
			response := httptest.NewRecorder()
			handler.GoogleSignIn(response, request)
			if response.Code != tc.status {
				t.Fatalf("got HTTP %d, want %d", response.Code, tc.status)
			}
			if len(repo.userByID) != 0 || len(repo.refreshStore) != 0 {
				t.Fatal("rejected credential created a user or session")
			}
		})
	}
}
