package server

import (
	"backend/internal/auth"
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"net/url"
	"os"
	"regexp"
	"strings"
	"sync"
	"testing"
	"time"

	"backend/internal/config"
	"backend/internal/platform/database"
	"backend/internal/team"
)

const (
	adminEmail    = "admin@bmcodelab.cl"
	adminPassword = "clave-del-admin-123"
	userPassword  = "clave-de-usuario-123"
)

var tokenRe = regexp.MustCompile(`token=([A-Za-z0-9_-]+)`)

type app struct {
	t   *testing.T
	url string
	log *safeBuffer // Sin RESEND_API_KEY los correos quedan en el log.
}

// safeBuffer permite leer el log mientras el envío en segundo plano escribe en él.
type safeBuffer struct {
	mu  sync.Mutex
	buf bytes.Buffer
}

func (b *safeBuffer) Write(p []byte) (int, error) {
	b.mu.Lock()
	defer b.mu.Unlock()
	return b.buf.Write(p)
}

func (b *safeBuffer) String() string {
	b.mu.Lock()
	defer b.mu.Unlock()
	return b.buf.String()
}

type client struct {
	app  *app
	http *http.Client
}

// testDatabaseURL crea un esquema propio para el test, así cada uno parte vacío.
func testDatabaseURL(t *testing.T) string {
	t.Helper()
	base := os.Getenv("TEST_DATABASE_URL")
	if base == "" {
		t.Fatal("falta TEST_DATABASE_URL: los tests necesitan una base Postgres de pruebas")
	}
	admin, err := database.Open(base)
	if err != nil {
		t.Fatal(err)
	}
	schema := fmt.Sprintf("test_%d", time.Now().UnixNano())
	if _, err := admin.Exec(`CREATE SCHEMA ` + schema); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		admin.Exec(`DROP SCHEMA ` + schema + ` CASCADE`)
		admin.Close()
	})

	u, err := url.Parse(base)
	if err != nil {
		t.Fatal(err)
	}
	q := u.Query()
	q.Set("search_path", schema)
	u.RawQuery = q.Encode()
	return u.String()
}

func newApp(t *testing.T) *app {
	t.Helper()
	ctx := context.Background()
	db, err := database.Open(testDatabaseURL(t))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	if err := database.Migrate(ctx, db); err != nil {
		t.Fatal(err)
	}
	if err := database.Migrate(ctx, db); err != nil {
		t.Fatalf("migrar dos veces debe ser inocuo: %v", err)
	}
	if err := team.Seed(ctx, db); err != nil {
		t.Fatal(err)
	}

	cfg := config.Config{
		Env: "development", AppURL: "http://app.test", SessionTTL: time.Hour, TeamEmails: []string{"equipo@bmcodelab.cl", "otro@bmcodelab.cl"},
	}
	c := NewContainer(db, cfg)
	if err := c.AccountsService.Bootstrap(ctx, adminEmail, adminPassword); err != nil {
		t.Fatal(err)
	}

	logs := &safeBuffer{}
	previous := log.Writer()
	log.SetOutput(logs)
	t.Cleanup(func() { log.SetOutput(previous) })

	srv := httptest.NewServer(NewRouter(c))
	t.Cleanup(srv.Close)
	return &app{t: t, url: srv.URL, log: logs}
}

func (a *app) anon() *client {
	jar, _ := cookiejar.New(nil)
	return &client{app: a, http: &http.Client{Jar: jar}}
}

// login entra por el portal del equipo; loginClient, por el de clientes.
func (a *app) login(email, password string) *client {
	a.t.Helper()
	return a.loginAt(auth.PortalTeam, email, password)
}

func (a *app) loginClient(email, password string) *client {
	a.t.Helper()
	return a.loginAt(auth.PortalClient, email, password)
}

func (a *app) loginAt(portal, email, password string) *client {
	a.t.Helper()
	c := a.anon()
	c.want(http.StatusOK, "POST", "/api/auth/login", loginBody(portal, email, password))
	return c
}

func loginBody(portal, email, password string) map[string]any {
	return map[string]any{"portal": portal, "email": email, "password": password}
}

// lastToken devuelve el último token enviado por correo.
func (a *app) lastToken() string {
	a.t.Helper()
	found := tokenRe.FindAllStringSubmatch(a.log.String(), -1)
	if len(found) == 0 {
		a.t.Fatal("no se envió ningún token")
	}
	return found[len(found)-1][1]
}

// invite crea una cuenta, la activa e inicia su sesión.
func (a *app) invite(admin *client, email, role string, clientIDs ...int64) (*client, int64) {
	a.t.Helper()
	body := map[string]any{"email": email, "name": "Persona", "role": role}
	if len(clientIDs) > 0 {
		body["client_ids"] = clientIDs
	}
	res := admin.want(http.StatusCreated, "POST", "/api/admin/users", body)
	a.anon().want(http.StatusOK, "POST", "/api/auth/password/reset", map[string]any{"token": a.lastToken(), "password": userPassword})
	portal := auth.PortalTeam
	if role == auth.RoleClient {
		portal = auth.PortalClient
	}
	return a.loginAt(portal, email, userPassword), int64(res["id"].(float64))
}

func (c *client) want(status int, method, path string, body any) map[string]any {
	c.app.t.Helper()
	raw := c.raw(status, method, path, body)
	out := map[string]any{}
	if strings.HasPrefix(raw, "{") {
		if err := json.Unmarshal([]byte(raw), &out); err != nil {
			c.app.t.Fatal(err)
		}
	}
	return out
}

