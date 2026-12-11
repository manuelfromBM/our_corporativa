package auth

import (
	"context"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"backend/internal/platform/httpx"
)

// Tope global de registros por hora. El backend solo ve la IP de Next.js, así que no hay
// límite por persona; esto frena la creación masiva de cuentas.
const (
	maxRegistrations = 30
	registerWindow   = time.Hour
)

// Registrar crea la cuenta de cliente. Lo implementa el paquete accounts, que ya depende de auth.
type Registrar interface {
	RegisterClient(ctx context.Context, name, email, passwordHash string) (*User, error)
}

// Register crea una cuenta de cliente con su contraseña y deja la sesión iniciada.
func (s *Service) Register(ctx context.Context, reg Registrar, name, email, password string) (string, time.Time, *User, error) {
	if err := validatePassword(password); err != nil {
		return "", time.Time{}, nil, err
	}
	now := time.Now()
	n, err := s.repo.countAttempts(ctx, "register", now.Add(-registerWindow))
	if err != nil {
		return "", time.Time{}, nil, err
	}
	if n >= maxRegistrations {
		return "", time.Time{}, nil, httpx.TooMany("hay demasiados registros en este momento, intenta más tarde")
	}
	if err := s.repo.addAttempt(ctx, "register", now); err != nil {
		return "", time.Time{}, nil, err
	}

	user, err := reg.RegisterClient(ctx, strings.TrimSpace(name), NormalizeEmail(email), HashPassword(password))
	if err != nil {
		return "", time.Time{}, nil, err
	}
	token := newToken()
	expires := now.Add(s.sessionTTL)
	if err := s.repo.createSession(ctx, user.ID, hashToken(token), expires); err != nil {
		return "", time.Time{}, nil, err
	}
	return token, expires, user, nil
}

func (h *Handler) Register(c *gin.Context) {
	var body struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := httpx.Decode(c, &body); err != nil {
		httpx.Fail(c, err)
		return
	}
	token, expires, user, err := h.service.Register(c.Request.Context(), h.registrar, body.Name, body.Email, body.Password)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	h.setCookie(c, token, expires)
	httpx.JSON(c, http.StatusCreated, user)
}
