package team

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"regexp"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"backend/internal/auth"
	"backend/internal/platform/database"
	"backend/internal/platform/httpx"
)

var (
	errSlug = httpx.Conflict("ya existe un integrante con ese slug")
	// errHasProfile: socios y developers crean un solo perfil, el suyo.
	errHasProfile = httpx.Conflict("ya tienes un perfil; edítalo en vez de crear otro")
	slugRe        = regexp.MustCompile(`^[a-z0-9]+(-[a-z0-9]+)*$`)
)

// ---------- Repositorio ----------

// Create agrega al miembro al final de la lista. Si ownerID no es 0, en la misma transacción
// enlaza el perfil a esa cuenta, siempre que todavía no tenga uno.
func (r *Repository) Create(ctx context.Context, m Member, ownerID int64) error {
	return r.inTx(ctx, func(tx *sql.Tx) error {
		var pos int
		if err := tx.QueryRowContext(ctx, `SELECT COALESCE(MAX(posicion) + 1, 0) FROM miembros`).Scan(&pos); err != nil {
			return err
		}
		if err := insertMember(tx, pos, m); err != nil {
			return err
		}
		if ownerID == 0 {
			return nil
		}
		res, err := tx.ExecContext(ctx,
			`UPDATE usuarios SET miembro_id = (SELECT id FROM miembros WHERE slug = $1), actualizado_en = $2
			 WHERE id = $3 AND miembro_id IS NULL`,
			m.Slug, database.Time(time.Now()), ownerID,
		)
		if err != nil {
			return err
		}
		if n, err := res.RowsAffected(); err != nil || n != 1 {
			return errHasProfile
		}
		return nil
	})
}

// Update reemplaza el perfil completo. Conserva el id porque usuarios.miembro_id apunta a él;
// las listas se borran y se vuelven a insertar en el orden recibido.
func (r *Repository) Update(ctx context.Context, slug string, m Member) error {
	return r.inTx(ctx, func(tx *sql.Tx) error {
		var id int64
		err := tx.QueryRowContext(ctx,
			`UPDATE miembros SET slug = $1, iniciales = $2, imagen = $3, texto_alternativo = $4, insignia = $5,
			 nombre = $6, cargo = $7, bio_tecnica = $8, bio_negocio = $9
			 WHERE slug = $10 RETURNING id`,
			m.Slug, m.Initials, m.Img, m.Alt, m.Badge, m.Name, m.Role, m.Tech.Bio, m.Biz.Bio, slug,
		).Scan(&id)
		if errors.Is(err, sql.ErrNoRows) {
			return errNotFound
		}
		if err != nil {
			return err
		}
		// miembro_librerias cae en cascada al borrar sus categorías.
		for _, table := range []string{
			"miembro_experiencias", "miembro_estudios", "miembro_estadisticas", "miembro_habilidades",
			"miembro_herramientas", "miembro_categorias_librerias", "miembro_tarjetas_negocio",
		} {
			if _, err := tx.ExecContext(ctx, `DELETE FROM `+table+` WHERE miembro_id = $1`, id); err != nil {
				return err
			}
		}
		return insertChildren(tx, id, m)
	})
}

func (r *Repository) Delete(ctx context.Context, slug string) error {
	res, err := r.db.ExecContext(ctx, `DELETE FROM miembros WHERE slug = $1`, slug)
	if err != nil {
		return err
	}
	if n, err := res.RowsAffected(); err != nil {
		return err
	} else if n == 0 {
		return errNotFound
	}
	return nil
}

// Reorder pone primero los slugs recibidos, en ese orden; el resto queda después en su orden actual.
func (r *Repository) Reorder(ctx context.Context, slugs []string) error {
	return r.inTx(ctx, func(tx *sql.Tx) error {
		if _, err := tx.ExecContext(ctx, `UPDATE miembros SET posicion = posicion + $1`, len(slugs)); err != nil {
			return err
		}
		for i, s := range slugs {
			if _, err := tx.ExecContext(ctx, `UPDATE miembros SET posicion = $1 WHERE slug = $2`, i, s); err != nil {
				return err
			}
		}
		return nil
	})
}

func (r *Repository) inTx(ctx context.Context, fn func(*sql.Tx) error) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if err := fn(tx); err != nil {
		if database.IsUnique(err) {
			return errSlug
		}
		return err
	}
	return tx.Commit()
}

// ---------- Servicio ----------

// Create: ownerID es la cuenta a la que se enlaza el perfil nuevo (0 = ninguna, cuando lo crea un admin).
func (s *Service) Create(ctx context.Context, m Member, ownerID int64) (*Member, error) {
	if err := normalize(&m); err != nil {
		return nil, err
	}
	if err := s.repo.Create(ctx, m, ownerID); err != nil {
		return nil, err
	}
	return s.repo.GetBySlug(ctx, m.Slug)
}

func (s *Service) Update(ctx context.Context, slug string, m Member) (*Member, error) {
	if err := normalize(&m); err != nil {
		return nil, err
	}
	if err := s.repo.Update(ctx, slug, m); err != nil {
		return nil, err
	}
	return s.repo.GetBySlug(ctx, m.Slug)
}

func (s *Service) Delete(ctx context.Context, slug string) error {
	return s.repo.Delete(ctx, slug)
}

func (s *Service) Reorder(ctx context.Context, slugs []string) error {
	return s.repo.Reorder(ctx, slugs)
}