func (c *client) raw(status int, method, path string, body any) string {
	c.app.t.Helper()
	reader := bytes.NewReader(nil)
	if body != nil {
		b, _ := json.Marshal(body)
		reader = bytes.NewReader(b)
	}
	req, _ := http.NewRequest(method, c.app.url+path, reader)
	res, err := c.http.Do(req)
	if err != nil {
		c.app.t.Fatal(err)
	}
	defer res.Body.Close()
	buf := &bytes.Buffer{}
	buf.ReadFrom(res.Body)
	if res.StatusCode != status {
		c.app.t.Fatalf("%s %s: esperaba %d, llegó %d: %s", method, path, status, res.StatusCode, buf)
	}
	return buf.String()
}

func TestPublicRoutes(t *testing.T) {
	a := newApp(t)
	anon := a.anon()
	anon.raw(http.StatusOK, "GET", "/api/team", nil)
	anon.raw(http.StatusOK, "GET", "/api/team/slugs", nil)
	anon.raw(http.StatusOK, "GET", "/api/team/manuel", nil)
	if got := anon.want(http.StatusNotFound, "GET", "/api/team/nadie", nil); got["error"] != "miembro no encontrado" {
		t.Fatalf("error inesperado: %v", got)
	}
	anon.want(http.StatusBadRequest, "POST", "/api/requerimientos", map[string]any{})
	anon.want(http.StatusNotFound, "GET", "/api/requerimientos", nil)
	anon.want(http.StatusUnauthorized, "GET", "/api/admin/requests", nil)
}

func TestContactoSeGuarda(t *testing.T) {
	a := newApp(t)
	anon := a.anon()
	anon.want(http.StatusBadRequest, "POST", "/api/contactos", map[string]any{})
	anon.want(http.StatusCreated, "POST", "/api/contactos", map[string]any{
		"nombre": "Ana", "email": "ana@test.cl", "telefono": "+56911111111", "tipoProyecto": "Pagina web", "mensaje": "Hola",
	})
}

func TestParticipanteNoSeRepite(t *testing.T) {
	a := newApp(t)
	anon := a.anon()
	participante := map[string]any{
		"nombre": "Ana", "apellido": "Rojas", "correo": "ana@test.cl", "usuario_instagram": "@ana",
		"tipo_negocio": "Otro", "nombre_negocio": "Ana Store", "comuna": "Maipú",
		"tiene_sitio_web": true, "url_sitio_web": nil,
	}
	anon.want(http.StatusBadRequest, "POST", "/api/sorteo/participantes", participante)

	participante["tiene_sitio_web"] = false
	anon.want(http.StatusCreated, "POST", "/api/sorteo/participantes", participante)

	participante["correo"] = "ANA@test.cl"
	anon.want(http.StatusConflict, "POST", "/api/sorteo/participantes", participante)
}

func TestCookieIsHttpOnly(t *testing.T) {
	a := newApp(t)
	b, _ := json.Marshal(loginBody(auth.PortalTeam, adminEmail, adminPassword))
	res, err := http.Post(a.url+"/api/auth/login", "application/json", bytes.NewReader(b))
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	cookie := res.Header.Get("Set-Cookie")
	if !strings.Contains(cookie, "HttpOnly") || !strings.Contains(cookie, "SameSite=Lax") {
		t.Fatalf("cookie insegura: %s", cookie)
	}
}

func TestLoginLockout(t *testing.T) {
	a := newApp(t)
	anon := a.anon()
	bad := loginBody(auth.PortalTeam, adminEmail, "incorrecta")
	for range 5 {
		anon.want(http.StatusUnauthorized, "POST", "/api/auth/login", bad)
	}
	anon.want(http.StatusTooManyRequests, "POST", "/api/auth/login", bad)
	// Ni siquiera la contraseña correcta entra durante el bloqueo.
	anon.want(http.StatusTooManyRequests, "POST", "/api/auth/login", loginBody(auth.PortalTeam, adminEmail, adminPassword))
}

func TestLoginPortalsAreSeparate(t *testing.T) {
	a := newApp(t)
	admin := a.login(adminEmail, adminPassword)
	res := admin.want(http.StatusCreated, "POST", "/api/admin/clients", map[string]any{"name": "Acme"})
	a.invite(admin, "cliente@test.cl", "cliente", int64(res["id"].(float64)))
	a.invite(admin, "dev@test.cl", "developer")

	// Con la contraseña correcta, pero por el portal equivocado: mismo error que una clave mala.
	wrongPortal := a.anon().want(http.StatusUnauthorized, "POST", "/api/auth/login", loginBody(auth.PortalTeam, "cliente@test.cl", userPassword))
	badPassword := a.anon().want(http.StatusUnauthorized, "POST", "/api/auth/login", loginBody(auth.PortalTeam, "dev@test.cl", "incorrecta"))
	if wrongPortal["error"] != badPassword["error"] {
		t.Fatalf("el login del equipo delata cuentas de clientes: %v / %v", wrongPortal, badPassword)
	}
	a.anon().want(http.StatusUnauthorized, "POST", "/api/auth/login", loginBody(auth.PortalClient, "dev@test.cl", userPassword))
	a.anon().want(http.StatusUnauthorized, "POST", "/api/auth/login", loginBody(auth.PortalClient, adminEmail, adminPassword))
	// Sin portal no hay login.
	a.anon().want(http.StatusBadRequest, "POST", "/api/auth/login", map[string]any{"email": adminEmail, "password": adminPassword})

	a.loginClient("cliente@test.cl", userPassword)
	a.login("dev@test.cl", userPassword)
}

