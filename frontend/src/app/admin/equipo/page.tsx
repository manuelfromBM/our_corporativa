import type { Metadata } from "next";
import PanelEquipo from "@/components/Admin-components/PanelEquipo";
import { getTeam } from "@/lib/teamApi";
import { requerirPermiso } from "@/lib/sesionAdmin";

export const metadata: Metadata = {
    title: "Equipo",
};

export const dynamic = "force-dynamic";

export default async function EquipoAdminPage() {
    await requerirPermiso("equipoCompleto");
    const equipo = await getTeam();
    return <PanelEquipo equipo={equipo} />;
}
