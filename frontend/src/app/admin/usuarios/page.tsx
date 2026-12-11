import type { Metadata } from "next";
import PanelUsuarios from "@/components/Admin-components/PanelUsuarios";
import { getTeam } from "@/lib/teamApi";
import { getCuentasAdmin } from "@/lib/usuariosApi";
import { requerirPermiso } from "@/lib/sesionAdmin";

export const metadata: Metadata = {
    title: "Usuarios",
};

export const dynamic = "force-dynamic";

export default async function UsuariosAdminPage() {
    const usuario = await requerirPermiso("usuarios");
    const [cuentas, equipo] = await Promise.all([getCuentasAdmin(), getTeam().catch(() => [])]);
    const miembros = equipo.map((m) => ({ slug: m.slug, name: m.name }));
    return <PanelUsuarios cuentas={cuentas} miembros={miembros} miId={usuario.id} />;
}