func TestUnknownEmailGetsSameAnswer(t *testing.T) {
	a := newApp(t)
	anon := a.anon()
	wrongPassword := anon.want(http.StatusUnauthorized, "POST", "/api/auth/login", loginBody(auth.PortalTeam, adminEmail, "incorrecta"))
	unknown := anon.want(http.StatusUnauthorized, "POST", "/api/auth/login", loginBody(auth.PortalTeam, "nadie@test.cl", "incorrecta"))
	if wrongPassword["error"] != unknown["error"] {
		t.Fatalf("los mensajes delatan qué correos existen: %v / %v", wrongPassword, unknown)
	}
	anon.want(http.StatusOK, "POST", "/api/auth/password/forgot", map[string]any{"email": "nadie@test.cl"})
}

func TestInvitationTokenIsSingleUse(t *testing.T) {
	a := newApp(t)
	admin := a.login(adminEmail, adminPassword)
	a.anon().want(http.StatusUnauthorized, "GET", "/api/auth/me", nil)
	admin.want(http.StatusCreated, "POST", "/api/admin/users", map[string]any{"email": "nuevo@test.cl", "name": "Nuevo", "role": "developer"})
	token := a.lastToken()

	// Antes de activar no se puede entrar.
	a.anon().want(http.StatusUnauthorized, "POST", "/api/auth/login", loginBody(auth.PortalTeam, "nuevo@test.cl", userPassword))

	anon := a.anon()
	anon.want(http.StatusBadRequest, "POST", "/api/auth/password/reset", map[string]any{"token": token, "password": "corta"})
	anon.want(http.StatusOK, "POST", "/api/auth/password/reset", map[string]any{"token": token, "password": userPassword})
	anon.want(http.StatusBadRequest, "POST", "/api/auth/password/reset", map[string]any{"token": token, "password": "otra-clave-larga-456"})
	a.login("nuevo@test.cl", userPassword)
}

func TestPasswordRecoveryClosesSessions(t *testing.T) {
	a := newApp(t)
	admin := a.login(adminEmail, adminPassword)
	user, _ := a.invite(admin, "persona@test.cl", "developer")

	a.anon().want(http.StatusOK, "POST", "/api/auth/password/forgot", map[string]any{"email": "persona@test.cl"})
	var token string
	for range 100 { // El correo sale en segundo plano.
		if strings.Contains(a.log.String(), "/restablecer-contrasena?token=") {
			token = a.lastToken()
			break
		}
		time.Sleep(10 * time.Millisecond)
	}
	a.anon().want(http.StatusOK, "POST", "/api/auth/password/reset", map[string]any{"token": token, "password": "clave-nueva-789-abc"})

	user.want(http.StatusUnauthorized, "GET", "/api/auth/me", nil)
	a.anon().want(http.StatusUnauthorized, "POST", "/api/auth/login", loginBody(auth.PortalTeam, "persona@test.cl", userPassword))
	a.login("persona@test.cl", "clave-nueva-789-abc")
}

func TestRolesAndAccountRules(t *testing.T) {
	a := newApp(t)
	admin := a.login(adminEmail, adminPassword)
	me := admin.want(http.StatusOK, "GET", "/api/auth/me", nil)
	if _, leaked := me["password_hash"]; leaked {
		t.Fatal("se expuso el hash")
	}
	adminID := int(me["id"].(float64))

	member, memberID := a.invite(admin, "integrante@test.cl", "developer")
	member.want(http.StatusOK, "GET", "/api/admin/projects", nil)
	member.want(http.StatusForbidden, "GET", "/api/admin/clients", nil)
	member.want(http.StatusForbidden, "GET", "/api/admin/users", nil)
	member.want(http.StatusForbidden, "GET", "/api/portal/projects", nil)

	admin.want(http.StatusConflict, "POST", "/api/admin/users", map[string]any{"email": "INTEGRANTE@test.cl", "name": "x", "role": "cliente"})
	admin.want(http.StatusBadRequest, "POST", "/api/admin/users", map[string]any{"email": "x@test.cl", "name": "x", "role": "root"})
	admin.want(http.StatusBadRequest, "POST", "/api/admin/users", map[string]any{"email": "x@test.cl", "name": "x", "role": "integrante"})
	admin.want(http.StatusBadRequest, "POST", "/api/admin/users", map[string]any{"email": "x@test.cl", "name": "x", "role": "cliente", "client_ids": []int{999}})
	admin.want(http.StatusForbidden, "PATCH", fmt.Sprintf("/api/admin/users/%d", adminID), map[string]any{"role": "cliente"})
	admin.want(http.StatusForbidden, "PATCH", fmt.Sprintf("/api/admin/users/%d", adminID), map[string]any{"active": false})

	admin.want(http.StatusOK, "PATCH", fmt.Sprintf("/api/admin/users/%d", memberID), map[string]any{"active": false})
	member.want(http.StatusUnauthorized, "GET", "/api/auth/me", nil)
	a.anon().want(http.StatusUnauthorized, "POST", "/api/auth/login", loginBody(auth.PortalTeam, "integrante@test.cl", userPassword))
}

