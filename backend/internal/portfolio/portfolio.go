// Package portfolio maneja los proyectos que se muestran en la home ("Nuestro trabajo").
// No tiene relación con el paquete projects, que es el trabajo para clientes del portal.
package portfolio

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"net/url"
	"regexp"
	"strings"

	"github.com/gin-gonic/gin"

	"backend/internal/platform/database"
	"backend/internal/platform/httpx"
)

// Item tiene la forma del tipo Proyecto del frontend (Proyectos.data.ts).
type Item struct {
	ID          int64    `json:"id"`
	Slug        string   `json:"slug"`
	Titulo      string   `json:"titulo"`
	URL         string   `json:"url"`
	Desc        string   `json:"desc"`
	Cliente     string   `json:"cliente"`
	Imagen      string   `json:"imagen"`
	AccentColor string   `json:"accentColor"`
	Tags        []string `json:"tags"`
	Visible     bool     `json:"visible"`
	Posicion    int      `json:"posicion"`
}

var (
	errNotFound = httpx.NotFound("proyecto no encontrado")
	errSlug     = httpx.Conflict("ya existe un proyecto con ese slug")
	slugRe      = regexp.MustCompile(`^[a-z0-9]+(-[a-z0-9]+)*$`)
	colorRe     = regexp.MustCompile(`^#[0-9a-fA-F]{6}$`)
)

// ---------- Repositorio ----------

type Repository struct {
	db *sql.DB
}

func NewRepository(db *sql.DB) *Repository {
	return &Repository{db: db}
}

const columns = `id, slug, titulo, url, descripcion, cliente, imagen, color, etiquetas, visible, posicion`

func scan(row interface{ Scan(...any) error }) (Item, error) {
	var it Item
	var tags []byte
	if err := row.Scan(&it.ID, &it.Slug, &it.Titulo, &it.URL, &it.Desc, &it.Cliente, &it.Imagen, &it.AccentColor, &tags, &it.Visible, &it.Posicion); err != nil {
		return it, err
	}
	it.Tags = []string{}
	return it, json.Unmarshal(tags, &it.Tags)
}

func (r *Repository) List(ctx context.Context, soloVisibles bool) ([]Item, error) {
	query := `SELECT ` + columns + ` FROM portafolio`
	if soloVisibles {
		query += ` WHERE visible`
	}
	rows, err := r.db.QueryContext(ctx, query+` ORDER BY posicion, id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	list := []Item{}
	for rows.Next() {
		it, err := scan(rows)
		if err != nil {
			return nil, err
		}
		list = append(list, it)
	}
	return list, rows.Err()
}

func (r *Repository) Get(ctx context.Context, id int64) (*Item, error) {
	it, err := scan(r.db.QueryRowContext(ctx, `SELECT `+columns+` FROM portafolio WHERE id = $1`, id))
	if errors.Is(err, sql.ErrNoRows) {
		return nil, errNotFound
	}
	if err != nil {
		return nil, err
	}
	return &it, nil
}

func (r *Repository) Create(ctx context.Context, in Item) (int64, error) {
	tags, _ := json.Marshal(in.Tags)
	var id int64
	err := r.db.QueryRowContext(ctx,
		`INSERT INTO portafolio (slug, titulo, url, descripcion, cliente, imagen, color, etiquetas, visible, posicion)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
		in.Slug, in.Titulo, in.URL, in.Desc, in.Cliente, in.Imagen, in.AccentColor, tags, in.Visible, in.Posicion,
	).Scan(&id)
	if database.IsUnique(err) {
		return 0, errSlug
	}
	return id, err
}

func (r *Repository) Update(ctx context.Context, id int64, in Item) error {
	tags, _ := json.Marshal(in.Tags)
	res, err := r.db.ExecContext(ctx,
		`UPDATE portafolio SET slug = $1, titulo = $2, url = $3, descripcion = $4, cliente = $5, imagen = $6,
		 color = $7, etiquetas = $8, visible = $9, posicion = $10,
		 actualizado_en = to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
		 WHERE id = $11`,
		in.Slug, in.Titulo, in.URL, in.Desc, in.Cliente, in.Imagen, in.AccentColor, tags, in.Visible, in.Posicion, id,
	)
	if database.IsUnique(err) {
		return errSlug
	}
	return affected(res, err)
}

