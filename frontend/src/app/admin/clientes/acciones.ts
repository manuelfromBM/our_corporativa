"use server";

import { revalidatePath } from "next/cache";
import { escribirAdmin, type ResultadoAccion } from "@/lib/contenidoApi";

// El backend valida sesión y rol (admin) en cada llamada; aquí solo se reenvía y se refresca.

function refrescar(r: ResultadoAccion, proyectoId?: number) {
    if (r.ok) {
        revalidatePath("/admin/clientes");
        if (proyectoId) revalidatePath(`/admin/clientes/${proyectoId}`);
    }
    return r;
}

export async function crearCliente(datos: { name: string; contact_name: string; email: string }) {
    return refrescar(await escribirAdmin("POST", "/clients", datos));
}

export async function crearProyectoCliente(datos: { client_id: number; name: string; description: string }) {
    return refrescar(await escribirAdmin("POST", "/projects", datos));
}

// Cambia el cliente dueño del proyecto: lo verán las cuentas de ese cliente en /portal.
export async function asignarClienteProyecto(proyectoId: number, clienteId: number) {
    return refrescar(await escribirAdmin("PUT", `/projects/${proyectoId}/client`, { client_id: clienteId }), proyectoId);
}

export async function agregarEnlace(proyectoId: number, datos: { title: string; url: string }) {
    return refrescar(await escribirAdmin("POST", `/projects/${proyectoId}/links`, datos), proyectoId);
}

export async function eliminarEnlace(proyectoId: number, enlaceId: number) {
    return refrescar(await escribirAdmin("DELETE", `/projects/${proyectoId}/links/${enlaceId}`), proyectoId);
}

export async function agregarComentario(
    proyectoId: number,
    datos: { title: string; body: string; visible_to_client: boolean },
) {
    return refrescar(await escribirAdmin("POST", `/projects/${proyectoId}/updates`, datos), proyectoId);
}

export async function eliminarComentario(proyectoId: number, comentarioId: number) {
    return refrescar(await escribirAdmin("DELETE", `/projects/${proyectoId}/updates/${comentarioId}`), proyectoId);
}