func TestLogout(t *testing.T) {
	a := newApp(t)
	admin := a.login(adminEmail, adminPassword)
	admin.want(http.StatusOK, "POST", "/api/auth/logout", nil)
	admin.want(http.StatusUnauthorized, "GET", "/api/auth/me", nil)
}

func TestPortalIsolation(t *testing.T) {
	a := newApp(t)
	admin := a.login(adminEmail, adminPassword)
	acme := int64(admin.want(http.StatusCreated, "POST", "/api/admin/clients", map[string]any{"name": "Acme"})["id"].(float64))
	otra := int64(admin.want(http.StatusCreated, "POST", "/api/admin/clients", map[string]any{"name": "Otra"})["id"].(float64))
	owner, _ := a.invite(admin, "acme@test.cl", "cliente", acme)
	stranger, _ := a.invite(admin, "otra@test.cl", "cliente", otra)

	p := admin.want(http.StatusCreated, "POST", "/api/admin/projects", map[string]any{
		"client_id": acme, "name": "Sitio", "description": "visible", "internal_notes": "MARGEN-SECRETO", "progress": 30,
	})
	path := fmt.Sprintf("/api/admin/projects/%d", int(p["id"].(float64)))
	portal := fmt.Sprintf("/api/portal/projects/%d", int(p["id"].(float64)))
	admin.want(http.StatusOK, "POST", path+"/updates", map[string]any{"title": "AVANCE-OCULTO"})
	admin.want(http.StatusOK, "POST", path+"/updates", map[string]any{"title": "Publicado", "visible_to_client": true})
	admin.want(http.StatusOK, "POST", path+"/milestones", map[string]any{"title": "Diseño", "status": "completado"})

	body := owner.raw(http.StatusOK, "GET", portal, nil)
	for _, secret := range []string{"MARGEN-SECRETO", "AVANCE-OCULTO", "internal_notes", "visible_to_client", "request_id"} {
		if strings.Contains(body, secret) {
			t.Fatalf("el portal expone %q: %s", secret, body)
		}
	}
	if !strings.Contains(body, "Publicado") || !strings.Contains(body, "Diseño") {
		t.Fatalf("faltan datos en el portal: %s", body)
	}
	if list := owner.raw(http.StatusOK, "GET", "/api/portal/projects", nil); strings.Contains(list, "MARGEN-SECRETO") || !strings.Contains(list, "Sitio") {
		t.Fatalf("lista incorrecta: %s", list)
	}

	// Ajeno e inexistente responden lo mismo.
	foreign := stranger.raw(http.StatusNotFound, "GET", portal, nil)
	missing := stranger.raw(http.StatusNotFound, "GET", "/api/portal/projects/99999", nil)
	if foreign != missing {
		t.Fatalf("se distingue un proyecto ajeno: %s / %s", foreign, missing)
	}
	if list := stranger.raw(http.StatusOK, "GET", "/api/portal/projects", nil); list != "[]" {
		t.Fatalf("ve proyectos ajenos: %s", list)
	}

	owner.want(http.StatusForbidden, "GET", path, nil)
	owner.want(http.StatusForbidden, "GET", "/api/admin/requests", nil)
	a.anon().want(http.StatusUnauthorized, "GET", portal, nil)
}

func TestStatusTransitions(t *testing.T) {
	a := newApp(t)
	admin := a.login(adminEmail, adminPassword)
	client := admin.want(http.StatusCreated, "POST", "/api/admin/clients", map[string]any{"name": "Acme"})
	p := admin.want(http.StatusCreated, "POST", "/api/admin/projects", map[string]any{"client_id": client["id"], "name": "Sitio"})
	path := fmt.Sprintf("/api/admin/projects/%d/status", int(p["id"].(float64)))

	admin.want(http.StatusConflict, "POST", path, map[string]any{"status": "entregado"})
	admin.want(http.StatusBadRequest, "POST", path, map[string]any{"status": "inventado"})
	for _, s := range []string{"levantamiento", "desarrollo", "pausado", "revision", "entregado"} {
		p = admin.want(http.StatusOK, "POST", path, map[string]any{"status": s})
	}
	if p["progress"] != float64(100) {
		t.Fatalf("al entregar el avance debe ser 100: %v", p["progress"])
	}
	admin.want(http.StatusConflict, "POST", path, map[string]any{"status": "desarrollo"})
}

func TestProjectValidationAndNestedOwnership(t *testing.T) {
	a := newApp(t)
	admin := a.login(adminEmail, adminPassword)
	client := admin.want(http.StatusCreated, "POST", "/api/admin/clients", map[string]any{"name": "Acme"})

	admin.want(http.StatusBadRequest, "POST", "/api/admin/projects", map[string]any{"client_id": 999, "name": "x"})
	admin.want(http.StatusBadRequest, "POST", "/api/admin/projects", map[string]any{"client_id": client["id"], "name": "x", "progress": 101})
	admin.want(http.StatusBadRequest, "POST", "/api/admin/projects", map[string]any{"client_id": client["id"], "name": "x", "due_on": "31-10-2026"})

	one := admin.want(http.StatusCreated, "POST", "/api/admin/projects", map[string]any{"client_id": client["id"], "name": "Uno"})
	two := admin.want(http.StatusCreated, "POST", "/api/admin/projects", map[string]any{"client_id": client["id"], "name": "Dos"})
	onePath := fmt.Sprintf("/api/admin/projects/%d", int(one["id"].(float64)))
	twoPath := fmt.Sprintf("/api/admin/projects/%d", int(two["id"].(float64)))

	admin.want(http.StatusNotFound, "POST", "/api/admin/projects/999/milestones", map[string]any{"title": "x"})
	withMilestone := admin.want(http.StatusOK, "POST", onePath+"/milestones", map[string]any{"title": "Hito"})
	milestone := int(withMilestone["milestones"].([]any)[0].(map[string]any)["id"].(float64))
	// Un hito no se puede tocar a través de otro proyecto.
	admin.want(http.StatusNotFound, "DELETE", fmt.Sprintf("%s/milestones/%d", twoPath, milestone), nil)
	admin.want(http.StatusOK, "DELETE", fmt.Sprintf("%s/milestones/%d", onePath, milestone), nil)
}

