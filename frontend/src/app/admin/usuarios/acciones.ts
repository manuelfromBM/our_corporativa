"use server";

import { revalidatePath } from "next/cache";
import { escribirAdmin, type ResultadoAccion } from "@/lib/contenidoApi";
import type { RolEquipo } from "@/lib/permisos";

// El backend valida sesión y rol (admin) en cada llamada; aquí solo se reenvía y se refresca.

function refrescar<T extends ResultadoAccion>(r: T): T {
    if (r.ok) revalidatePath("/admin/usuarios");
    return r;
}

export type ResultadoInvitacion = { ok: true; correoEnviado: boolean } | { ok: false; error: string };

// Crea la cuenta sin contraseña y le envía el enlace para activarla.
export async function invitarUsuario(datos: {
    email: string;
    name: string;
    role: RolEquipo;
    member_slug: string;
}): Promise<ResultadoInvitacion> {
    const r = refrescar(await escribirAdmin("POST", "/users", datos));
    if (!r.ok) return r;
    const enviado = (r.datos as { invitation_sent?: boolean } | undefined)?.invitation_sent;
    return { ok: true, correoEnviado: enviado !== false };
}

export async function reenviarInvitacion(id: number) {
    return refrescar(await escribirAdmin("POST", `/users/${id}/invitation`));
}

export async function actualizarCuenta(id: number, cambios: { role?: RolEquipo; active?: boolean; member_slug?: string }) {
    return refrescar(await escribirAdmin("PATCH", `/users/${id}`, cambios));
}
