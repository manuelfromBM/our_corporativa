import type { Metadata } from "next";
import { redirect } from "next/navigation";
import EditorMiembro from "@/components/Admin-components/EditorMiembro";
import { puede } from "@/lib/permisos";
import { requerirEquipo } from "@/lib/sesionAdmin";

export const metadata: Metadata = {
    title: "Nuevo integrante",
};

export const dynamic = "force-dynamic";

export default async function NuevoMiembroPage() {
    const usuario = await requerirEquipo();
    if (puede(usuario.role, "equipoCompleto")) return <EditorMiembro />;
    // Socios y developers crean un solo perfil, el suyo; si ya lo tienen, van a editarlo.
    if (usuario.member_slug) redirect(`/admin/equipo/${usuario.member_slug}`);
    return <EditorMiembro soloPropio nombreInicial={usuario.name} />;
}
