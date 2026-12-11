import { cabeceraSesion } from "@/lib/sesionAdmin";
import type { Cliente, DetalleProyecto, ProyectoCliente } from "@/lib/proyectosClientes";

// Solo servidor (usa la cookie de sesión). Los tipos y utilidades que también usan
// los componentes de cliente viven en proyectosClientes.ts.

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8080";

// Lectura con la sesión de quien está conectado. El backend decide qué puede ver.
async function leer<T>(ruta: string): Promise<T | null> {
    const res = await fetch(`${BACKEND_URL}${ruta}`, {
        headers: (await cabeceraSesion()) ?? {},
        cache: "no-store",
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Error al leer ${ruta}: ${res.status}`);
    return res.json();
}

// ---------- Portal del cliente ----------

export async function getMisProyectos(): Promise<DetalleProyecto[]> {
    const lista = (await leer<ProyectoCliente[]>("/api/portal/projects")) ?? [];
    const detalles = await Promise.all(lista.map(async (p) => completar(await leer<DetalleProyecto>(`/api/portal/projects/${p.id}`))));
    return detalles.filter((d): d is DetalleProyecto => d !== null);
}

// ---------- Panel ----------

export const getProyectosAdmin = async () => (await leer<ProyectoCliente[]>("/api/admin/projects")) ?? [];
export const getClientesAdmin = async () => (await leer<Cliente[]>("/api/admin/clients")) ?? [];
export const getProyectoAdmin = async (id: number) => completar(await leer<DetalleProyecto>(`/api/admin/projects/${id}`));

// Un backend sin la última versión puede omitir listas: se dejan vacías en vez de romper la página.
function completar(d: DetalleProyecto | null): DetalleProyecto | null {
    return d && { ...d, links: d.links ?? [], updates: d.updates ?? [] };
}