func TestConvertRequestIntoProject(t *testing.T) {
	a := newApp(t)
	admin := a.login(adminEmail, adminPassword)
	a.anon().want(http.StatusCreated, "POST", "/api/requerimientos", map[string]any{
		"servicio": map[string]any{"slug": "desarrollo-web", "titulo": "Desarrollo web"},
		"contacto": map[string]any{"nombre": "Ana", "correo": "ana@test.cl", "telefono": "123"},
		"secciones": []any{map[string]any{"id": "s", "titulo": "S", "respuestas": []any{
			map[string]any{"id": "r", "pregunta": "P", "respuesta": "R"},
		}}},
		"enviado_en": "2026-10-31T00:00:00Z",
	})
	var list []map[string]any
	json.Unmarshal([]byte(admin.raw(http.StatusOK, "GET", "/api/admin/requests", nil)), &list)
	if len(list) != 1 {
		t.Fatalf("solicitudes: %d", len(list))
	}
	client := admin.want(http.StatusCreated, "POST", "/api/admin/clients", map[string]any{"name": "Ana"})
	in := map[string]any{"client_id": client["id"], "request_id": list[0]["id"]}

	p := admin.want(http.StatusCreated, "POST", "/api/admin/projects", in)
	if p["name"] != "Desarrollo web" || p["service_slug"] != "desarrollo-web" {
		t.Fatalf("no tomó los datos de la solicitud: %v", p)
	}
	admin.want(http.StatusConflict, "POST", "/api/admin/projects", in)
	admin.want(http.StatusNotFound, "POST", "/api/admin/projects", map[string]any{"client_id": client["id"], "request_id": 999})
}

func TestSessionReadsRequests(t *testing.T) {
	a := newApp(t)
	admin := a.login(adminEmail, adminPassword)
	admin.raw(http.StatusOK, "GET", "/api/admin/requests", nil)

	cliente, _ := a.invite(admin, "cliente@empresa.cl", "cliente")
	cliente.want(http.StatusForbidden, "GET", "/api/admin/requests", nil)
}

func TestNewRequestNotifiesTeam(t *testing.T) {
	t.Skip("aviso por correo de solicitudes desactivado de momento (ver requests.Service.Create)")
	a := newApp(t)
	a.anon().want(http.StatusCreated, "POST", "/api/requerimientos", map[string]any{
		"servicio": map[string]any{"slug": "web", "titulo": "Sitio web"},
		"contacto": map[string]any{"nombre": "<script>Ana</script>", "correo": "ana@empresa.cl", "telefono": "+56 9 1234 5678"},
		"secciones": []map[string]any{{"id": "s", "titulo": "Proyecto", "respuestas": []map[string]any{
			{"id": "a", "pregunta": "Objetivo", "respuesta": "Vender online"},
			{"id": "b", "pregunta": "Módulos", "respuesta": []string{"Pagos", "Blog"}},
			{"id": "c", "pregunta": "Tiene dominio", "respuesta": true},
		}}},
	})

	for i := 0; i < 100 && !strings.Contains(a.log.String(), "correo omitido"); i++ {
		time.Sleep(10 * time.Millisecond)
	}
	got := a.log.String()
	for _, want := range []string{
		"equipo@bmcodelab.cl, otro@bmcodelab.cl: Nueva solicitud REQ-", "Sitio web",
		"Vender online", "Pagos, Blog", "Sí", "https://wa.me/56912345678",
		"http://app.test/login-bm-327", "&lt;script&gt;Ana",
	} {
		if !strings.Contains(got, want) {
			t.Fatalf("falta %q en el correo:\n%s", want, got)
		}
	}
	if strings.Contains(got[strings.Index(got, "<!DOCTYPE"):], "<script>Ana") {
		t.Fatal("el nombre debe ir escapado en el HTML")
	}
}

