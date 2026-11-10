package googleauth

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strconv"
	"strings"
	"testing"
	"time"
)

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestValidateToken(t *testing.T) {
	const webClient = "web-client.apps.googleusercontent.com"
	const iosClient = "ios-client.apps.googleusercontent.com"
	tests := []struct {
		name   string
		change func(*GoogleClaims)
		status int
		body   string
		want   error
	}{
		{name: "valid web token"},
		{name: "native token addressed to web server", change: func(c *GoogleClaims) { c.Azp = "android-client.apps.googleusercontent.com" }},
		{name: "valid ios audience", change: func(c *GoogleClaims) { c.Aud = iosClient }},
		{name: "allowed azp cannot bypass wrong audience", change: func(c *GoogleClaims) { c.Aud = "other-app"; c.Azp = webClient }, want: ErrInvalidAudience},
		{name: "missing audience", change: func(c *GoogleClaims) { c.Aud = "" }, want: ErrInvalidAudience},
		{name: "unverified email", change: func(c *GoogleClaims) { c.EmailVerified = "false" }, want: ErrEmailNotVerified},
		{name: "missing email verification", change: func(c *GoogleClaims) { c.EmailVerified = "" }, want: ErrEmailNotVerified},
		{name: "expired", change: func(c *GoogleClaims) { c.Exp = strconv.FormatInt(time.Now().Add(-time.Minute).Unix(), 10) }, want: ErrInvalidGoogleToken},
		{name: "missing expiry", change: func(c *GoogleClaims) { c.Exp = "" }, want: ErrInvalidGoogleToken},
		{name: "invalid issuer", change: func(c *GoogleClaims) { c.Iss = "https://other.example" }, want: ErrInvalidGoogleToken},
		{name: "missing subject", change: func(c *GoogleClaims) { c.Sub = "" }, want: ErrInvalidGoogleToken},
		{name: "missing email", change: func(c *GoogleClaims) { c.Email = "" }, want: ErrInvalidGoogleToken},
		{name: "rejected by google", status: http.StatusBadRequest, want: ErrInvalidGoogleToken},
		{name: "malformed google response", body: "not json", want: errors.New("decode")},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			claims := GoogleClaims{
				Sub: "google-user", Email: "user@example.com", EmailVerified: "true",
				Aud: webClient, Iss: "https://accounts.google.com",
				Exp: strconv.FormatInt(time.Now().Add(time.Hour).Unix(), 10),
			}
			if tc.change != nil {
				tc.change(&claims)
			}
			body, err := json.Marshal(claims)
			if err != nil {
				t.Fatal(err)
			}
			if tc.body != "" {
				body = []byte(tc.body)
			}
			status := tc.status
			if status == 0 {
				status = http.StatusOK
			}
			validator := NewValidator(webClient, iosClient).(*HTTPValidator)
			validator.httpClient = &http.Client{Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
				if r.URL.Host != "oauth2.googleapis.com" || r.URL.Query().Get("id_token") != "token+with&reserved=characters" {
					t.Error("token verification request used the wrong endpoint or encoding")
				}
				return &http.Response{StatusCode: status, Body: io.NopCloser(strings.NewReader(string(body)))}, nil
			})}
			got, err := validator.ValidateToken(context.Background(), " token+with&reserved=characters ")
			if tc.want != nil {
				if err == nil || got != nil {
					t.Fatalf("expected rejection, got claims=%v error=%v", got, err)
				}
				if tc.body == "" && !errors.Is(err, tc.want) {
					t.Fatalf("got %v, want %v", err, tc.want)
				}
				return
			}
			if err != nil {
				t.Fatal(err)
			}
			if got.Sub != claims.Sub || got.Email != claims.Email {
				t.Fatalf("unexpected identity: %+v", got)
			}
		})
	}
}

func TestValidateTokenFailsBeforeNetworkWhenUnconfiguredOrEmpty(t *testing.T) {
	for _, tc := range []struct {
		name, token, client string
		want                error
	}{
		{"unconfigured", "token", "", ErrNotConfigured},
		{"empty token", "  ", "client", ErrInvalidGoogleToken},
	} {
		t.Run(tc.name, func(t *testing.T) {
			validator := NewValidator(tc.client).(*HTTPValidator)
			validator.httpClient = &http.Client{Transport: roundTripFunc(func(*http.Request) (*http.Response, error) {
				t.Fatal("unexpected request to Google")
				return nil, nil
			})}
			if _, err := validator.ValidateToken(context.Background(), tc.token); !errors.Is(err, tc.want) {
				t.Fatalf("got %v, want %v", err, tc.want)
			}
		})
	}
}
