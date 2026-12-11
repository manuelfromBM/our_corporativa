// Package imagenes guarda y entrega las imágenes que el equipo sube desde el panel.
package imagenes

import (
	"database/sql"
	"errors"
	"fmt"
	"io"
	"net/http"

	"github.com/gin-gonic/gin"

	"backend/internal/platform/httpx"
)

// MaxBytes es el tamaño máximo de una imagen. El panel las achica antes de subirlas,
// así que en la práctica llegan muy por debajo.
const MaxBytes = 4 << 20

// Solo formatos de mapa de bits: un SVG puede traer scripts.
var permitidos = map[string]bool{
	"image/jpeg": true,
	"image/png":  true,
	"image/webp": true,
	"image/gif":  true,
}

type Handler struct {
	db *sql.DB
}

func NewHandler(db *sql.DB) *Handler {
	return &Handler{db: db}
}

// Upload recibe la imagen como cuerpo crudo y responde la ruta con la que se sirve.
func (h *Handler) Upload(c *gin.Context) {
	datos, err := io.ReadAll(c.Request.Body)
	if err != nil {
		httpx.Fail(c, httpx.Invalid("la imagen supera los 4 MB"))
		return
	}
	if len(datos) == 0 {
		httpx.Fail(c, httpx.Invalid("no llegó ninguna imagen"))
		return
	}
	// Se detecta por el contenido, no por la cabecera que manda el cliente.
	tipo := http.DetectContentType(datos)
	if !permitidos[tipo] {
		httpx.Fail(c, httpx.Invalid("formato no permitido: usa JPG, PNG, WebP o GIF"))
		return
	}

	var id int64
	if err := h.db.QueryRowContext(c.Request.Context(),
		`INSERT INTO imagenes (tipo, datos) VALUES ($1, $2) RETURNING id`, tipo, datos,
	).Scan(&id); err != nil {
		httpx.Fail(c, err)
		return
	}
	httpx.JSON(c, http.StatusCreated, gin.H{"id": id, "url": fmt.Sprintf("/api/imagenes/%d", id)})
}

// Get entrega la imagen. Una imagen nunca cambia (al reemplazarla se crea otra con otro id),
// por eso se puede cachear para siempre.
func (h *Handler) Get(c *gin.Context) {
	id, err := httpx.ParamID(c, "id")
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	var tipo string
	var datos []byte
	err = h.db.QueryRowContext(c.Request.Context(), `SELECT tipo, datos FROM imagenes WHERE id = $1`, id).Scan(&tipo, &datos)
	if errors.Is(err, sql.ErrNoRows) {
		httpx.Fail(c, httpx.NotFound("imagen no encontrada"))
		return
	}
	if err != nil {
		httpx.Fail(c, err)
		return
	}
	c.Header("Cache-Control", "public, max-age=31536000, immutable")
	c.Header("X-Content-Type-Options", "nosniff")
	c.Data(http.StatusOK, tipo, datos)
}
