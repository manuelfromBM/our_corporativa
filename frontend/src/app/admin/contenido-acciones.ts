"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import type { Proyecto } from "@/components/BM-components/Proyectos/Proyectos.data";
import type { TeamMember } from "@/components/BM-components/Nosotros/ProfileTeam/ProfileTeamData";
import { escribirAdmin, TAG_EQUIPO, TAG_PORTAFOLIO, type ResultadoAccion } from "@/lib/contenidoApi";
import { cabeceraSesion } from "@/lib/sesionAdmin";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8080";

// El backend valida la sesión y el rol en cada llamada; aquí solo se reenvía y se refresca la caché.

function refrescarPortafolio(r: ResultadoAccion) {
    if (r.ok) {
        revalidateTag(TAG_PORTAFOLIO);
        revalidatePath("/admin/proyectos");
    }
    return r;
}

function refrescarEquipo(r: ResultadoAccion, ...slugs: string[]) {
    if (r.ok) {
        revalidateTag(TAG_EQUIPO);
        revalidatePath("/admin/equipo");
        for (const s of slugs) revalidatePath(`/equipo/${s}`);
    }
    return r;
}

export async function guardarProyecto(id: number | null, datos: Omit<Proyecto, "id">) {
    const r = id === null
        ? await escribirAdmin("POST", "/portafolio", datos)
        : await escribirAdmin("PUT", `/portafolio/${id}`, datos);
    return refrescarPortafolio(r);
}

export async function eliminarProyecto(id: number) {
    return refrescarPortafolio(await escribirAdmin("DELETE", `/portafolio/${id}`));
}

export async function guardarMiembro(slugOriginal: string | null, datos: TeamMember) {
    const r = slugOriginal === null
        ? await escribirAdmin("POST", "/team", datos)
        : await escribirAdmin("PUT", `/team/${encodeURIComponent(slugOriginal)}`, datos);
    return refrescarEquipo(r, datos.slug, ...(slugOriginal ? [slugOriginal] : []));
}

export async function eliminarMiembro(slug: string) {
    return refrescarEquipo(await escribirAdmin("DELETE", `/team/${encodeURIComponent(slug)}`), slug);
}

export async function ordenarEquipo(slugs: string[]) {
    return refrescarEquipo(await escribirAdmin("PUT", "/team/order", { slugs }));
}

// Sube una imagen (ya achicada en el navegador) y devuelve la ruta con que se sirve, ej. /api/imagenes/12.
export async function subirImagen(datos: FormData): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
    const archivo = datos.get("imagen");
    if (!(archivo instanceof File) || archivo.size === 0) return { ok: false, error: "No llegó ninguna imagen." };
    const cabecera = await cabeceraSesion();
    if (!cabecera) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };
    try {
        const res = await fetch(`${BACKEND_URL}/api/admin/imagenes`, {
            method: "POST",
            headers: { ...cabecera, "Content-Type": archivo.type || "application/octet-stream" },
            body: await archivo.arrayBuffer(),
            cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && typeof data.url === "string") return { ok: true, url: data.url };
        return { ok: false, error: typeof data.error === "string" ? data.error : `Error ${res.status}` };
    } catch (error) {
        console.error("[admin] subir imagen:", error);
        return { ok: false, error: "El backend no está disponible." };
    }
}
