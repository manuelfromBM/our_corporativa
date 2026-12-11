// Tipos y utilidades del portal de clientes. Sin dependencias de servidor:
// se pueden importar desde componentes "use client".

export type EstadoProyecto =
    | "por_iniciar" | "levantamiento" | "diseno" | "desarrollo" | "revision" | "entregado" | "pausado";

export const ETIQUETA_ESTADO: Record<EstadoProyecto, string> = {
    por_iniciar: "Por iniciar",
    levantamiento: "Levantamiento",
    diseno: "Diseño",
    desarrollo: "Desarrollo",
    revision: "Revisión",
    entregado: "Entregado",
    pausado: "Pausado",
};

export interface Enlace {
    id: number;
    title: string;
    url: string;
}

export interface Comentario {
    id: number;
    author_name: string;
    title: string;
    body: string;
    created_at: string;
    visible_to_client?: boolean; // Solo en el panel.
}

export interface ProyectoCliente {
    id: number;
    client_id?: number; // Solo en el panel.
    client_name: string;
    name: string;
    description: string;
    status: EstadoProyecto;
    progress: number;
    started_on: string | null;
    due_on: string | null;
    updated_at: string;
}

export interface DetalleProyecto extends ProyectoCliente {
    links: Enlace[];
    updates: Comentario[];
}

export interface Cliente {
    id: number;
    name: string;
    contact_name: string;
    email: string;
}

// "2026-12-10T14:03:00Z" -> "10 dic 2026"
export function formatearFecha(iso: string | null) {
    if (!iso) return "";
    const fecha = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
    if (Number.isNaN(fecha.getTime())) return iso;
    return fecha.toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Santiago" });
}