func (r *Repository) Delete(ctx context.Context, id int64) error {
	return affected(r.db.ExecContext(ctx, `DELETE FROM portafolio WHERE id = $1`, id))
}

func affected(res sql.Result, err error) error {
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return errNotFound
	}
	return nil
}

// ---------- Servicio ----------

type Service struct {
	repo *Repository
}

func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) List(ctx context.Context, soloVisibles bool) ([]Item, error) {
	return s.repo.List(ctx, soloVisibles)
}

func (s *Service) Create(ctx context.Context, in Item) (*Item, error) {
	if err := normalize(&in); err != nil {
		return nil, err
	}
	id, err := s.repo.Create(ctx, in)
	if err != nil {
		return nil, err
	}
	return s.repo.Get(ctx, id)
}

func (s *Service) Update(ctx context.Context, id int64, in Item) (*Item, error) {
	if err := normalize(&in); err != nil {
		return nil, err
	}
	if err := s.repo.Update(ctx, id, in); err != nil {
		return nil, err
	}
	return s.repo.Get(ctx, id)
}

func (s *Service) Delete(ctx context.Context, id int64) error {
	return s.repo.Delete(ctx, id)
}

func normalize(in *Item) error {
	in.Slug = strings.ToLower(strings.TrimSpace(in.Slug))
	in.Titulo = strings.TrimSpace(in.Titulo)
	in.URL = strings.TrimSpace(in.URL)
	in.Desc = strings.TrimSpace(in.Desc)
	in.Cliente = strings.TrimSpace(in.Cliente)
	in.Imagen = strings.TrimSpace(in.Imagen)
	in.AccentColor = strings.TrimSpace(in.AccentColor)

	tags := []string{}
	for _, t := range in.Tags {
		if t = strings.TrimSpace(t); t != "" {
			tags = append(tags, t)
		}
	}
	in.Tags = tags

	switch {
	case !slugRe.MatchString(in.Slug):
		return httpx.Invalid("el slug solo puede tener minúsculas, números y guiones")
	case in.Titulo == "":
		return httpx.Invalid("falta el título")
	case in.Desc == "":
		return httpx.Invalid("falta la descripción")
	case !validURL(in.URL):
		return httpx.Invalid("la URL debe empezar con https:// o ser una ruta interna como /krona")
	case in.Imagen != "" && !validURL(in.Imagen):
		return httpx.Invalid("la imagen debe ser una URL https:// o una ruta como /BM-imagenes/foto.jpg")
	case in.AccentColor != "" && !colorRe.MatchString(in.AccentColor):
		return httpx.Invalid("el color debe tener el formato #16c47f")
	}
	return nil
}

// validURL acepta rutas internas (/krona) o URLs http(s) absolutas. Rechaza javascript: y similares,
// porque el valor termina en un href y en un iframe de la home.
func validURL(s string) bool {
	if strings.HasPrefix(s, "/") && !strings.HasPrefix(s, "//") {
		return true
	}
	u, err := url.Parse(s)
	return err == nil && (u.Scheme == "https" || u.Scheme == "http") && u.Host != ""
}

// ---------- HTTP ----------

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

// PublicList entrega solo los proyectos visibles, para la home.
func (h *Handler) PublicList(c *gin.Context) { h.list(c, true) }

// AdminList incluye los ocultos.
func (h *Handler) AdminList(c *gin.Context) { h.list(c, false) }

func (h *Handler) list(c *gin.Context, soloVisibles bool) {
	list, err := h.service.List(c.Request.Context(), soloVisibles)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.JSON(c, http.StatusOK, list)
}

func (h *Handler) Create(c *gin.Context) {
	var in Item
	if err := httpx.Decode(c, &in); err != nil {
		httpx.Fail(c, err)
		return
	}
	it, err := h.service.Create(c.Request.Context(), in)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.JSON(c, http.StatusCreated, it)
}

func (h *Handler) Update(c *gin.Context) {
	id, err := httpx.ParamID(c, "id")
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	var in Item
	if err := httpx.Decode(c, &in); err != nil {
		httpx.Fail(c, err)
		return
	}
	it, err := h.service.Update(c.Request.Context(), id, in)
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.JSON(c, http.StatusOK, it)
}

func (h *Handler) Delete(c *gin.Context) {
	id, err := httpx.ParamID(c, "id")
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	if err := h.service.Delete(c.Request.Context(), id); err != nil {
		httpx.Fail(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}
