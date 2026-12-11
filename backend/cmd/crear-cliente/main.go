// crear-cliente crea un cliente y su cuenta de acceso al portal con una contraseña aleatoria,
// que queda en un archivo que solo puede leer su dueño. Si el correo ya tiene cuenta, no hace nada.
// El cliente también puede definir su propia contraseña con "¿Olvidaste tu contraseña?".
//
//	go run ./cmd/crear-cliente -correo persona@dominio.cl -nombre "Nombre Apellido" [-empresa "Empresa"] [-archivo credenciales_clientes.txt]
package main

import (
	"context"
	"crypto/rand"
	"flag"
	"fmt"
	"log"
	"os"
	"strings"

	"backend/internal/accounts"
	"backend/internal/auth"
	"backend/internal/clients"
	"backend/internal/config"
	"backend/internal/platform/database"
	"backend/internal/server"

	"github.com/joho/godotenv"
)

// Sin caracteres que se confundan al copiarlos a mano (0/O, 1/l/I).
const passwordChars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"

func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}

func run() error {
	email := flag.String("correo", "", "correo de la cuenta (obligatorio)")
	name := flag.String("nombre", "", "nombre de la persona (obligatorio)")
	company := flag.String("empresa", "", "nombre del cliente; por defecto, el de la persona")
	path := flag.String("archivo", "credenciales_clientes.txt", "archivo donde se anota la contraseña")
	flag.Parse()

	*email = auth.NormalizeEmail(*email)
	*name = strings.TrimSpace(*name)
	if *email == "" || *name == "" {
		flag.Usage()
		return fmt.Errorf("faltan -correo o -nombre")
	}
	if strings.TrimSpace(*company) == "" {
		*company = *name
	}

	_ = godotenv.Load("../.env")
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	ctx := context.Background()
	db, err := database.Open(cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer db.Close()
	if err := database.Migrate(ctx, db); err != nil {
		return err
	}

	accountsService := server.NewContainer(db, cfg).AccountsService
	existing, err := accountsService.List(ctx)
	if err != nil {
		return err
	}
	for _, a := range existing {
		if a.Email == *email {
			fmt.Printf("%s ya tiene cuenta (rol %s), no se modifica\n", *email, a.Role)
			return nil
		}
	}

	client, err := clients.NewService(clients.NewRepository(db)).Create(ctx, clients.Input{
		Name: *company, ContactName: *name, Email: *email,
	})
	if err != nil {
		return fmt.Errorf("cliente: %w", err)
	}

	password := newPassword()
	in := accounts.CreateInput{Email: *email, Name: *name, Role: auth.RoleClient, ClientIDs: []int64{client.ID}}
	if err := accountsService.CreateActive(ctx, in, password); err != nil {
		return fmt.Errorf("cuenta: %w", err)
	}

	file, err := os.OpenFile(*path, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	defer file.Close()
	if _, err := fmt.Fprintf(file, "%s\t%s\tcliente #%d\n", *email, password, client.ID); err != nil {
		return err
	}
	fmt.Printf("cliente #%d y cuenta de %s creados; contraseña anotada en %s\n", client.ID, *email, *path)
	return nil
}

// newPassword genera 16 caracteres aleatorios en grupos de 4, con guiones: 19 en total.
func newPassword() string {
	var b strings.Builder
	for i, n := range randomBytes(16) {
		if i > 0 && i%4 == 0 {
			b.WriteByte('-')
		}
		b.WriteByte(passwordChars[int(n)%len(passwordChars)])
	}
	return b.String()
}

// randomBytes descarta los valores altos para que todos los caracteres sean igual de probables.
func randomBytes(n int) []byte {
	limit := 256 - 256%len(passwordChars)
	out := make([]byte, 0, n)
	buf := make([]byte, 1)
	for len(out) < n {
		rand.Read(buf)
		if int(buf[0]) < limit {
			out = append(out, buf[0])
		}
	}
	return out
}
