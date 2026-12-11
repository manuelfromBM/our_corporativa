import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/Admin-components/Admin.module.css";
import { ETIQUETA_ROL, puede } from "@/lib/permisos";
import { requerirEquipo } from "@/lib/sesionAdmin";
import { cerrarSesion } from "./acciones";

export const metadata: Metadata = {
    title: "Panel del equipo",
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
    const usuario = await requerirEquipo();
    const rol = usuario.role;

    // Solo aparecen las secciones que el rol puede usar (ver lib/permisos.ts).
    const secciones = [
        puede(rol, "solicitudes") && { href: "/admin/solicitudes", texto: "Ver solicitudes" },
        puede(rol, "portafolio") && { href: "/admin/proyectos", texto: "Editar proyectos" },
        puede(rol, "equipoCompleto")
            ? { href: "/admin/equipo", texto: "Editar equipo" }
            : usuario.member_slug && { href: `/admin/equipo/${usuario.member_slug}`, texto: "Editar mi perfil" },
        puede(rol, "verClientes") && { href: "/admin/clientes", texto: "Proyectos de clientes" },
        puede(rol, "usuarios") && { href: "/admin/usuarios", texto: "Usuarios" },
    ].filter((s): s is { href: string; texto: string } => Boolean(s));

    return (
        <section className={styles.pantalla}>
            <div className={styles.tarjeta}>
                <span className={styles.etiqueta}>Panel interno · {ETIQUETA_ROL[rol]}</span>
                <h1 className={styles.titulo}>Hola, {usuario.name}</h1>
                <p className={styles.texto}>Elige qué quieres revisar.</p>

                {secciones.map((s, i) => (
                    <Link key={s.href} href={s.href} className={i === 0 ? styles.boton : styles.botonSecundario}>
                        {s.texto}
                    </Link>
                ))}
                {!puede(rol, "equipoCompleto") && !usuario.member_slug && (
                    <p className={styles.texto}>
                        Tu cuenta aún no tiene un perfil de &quot;Nosotros&quot; asignado. Pídeselo a un admin.
                    </p>
                )}
                <form action={cerrarSesion}>
                    <button type="submit" className={styles.botonSecundario}>
                        Cerrar sesión
                    </button>
                </form>
            </div>
        </section>
    );
}
