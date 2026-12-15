package auth

import "slices"

const (
	RoleClient    = "cliente"
	RoleDeveloper = "developer"
	RolePartner   = "socio"
	RoleAdmin     = "admin"
)

// TeamRoles son los roles que entran al panel interno.
var TeamRoles = []string{RoleDeveloper, RolePartner, RoleAdmin}

// Portales de login: cada uno admite solo sus propios roles.
const (
	PortalClient = "cliente" // /acceso
	PortalTeam   = "equipo"  // /login-bm-327
)

// portalAllows indica si una cuenta con ese rol puede entrar por ese portal.
func portalAllows(portal, role string) bool {
	switch portal {
	case PortalClient:
		return role == RoleClient
	case PortalTeam:
		return slices.Contains(TeamRoles, role)
	}
	return false
}

// Propósitos de los tokens de un solo uso.
const (
	PurposeInvite = "invitacion"
	PurposeReset  = "recuperacion"
)

// User es la persona autenticada en la petición actual.
type User struct {
	ID    int64  `json:"id"`
	Email string `json:"email"`
	Name  string `json:"name"`
	Role  string `json:"role"`
	// MemberSlug es el perfil público de "Nosotros" que la persona puede editar ("" si no tiene).
	MemberSlug string `json:"member_slug"`
}

// credentials son los datos necesarios para validar un login. Nunca salen de este paquete.
type credentials struct {
	user         User
	passwordHash string
	active       bool
}
