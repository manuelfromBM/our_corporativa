package server

import (
	"github.com/gin-gonic/gin"

	"backend/internal/auth"
	"backend/internal/imagenes"
	"backend/internal/platform/httpx"
)

// Límite del cuerpo: un formulario completo pesa pocos KB, esto deja margen de sobra.
const maxBody = 256 << 10

// NewRouter es el único lugar donde se conectan rutas y middleware.
func NewRouter(c *Container) *gin.Engine {
	if c.Config.Production() {
		gin.SetMode(gin.ReleaseMode)
	}
	r := gin.New()
	r.Use(httpx.RequestID(), httpx.Logger(), httpx.Recover(), httpx.LimitBody(maxBody, map[string]int64{
		"/api/admin/imagenes": imagenes.MaxBytes,
	}))
	// El backend solo recibe tráfico de Next.js, así que no se confía en cabeceras X-Forwarded-*.
	if err := r.SetTrustedProxies(nil); err != nil {
		panic(err)
	}

	api := r.Group("/api")

	// Público.
	api.GET("/team", c.Team.List)
	api.GET("/team/slugs", c.Team.Slugs)
	api.GET("/team/:slug", c.Team.Get)
	api.GET("/portafolio", c.Portafolio.PublicList)
	api.GET("/imagenes/:id", c.Imagenes.Get)
	api.POST("/requerimientos", c.Requests.Create)
	api.POST("/contactos", c.Formularios.CreateContacto)
	api.POST("/sorteo/participantes", c.Formularios.CreateParticipante)

	// Autenticación.
	api.POST("/auth/login", c.Auth.Login)
	api.POST("/auth/register", c.Auth.Register)
	api.POST("/auth/logout", c.Auth.Logout)
	api.POST("/auth/password/forgot", c.Auth.ForgotPassword)
	api.POST("/auth/password/reset", c.Auth.ResetPassword)

	session := auth.RequireSession(c.AuthService)
	api.GET("/auth/me", session, c.Auth.Me)

	// Portal del cliente.
	portal := api.Group("/portal", session, auth.RequireRole(auth.RoleClient))
	portal.GET("/projects", c.PortalProjects.List)
	portal.GET("/projects/:id", c.PortalProjects.Get)

	// Gestión interna. Cada grupo de rutas declara qué roles del equipo la usan:
	//   admin: todo · socio: portafolio, solicitudes y ver clientes · developer: URLs y comentarios.
	// El perfil propio de "Nosotros" lo puede editar cualquiera del equipo (lo valida team.Handler).
	admin := api.Group("/admin", session, auth.RequireRole(auth.TeamRoles...))
	onlyAdmin := auth.RequireRole(auth.RoleAdmin)
	partners := auth.RequireRole(auth.RoleAdmin, auth.RolePartner)
	developers := auth.RequireRole(auth.RoleAdmin, auth.RoleDeveloper)

	admin.GET("/requests", partners, c.Requests.List)

	// Contenido público del sitio: equipo y portafolio de la home.
	admin.POST("/team", c.Team.Create) // Socios y developers: solo su propio perfil (lo valida team.Handler).
	admin.PUT("/team/order", onlyAdmin, c.Team.Reorder)
	admin.PUT("/team/:slug", c.Team.Update)
	admin.DELETE("/team/:slug", onlyAdmin, c.Team.Delete)

	admin.POST("/imagenes", c.Imagenes.Upload)

	admin.GET("/portafolio", partners, c.Portafolio.AdminList)
	admin.POST("/portafolio", partners, c.Portafolio.Create)
	admin.PUT("/portafolio/:id", partners, c.Portafolio.Update)
	admin.DELETE("/portafolio/:id", partners, c.Portafolio.Delete)

	admin.GET("/clients", partners, c.Clients.List)
	admin.POST("/clients", onlyAdmin, c.Clients.Create)
	admin.GET("/clients/:id", partners, c.Clients.Get)
	admin.PUT("/clients/:id", onlyAdmin, c.Clients.Update)

	// Los tres roles ven los proyectos de clientes; solo el admin los crea o cambia.
	admin.GET("/projects", c.AdminProjects.List)
	admin.POST("/projects", onlyAdmin, c.AdminProjects.Create)
	admin.GET("/projects/:id", c.AdminProjects.Get)
	admin.PUT("/projects/:id", onlyAdmin, c.AdminProjects.Update)
	admin.PUT("/projects/:id/client", onlyAdmin, c.AdminProjects.SetClient)
	admin.POST("/projects/:id/status", onlyAdmin, c.AdminProjects.SetStatus)
	admin.POST("/projects/:id/milestones", onlyAdmin, c.AdminProjects.AddMilestone)
	admin.PUT("/projects/:id/milestones/:milestoneId", onlyAdmin, c.AdminProjects.UpdateMilestone)
	admin.DELETE("/projects/:id/milestones/:milestoneId", onlyAdmin, c.AdminProjects.DeleteMilestone)
	// Lo que el cliente lee en su portal (comentarios y URLs) lo escriben admins y developers.
	admin.POST("/projects/:id/updates", developers, c.AdminProjects.AddUpdate)
	admin.PUT("/projects/:id/updates/:updateId", developers, c.AdminProjects.EditUpdate)
	admin.DELETE("/projects/:id/updates/:updateId", developers, c.AdminProjects.DeleteUpdate)
	admin.POST("/projects/:id/links", developers, c.AdminProjects.AddLink)
	admin.PUT("/projects/:id/links/:linkId", developers, c.AdminProjects.EditLink)
	admin.DELETE("/projects/:id/links/:linkId", developers, c.AdminProjects.DeleteLink)

	// Cuentas: solo administradores.
	users := api.Group("/admin/users", session, auth.RequireRole(auth.RoleAdmin))
	users.GET("", c.Accounts.List)
	users.POST("", c.Accounts.Invite)
	users.PATCH("/:id", c.Accounts.Update)
	users.PUT("/:id/clients", c.Accounts.SetClients)
	users.POST("/:id/invitation", c.Accounts.ResendInvitation)

	return r
}
