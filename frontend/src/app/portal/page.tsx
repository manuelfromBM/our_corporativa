import PortalCliente from "@/components/Portal-components/PortalCliente";
import { getMisProyectos } from "@/lib/proyectosClientesApi";
import { requerirCliente } from "@/lib/sesionAdmin";

export const dynamic = "force-dynamic";

export default async function PortalPage() {
    const usuario = await requerirCliente();
    const proyectos = await getMisProyectos();
    return <PortalCliente nombre={usuario.name} proyectos={proyectos} />;
}
