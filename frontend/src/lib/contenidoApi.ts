import type { Proyecto } from "@/components/BM-components/Proyectos/Proyectos.data";
import type { TeamMember } from "@/components/BM-components/Nosotros/ProfileTeam/ProfileTeamData";
import { cabeceraSesion } from "@/lib/sesionAdmin";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8080";

// Etiquetas de caché: las acciones del panel las invalidan para que la home se actualice al instante.
export const TAG_PORTAFOLIO = "portafolio";
export const TAG_EQUIPO = "equipo";

// La home se regenera como mucho cada minuto; si el backend no responde, la sección se oculta
// (o usa su respaldo) en vez de romper la página principal.
async function getPublico<T>(ruta: string, tag: string): Promise<T | null> {
    try {
        const res = await fetch(`${BACKEND_URL}${ruta}`, { next: { revalidate: 60, tags: [tag] } });
        if (!res.ok) throw new Error(`status ${res.status}`);
        return (await res.json()) as T;
    } catch (error) {
        console.error(`[contenido] no se pudo leer ${ruta}:`, error);
        return null;
    }
}

export const getPortafolioPublico = () => getPublico<Proyecto[]>("/api/portafolio", TAG_PORTAFOLIO);
export const getEquipoPublico = () => getPublico<TeamMember[]>("/api/team", TAG_EQUIPO);

// ---------- Panel (con la sesión de quien está conectado) ----------

export async function getPortafolioAdmin(): Promise<Proyecto[]> {
    const res = await fetch(`${BACKEND_URL}/api/admin/portafolio`, {
        headers: (await cabeceraSesion()) ?? {},
        cache: "no-store",
    });
    if (!res.ok) throw new Error(`Error al obtener el portafolio: ${res.status}`);
    return res.json();
}

export type ResultadoAccion = { ok: true; datos?: unknown } | { ok: false; error: string };

// Escritura en el backend. Devuelve el mensaje de error del backend para mostrarlo en el formulario.
export async function escribirAdmin(metodo: "POST" | "PUT" | "PATCH" | "DELETE", ruta: string, datos?: unknown): Promise<ResultadoAccion> {
    const cabecera = await cabeceraSesion();
    if (!cabecera) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };
    try {
        const res = await fetch(`${BACKEND_URL}/api/admin${ruta}`, {
            method: metodo,
            headers: { ...cabecera, "Content-Type": "application/json" },
            body: datos === undefined ? undefined : JSON.stringify(datos),
            cache: "no-store",
        });
        if (res.ok) return { ok: true, datos: await res.json().catch(() => undefined) };
        const data = await res.json().catch(() => ({}));
        return { ok: false, error: typeof data.error === "string" ? data.error : `Error ${res.status}` };
    } catch (error) {
        console.error(`[admin] ${metodo} ${ruta}:`, error);
        return { ok: false, error: "El backend no está disponible." };
    }
}
