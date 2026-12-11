import type { Metadata } from "next";
import PanelProyectosClientes from "@/components/Admin-components/PanelProyectosClientes";
import { getClientesAdmin, getProyectosAdmin } from "@/lib/proyectosClientesApi";
import { requerirAdmin } from "@/lib/sesionAdmin";

export const metadata: Metadata = {
    title: "Proyectos de clientes",
};

export const dynamic = "force-dynamic";

export default async function ClientesAdminPage() {
    await requerirAdmin();
    const [proyectos, clientes] = await Promise.all([getProyectosAdmin(), getClientesAdmin()]);
    return <PanelProyectosClientes proyectos={proyectos} clientes={clientes} />;
}