func TestPortafolioCRUD(t *testing.T) {
	a := newApp(t)
	anon := a.anon()
	admin := a.login(adminEmail, adminPassword)

	// La migración trae los proyectos que estaban en el frontend.
	if raw := anon.raw(http.StatusOK, "GET", "/api/portafolio", nil); !strings.Contains(raw, `"krona"`) {
		t.Fatalf("faltan los proyectos iniciales: %s", raw)
	}
	anon.raw(http.StatusUnauthorized, "POST", "/api/admin/portafolio", map[string]any{})

	nuevo := map[string]any{
		"slug": "demo", "titulo": "Demo", "url": "https://demo.cl", "desc": "Un sitio",
		"tags": []string{"Next.js", " ", "Go"}, "visible": false, "posicion": 5,
	}
	res := admin.want(http.StatusCreated, "POST", "/api/admin/portafolio", nuevo)
	id := int64(res["id"].(float64))
	if tags := res["tags"].([]any); len(tags) != 2 {
		t.Fatalf("las etiquetas vacías deben descartarse: %v", tags)
	}
	admin.want(http.StatusConflict, "POST", "/api/admin/portafolio", nuevo)

	// Oculto: no aparece en la home, sí en el panel.
	if strings.Contains(anon.raw(http.StatusOK, "GET", "/api/portafolio", nil), `"demo"`) {
		t.Fatal("un proyecto oculto no debe salir en la home")
	}
	if !strings.Contains(admin.raw(http.StatusOK, "GET", "/api/admin/portafolio", nil), `"demo"`) {
		t.Fatal("el panel debe ver los proyectos ocultos")
	}

	nuevo["url"] = "javascript:alert(1)"
	admin.want(http.StatusBadRequest, "PUT", fmt.Sprintf("/api/admin/portafolio/%d", id), nuevo)
	nuevo["url"], nuevo["visible"] = "/krona", true
	admin.want(http.StatusOK, "PUT", fmt.Sprintf("/api/admin/portafolio/%d", id), nuevo)
	if !strings.Contains(anon.raw(http.StatusOK, "GET", "/api/portafolio", nil), `"demo"`) {
		t.Fatal("al hacerlo visible debe salir en la home")
	}

	admin.raw(http.StatusNoContent, "DELETE", fmt.Sprintf("/api/admin/portafolio/%d", id), nil)
	admin.raw(http.StatusNotFound, "DELETE", fmt.Sprintf("/api/admin/portafolio/%d", id), nil)
}

func TestTeamCRUD(t *testing.T) {
	a := newApp(t)
	anon := a.anon()
	admin := a.login(adminEmail, adminPassword)
	anon.raw(http.StatusUnauthorized, "POST", "/api/admin/team", map[string]any{})

	m := map[string]any{
		"slug": "ana", "name": "Ana Pérez", "role": "Frontend", "img": "/BM-imagenes/ana.png", "badge": "Integrante",
		"tech": map[string]any{
			"bio": "Bio", "skills": []string{"React", ""}, "tools": []string{"Git"},
			"stats":     []map[string]string{{"value": "2+", "label": "años"}},
			"libraries": []map[string]any{{"category": "UI", "items": []string{"Tailwind"}}},
		},
		"biz": map[string]any{"bio": "Negocio", "cards": []map[string]string{{"icon": "code", "title": "Web", "desc": "Sitios"}}},
	}
	res := admin.want(http.StatusCreated, "POST", "/api/admin/team", m)
	if res["initials"] != "AP" || res["alt"] != "Foto de Ana Pérez" {
		t.Fatalf("faltan los valores por defecto: %v", res)
	}
	admin.want(http.StatusConflict, "POST", "/api/admin/team", m)

	// Editar reemplaza las listas y permite cambiar el slug.
	m["slug"] = "ana-perez"
	m["tech"].(map[string]any)["skills"] = []string{"Vue"}
	admin.want(http.StatusOK, "PUT", "/api/admin/team/ana", m)
	anon.raw(http.StatusNotFound, "GET", "/api/team/ana", nil)
	got := anon.want(http.StatusOK, "GET", "/api/team/ana-perez", nil)
	if skills := got["tech"].(map[string]any)["skills"].([]any); len(skills) != 1 || skills[0] != "Vue" {
		t.Fatalf("las habilidades no se reemplazaron: %v", skills)
	}

	// Cambiar a un slug que ya existe choca.
	m["slug"] = "manuel"
	admin.want(http.StatusConflict, "PUT", "/api/admin/team/ana-perez", m)

	admin.raw(http.StatusNoContent, "PUT", "/api/admin/team/order", map[string]any{"slugs": []string{"ana-perez", "manuel"}})
	if slugs := anon.raw(http.StatusOK, "GET", "/api/team/slugs", nil); !strings.HasPrefix(slugs, `["ana-perez","manuel"`) {
		t.Fatalf("el orden no se guardó: %s", slugs)
	}

	admin.raw(http.StatusNoContent, "DELETE", "/api/admin/team/ana-perez", nil)
	anon.raw(http.StatusNotFound, "GET", "/api/team/ana-perez", nil)
}

func TestImagenes(t *testing.T) {
	a := newApp(t)
	admin := a.login(adminEmail, adminPassword)

	// PNG mínimo: basta la firma para que se detecte el tipo.
	png := append([]byte("\x89PNG\r\n\x1a\n"), bytes.Repeat([]byte{0}, 400<<10)...) // más grande que el límite general
	subir := func(c *client, cuerpo []byte) *http.Response {
		req, _ := http.NewRequest("POST", a.url+"/api/admin/imagenes", bytes.NewReader(cuerpo))
		res, err := c.http.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		return res
	}

	if res := subir(a.anon(), png); res.StatusCode != http.StatusUnauthorized {
		t.Fatalf("sin sesión: llegó %d", res.StatusCode)
	}
	if res := subir(admin, []byte(`<svg onload="alert(1)"></svg>`)); res.StatusCode != http.StatusBadRequest {
		t.Fatalf("un SVG debe rechazarse: llegó %d", res.StatusCode)
	}
	if res := subir(admin, append(png, make([]byte, 5<<20)...)); res.StatusCode != http.StatusBadRequest {
		t.Fatalf("más de 4 MB debe rechazarse: llegó %d", res.StatusCode)
	}

	res := subir(admin, png)
	if res.StatusCode != http.StatusCreated {
		t.Fatalf("subida: llegó %d", res.StatusCode)
	}
	var out struct{ URL string }
	json.NewDecoder(res.Body).Decode(&out)
	res.Body.Close()

	get, err := http.Get(a.url + out.URL)
	if err != nil {
		t.Fatal(err)
	}
	defer get.Body.Close()
	if get.StatusCode != http.StatusOK || get.Header.Get("Content-Type") != "image/png" {
		t.Fatalf("al leerla: %d %s", get.StatusCode, get.Header.Get("Content-Type"))
	}
	a.anon().raw(http.StatusNotFound, "GET", "/api/imagenes/99999", nil)
}

