package accounts

import (
	"context"
	"net/mail"
	"unicode/utf8"

	"backend/internal/auth"
	"backend/internal/platform/database"
	"backend/internal/platform/httpx"
)

const maxNameLength = 100

// RegisterClient atiende el registro público: crea el cliente, la cuenta y el vínculo entre
// ambos en una sola transacción, para que el equipo pueda asignarle proyectos desde el panel.
func (s *Service) RegisterClient(ctx context.Context, name, email, passwordHash string) (*auth.User, error) {
	if name == "" {
		return nil, httpx.Invalid("falta el nombre")
	}
	if utf8.RuneCountInString(name) > maxNameLength {
		return nil, httpx.Invalid("el nombre es demasiado largo")
	}
	if addr, err := mail.ParseAddress(email); err != nil || addr.Address != email {
		return nil, httpx.Invalid("el correo no es válido")
	}

	tx, err := s.repo.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	var userID int64
	err = tx.QueryRowContext(ctx,
		`INSERT INTO usuarios (correo, nombre, hash_contrasena, rol) VALUES ($1, $2, $3, $4) RETURNING id`,
		email, name, passwordHash, auth.RoleClient,
	).Scan(&userID)
	if database.IsUnique(err) {
		return nil, httpx.Conflict("ya existe una cuenta con ese correo, inicia sesión o recupera tu contraseña")
	}
	if err != nil {
		return nil, err
	}

	var clientID int64
	if err := tx.QueryRowContext(ctx,
		`INSERT INTO clientes (nombre, nombre_contacto, correo) VALUES ($1, $2, $3) RETURNING id`,
		name, name, email,
	).Scan(&clientID); err != nil {
		return nil, err
	}
	if err := insertClients(ctx, tx, userID, []int64{clientID}); err != nil {
		return nil, err
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return &auth.User{ID: userID, Email: email, Name: name, Role: auth.RoleClient}, nil
}