// normalize limpia espacios, descarta filas vacías de las listas y valida lo obligatorio.
func normalize(m *Member) error {
	t := strings.TrimSpace
	m.Slug = strings.ToLower(t(m.Slug))
	m.Name, m.Role, m.Badge = t(m.Name), t(m.Role), t(m.Badge)
	m.Img, m.Alt, m.Initials = t(m.Img), t(m.Alt), strings.ToUpper(t(m.Initials))
	m.Tech.Bio, m.Biz.Bio = t(m.Tech.Bio), t(m.Biz.Bio)

	switch {
	case !slugRe.MatchString(m.Slug):
		return httpx.Invalid("el slug solo puede tener minúsculas, números y guiones")
	case m.Name == "":
		return httpx.Invalid("falta el nombre")
	case m.Role == "":
		return httpx.Invalid("falta el cargo")
	// La home la muestra con next/image, que solo acepta archivos de frontend/public.
	case !strings.HasPrefix(m.Img, "/") || strings.HasPrefix(m.Img, "//"):
		return httpx.Invalid("la foto debe ser una ruta de public/, por ejemplo /BM-imagenes/BM_Team/ana.png")
	}
	if m.Alt == "" {
		m.Alt = "Foto de " + m.Name
	}
	if m.Initials == "" {
		for _, w := range strings.Fields(m.Name) {
			m.Initials += strings.ToUpper(string([]rune(w)[0]))
			if len([]rune(m.Initials)) == 2 {
				break
			}
		}
	}

	m.Tech.Skills = cleanStrings(m.Tech.Skills)
	m.Tech.Tools = cleanStrings(m.Tech.Tools)
	m.Tech.Experience = keep(m.Tech.Experience, func(e *Experience) bool {
		e.Company, e.Role, e.Period, e.Description = t(e.Company), t(e.Role), t(e.Period), t(e.Description)
		return e.Company != "" || e.Role != ""
	})
	m.Tech.Education = keep(m.Tech.Education, func(e *Education) bool {
		e.Institution, e.Degree, e.Period = t(e.Institution), t(e.Degree), t(e.Period)
		return e.Institution != "" || e.Degree != ""
	})
	m.Tech.Stats = keep(m.Tech.Stats, func(s *Stat) bool {
		s.Value, s.Label = t(s.Value), t(s.Label)
		return s.Value != "" || s.Label != ""
	})
	m.Tech.Libraries = keep(m.Tech.Libraries, func(l *LibraryCategory) bool {
		l.Category, l.Items = t(l.Category), cleanStrings(l.Items)
		return l.Category != ""
	})
	m.Biz.Cards = keep(m.Biz.Cards, func(c *BizCard) bool {
		c.Icon, c.Title, c.Desc = t(c.Icon), t(c.Title), t(c.Desc)
		return c.Title != ""
	})
	return nil
}

func cleanStrings(in []string) []string {
	return keep(in, func(s *string) bool {
		*s = strings.TrimSpace(*s)
		return *s != ""
	})
}

// keep aplica fn a cada elemento (puede modificarlo) y conserva los que devuelven true.
func keep[T any](in []T, fn func(*T) bool) []T {
	out := []T{}
	for i := range in {
		if fn(&in[i]) {
			out = append(out, in[i])
		}
	}
	return out
}

// ---------- HTTP ----------

// Create: el admin crea perfiles para cualquiera. Un socio o developer sin perfil puede crear
// el suyo una vez, y queda enlazado a su cuenta para que después pueda editarlo.
func (h *Handler) Create(c *gin.Context) {
	user := auth.CurrentUser(c)
	var ownerID int64
	if user.Role != auth.RoleAdmin {
		if user.MemberSlug != "" {
			httpx.Fail(c, errHasProfile)
			return
		}
		ownerID = user.ID
	}
	var m Member
	if err := httpx.Decode(c, &m); err != nil {
		httpx.Fail(c, err)
		return
	}
	out, err := h.service.Create(c.Request.Context(), m, ownerID)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.JSON(c, http.StatusCreated, out)
}

// Update: el admin edita cualquier perfil; socios y developers solo el suyo, y sin cambiarle el slug
// (es la URL pública y lo que los enlaza con su cuenta).
func (h *Handler) Update(c *gin.Context) {
	slug := c.Param("slug")
	user := auth.CurrentUser(c)
	if user.Role != auth.RoleAdmin && (user.MemberSlug == "" || user.MemberSlug != slug) {
		httpx.Fail(c, httpx.Forbidden("solo puedes editar tu propio perfil"))
		return
	}
	var m Member
	if err := httpx.Decode(c, &m); err != nil {
		httpx.Fail(c, err)
		return
	}
	if user.Role != auth.RoleAdmin {
		m.Slug = slug
	}
	out, err := h.service.Update(c.Request.Context(), slug, m)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.JSON(c, http.StatusOK, out)
}

func (h *Handler) Delete(c *gin.Context) {
	if err := h.service.Delete(c.Request.Context(), c.Param("slug")); err != nil {
		httpx.Fail(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}

func (h *Handler) Reorder(c *gin.Context) {
	var body struct {
		Slugs []string `json:"slugs"`
	}
	if err := httpx.Decode(c, &body); err != nil {
		httpx.Fail(c, err)
		return
	}
	if err := h.service.Reorder(c.Request.Context(), body.Slugs); err != nil {
		httpx.Fail(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}
