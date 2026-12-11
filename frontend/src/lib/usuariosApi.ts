import type { Rol } from "@/lib/permisos";
import { cabeceraSesion } from "@/lib/sesionAdmin";

// Solo servidor (usa la cookie de sesión). El backend exige rol admin.

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8080";

export interface Cuenta {
    id: number;
    email: string;
    name: string;
    role: Rol;
    active: boolean;
    pending: boolean; // Invitado que aún no define su contraseña.
    client_ids: number[];
    member_slug: string; // Perfil de "Nosotros" que puede editar ("" si no tiene).
    created_at: string;
}

export async function getCuentasAdmin(): Promise<Cuenta[]> {
    const res = await fetch(`${BACKEND_URL}/api/admin/users`, {
        headers: (await cabeceraSesion()) ?? {},
        cache: "no-store",
    });
    if (!res.ok) throw new Error(`Error al obtener las cuentas: ${res.status}`);
    return (await res.json()) ?? [];
}
