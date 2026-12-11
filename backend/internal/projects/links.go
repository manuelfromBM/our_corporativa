package projects

import (
	"context"
	"net/url"
	"strings"

	"backend/internal/platform/database"
	"backend/internal/platform/httpx"
)

// Link es una URL del proyecto que el cliente ve en su portal.
type Link struct {
	ID        int64
	ProjectID int64
	Title     string
	URL       string
	Position  int
	CreatedAt string
}

type LinkInput struct {
	Title string `json:"title"`
	URL   string `json:"url"`
}

var errLinkNotFound = httpx.NotFound("enlace no encontrado")

func normalizeLink(in *LinkInput) error {
	in.Title = strings.TrimSpace(in.Title)
	in.URL = strings.TrimSpace(in.URL)
	if in.Title == "" {
		return httpx.Invalid("falta el título del enlace")
	}
	// El valor termina en un href del portal: solo http(s) absolutas, nada de javascript:.
	u, err := url.Parse(in.URL)
	if err != nil || (u.Scheme != "https" && u.Scheme != "http") || u.Host == "" {
		return httpx.Invalid("la URL debe comenzar con http:// o https://")
	}
	return nil
}

func (s *Service) AddLink(ctx context.Context, projectID int64, in LinkInput) error {
	if err := normalizeLink(&in); err != nil {
		return err
	}
	return s.repo.addLink(ctx, projectID, in)
}

func (s *Service) EditLink(ctx context.Context, projectID, id int64, in LinkInput) error {
	if err := normalizeLink(&in); err != nil {
		return err
	}
	return s.repo.updateLink(ctx, projectID, id, in)
}

func (s *Service) DeleteLink(ctx context.Context, projectID, id int64) error {
	return s.repo.deleteLink(ctx, projectID, id)
}

func (r *Repository) links(ctx context.Context, projectID int64) ([]Link, error) {
	rows, err := r.db.QueryContext(ctx,
		`SELECT id, proyecto_id, titulo, url, posicion, creado_en
		 FROM proyecto_enlaces WHERE proyecto_id = $1 ORDER BY posicion, id`, projectID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := []Link{}
	for rows.Next() {
		var l Link
		if err := rows.Scan(&l.ID, &l.ProjectID, &l.Title, &l.URL, &l.Position, &l.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, l)
	}
	return list, rows.Err()
}

func (r *Repository) addLink(ctx context.Context, projectID int64, in LinkInput) error {
	_, err := r.db.ExecContext(ctx,
		`INSERT INTO proyecto_enlaces (proyecto_id, titulo, url, posicion)
		 VALUES ($1, $2, $3, (SELECT COALESCE(MAX(posicion) + 1, 0) FROM proyecto_enlaces WHERE proyecto_id = $4))`,
		projectID, in.Title, in.URL, projectID,
	)
	if database.IsForeignKey(err) {
		return errNotFound
	}
	return err
}

func (r *Repository) updateLink(ctx context.Context, projectID, id int64, in LinkInput) error {
	res, err := r.db.ExecContext(ctx,
		`UPDATE proyecto_enlaces SET titulo = $1, url = $2 WHERE id = $3 AND proyecto_id = $4`,
		in.Title, in.URL, id, projectID,
	)
	if err != nil {
		return err
	}
	return affected(res, errLinkNotFound)
}

func (r *Repository) deleteLink(ctx context.Context, projectID, id int64) error {
	res, err := r.db.ExecContext(ctx, `DELETE FROM proyecto_enlaces WHERE id = $1 AND proyecto_id = $2`, id, projectID)
	if err != nil {
		return err
	}
	return affected(res, errLinkNotFound)
}
