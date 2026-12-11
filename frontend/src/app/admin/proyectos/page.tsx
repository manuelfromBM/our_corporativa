import type { Metadata } from "next";
import PanelPortafolio from "@/components/Admin-components/PanelPortafolio";
import { getPortafolioAdmin } from "@/lib/contenidoApi";
import { requerirEquipo } from "@/lib/sesionAdmin";

export const metadata: Metadata = {
    title: "Proyectos",
};

export const dynamic = "force-dynamic";

export default async function ProyectosAdminPage() {
    await requerirEquipo();
    const proyectos = await getPortafolioAdmin();
    return <PanelPortafolio proyectos={proyectos} />;
}