func TestProjectLinksAndCommentsByRole(t *testing.T) {
	a := newApp(t)
	admin := a.login(adminEmail, adminPassword)
	acme := int64(admin.want(http.StatusCreated, "POST", "/api/admin/clients", map[string]any{"name": "Acme"})["id"].(float64))
	owner, _ := a.invite(admin, "acme@test.cl", "cliente", acme)
	partner, _ := a.invite(admin, "socio@test.cl", "socio")
	dev, _ := a.invite(admin, "dev@test.cl", "developer")

	p := admin.want(http.StatusCreated, "POST", "/api/admin/projects", map[string]any{"client_id": acme, "name": "Sitio"})
	path := fmt.Sprintf("/api/admin/projects/%d", int(p["id"].(float64)))
	portal := fmt.Sprintf("/api/portal/projects/%d", int(p["id"].(float64)))

	// Un socio ve el proyecto, pero no escribe comentarios ni URLs.
	partner.want(http.StatusOK, "GET", path, nil)
	partner.want(http.StatusForbidden, "POST", path+"/updates", map[string]any{"title": "x", "visible_to_client": true})
	partner.want(http.StatusForbidden, "POST", path+"/links", map[string]any{"title": "x", "url": "https://x.cl"})
	// Un developer sí, pero no cambia el proyecto en sí.
	dev.want(http.StatusOK, "POST", path+"/links", map[string]any{"title": "Dev", "url": "https://dev.acme.cl"})
	dev.want(http.StatusOK, "POST", path+"/updates", map[string]any{"title": "Avance", "body": "Listo el home", "visible_to_client": true})
	dev.want(http.StatusForbidden, "PUT", path, map[string]any{"name": "Otro"})
	dev.want(http.StatusForbidden, "POST", "/api/admin/projects", map[string]any{"client_id": acme, "name": "x"})
	owner.want(http.StatusForbidden, "POST", path+"/links", map[string]any{"title": "x", "url": "https://x.cl"})

	admin.want(http.StatusBadRequest, "POST", path+"/links", map[string]any{"title": "Malo", "url": "javascript:alert(1)"})
	admin.want(http.StatusBadRequest, "POST", path+"/links", map[string]any{"title": "", "url": "https://x.cl"})
	admin.want(http.StatusNotFound, "POST", "/api/admin/projects/99999/links", map[string]any{"title": "x", "url": "https://x.cl"})
	d := admin.want(http.StatusOK, "POST", path+"/links", map[string]any{"title": "Staging", "url": "https://staging.acme.cl"})
	admin.want(http.StatusOK, "POST", path+"/links", map[string]any{"title": "Figma", "url": "https://figma.com/file/abc"})
	admin.want(http.StatusOK, "POST", path+"/updates", map[string]any{"title": "Revisión", "body": "Falta el logo", "visible_to_client": true})

	body := owner.raw(http.StatusOK, "GET", portal, nil)
	for _, want := range []string{"https://staging.acme.cl", "Figma", "Falta el logo"} {
		if !strings.Contains(body, want) {
			t.Fatalf("el portal no muestra %q: %s", want, body)
		}
	}

	link := int(d["links"].([]any)[0].(map[string]any)["id"].(float64))
	admin.want(http.StatusOK, "PUT", fmt.Sprintf("%s/links/%d", path, link), map[string]any{"title": "Staging", "url": "https://beta.acme.cl"})
	admin.want(http.StatusOK, "DELETE", fmt.Sprintf("%s/links/%d", path, link), nil)
	admin.want(http.StatusNotFound, "DELETE", fmt.Sprintf("%s/links/%d", path, link), nil)
	if body := owner.raw(http.StatusOK, "GET", portal, nil); strings.Contains(body, "acme.cl") {
		t.Fatalf("el enlace borrado sigue en el portal: %s", body)
	}
}

func TestClientSelfRegistration(t *testing.T) {
	a := newApp(t)
	anon := a.anon()
	reg := map[string]any{"name": "José Pérez", "email": " Jose@Test.cl ", "password": "corta"}
	anon.want(http.StatusBadRequest, "POST", "/api/auth/register", reg)
	reg["password"] = userPassword
	reg["email"] = "no-es-correo"
	anon.want(http.StatusBadRequest, "POST", "/api/auth/register", reg)
	reg["email"] = " Jose@Test.cl "

	// Queda con sesión y rol cliente, sin acceso al panel.
	user := a.anon()
	me := user.want(http.StatusCreated, "POST", "/api/auth/register", reg)
	if me["role"] != "cliente" || me["email"] != "jose@test.cl" {
		t.Fatalf("cuenta mal creada: %v", me)
	}
	user.want(http.StatusOK, "GET", "/api/auth/me", nil)
	user.raw(http.StatusOK, "GET", "/api/portal/projects", nil)
	user.want(http.StatusForbidden, "GET", "/api/admin/projects", nil)
	a.anon().want(http.StatusConflict, "POST", "/api/auth/register", reg)
	a.loginClient("jose@test.cl", userPassword)

	// El registro deja creado su cliente: el admin le asigna un proyecto y el portal lo muestra.
	admin := a.login(adminEmail, adminPassword)
	var clientID any
	for _, c := range decodeList(t, admin.raw(http.StatusOK, "GET", "/api/admin/clients", nil)) {
		if c["email"] == "jose@test.cl" {
			clientID = c["id"]
		}
	}
	if clientID == nil {
		t.Fatal("el registro no creó el cliente")
	}
	admin.want(http.StatusCreated, "POST", "/api/admin/projects", map[string]any{"client_id": clientID, "name": "Tienda de José"})
	if list := user.raw(http.StatusOK, "GET", "/api/portal/projects", nil); !strings.Contains(list, "Tienda de José") {
		t.Fatalf("el cliente no ve su proyecto: %s", list)
	}
}

func decodeList(t *testing.T, raw string) []map[string]any {
	t.Helper()
	var out []map[string]any
	if err := json.Unmarshal([]byte(raw), &out); err != nil {
		t.Fatal(err)
	}
	return out
}

func TestTeamRolePermissions(t *testing.T) {
	a := newApp(t)
	admin := a.login(adminEmail, adminPassword)
	partner, partnerID := a.invite(admin, "socio@test.cl", "socio")
	dev, devID := a.invite(admin, "dev@test.cl", "developer")

	// Socio: portafolio, solicitudes y clientes (solo lectura). Nada de usuarios.
	partner.want(http.StatusOK, "GET", "/api/admin/requests", nil)
	partner.want(http.StatusOK, "GET", "/api/admin/portafolio", nil)
	partner.want(http.StatusOK, "GET", "/api/admin/clients", nil)
	partner.want(http.StatusForbidden, "POST", "/api/admin/clients", map[string]any{"name": "x"})
	partner.want(http.StatusForbidden, "GET", "/api/admin/users", nil)

	// Developer: ni solicitudes ni portafolio ni clientes.
	dev.want(http.StatusForbidden, "GET", "/api/admin/requests", nil)
	dev.want(http.StatusForbidden, "GET", "/api/admin/portafolio", nil)
	dev.want(http.StatusForbidden, "GET", "/api/admin/clients", nil)
	dev.want(http.StatusForbidden, "GET", "/api/admin/users", nil)

	// Perfiles: sin perfil asignado no edita ninguno; con perfil, solo el suyo.
	perfil := a.anon().want(http.StatusOK, "GET", "/api/team/byron", nil)
	dev.want(http.StatusForbidden, "PUT", "/api/admin/team/byron", perfil)
	admin.want(http.StatusBadRequest, "PATCH", fmt.Sprintf("/api/admin/users/%d", devID), map[string]any{"member_slug": "nadie"})
	cuenta := admin.want(http.StatusOK, "PATCH", fmt.Sprintf("/api/admin/users/%d", devID), map[string]any{"member_slug": "byron"})
	if cuenta["member_slug"] != "byron" {
		t.Fatalf("no quedó enlazado el perfil: %v", cuenta)
	}
	if me := dev.want(http.StatusOK, "GET", "/api/auth/me", nil); me["member_slug"] != "byron" {
		t.Fatalf("la sesión no trae el perfil: %v", me)
	}
	perfil["name"] = "Byron Editado"
	perfil["slug"] = "otro-slug" // Un no-admin no cambia su slug.
	dev.want(http.StatusOK, "PUT", "/api/admin/team/byron", perfil)
	if got := a.anon().want(http.StatusOK, "GET", "/api/team/byron", nil); got["name"] != "Byron Editado" {
		t.Fatalf("no se guardó el perfil: %v", got)
	}
	dev.want(http.StatusForbidden, "PUT", "/api/admin/team/manuel", perfil)
	dev.want(http.StatusConflict, "POST", "/api/admin/team", perfil) // Ya tiene uno.
	dev.raw(http.StatusForbidden, "DELETE", "/api/admin/team/byron", nil)
	partner.want(http.StatusForbidden, "PUT", "/api/admin/team/byron", perfil)

	// Sin perfil, crea el suyo una sola vez y queda enlazado a su cuenta.
	propio := map[string]any{"slug": "socia", "name": "Socia Nueva", "role": "Socia", "img": "/BM-imagenes/socia.png"}
	partner.want(http.StatusCreated, "POST", "/api/admin/team", propio)
	if me := partner.want(http.StatusOK, "GET", "/api/auth/me", nil); me["member_slug"] != "socia" {
		t.Fatalf("el perfil creado no quedó enlazado: %v", me)
	}
	propio["slug"] = "otra"
	partner.want(http.StatusConflict, "POST", "/api/admin/team", propio)
	a.anon().raw(http.StatusNotFound, "GET", "/api/team/otra", nil)
	partner.want(http.StatusOK, "PUT", "/api/admin/team/socia", map[string]any{"slug": "socia", "name": "Socia Editada", "role": "Socia", "img": "/BM-imagenes/socia.png"})

	// El admin cambia roles: el socio pasa a developer y pierde las solicitudes al instante.
	admin.want(http.StatusOK, "PATCH", fmt.Sprintf("/api/admin/users/%d", partnerID), map[string]any{"role": "developer"})
	partner.want(http.StatusForbidden, "GET", "/api/admin/requests", nil)
}
