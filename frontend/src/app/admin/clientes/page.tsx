import type { Metadata } from "next";
import PanelProyectosClientes from "@/components/Admin-components/PanelProyectosClientes";
import { getClientesAdmin, getProyectosAdmin } from "@/lib/proyectosClientesApi";
import { puede } from "@/lib/permisos";
import { requerirPermiso } from "@/lib/sesionAdmin";

export const metadata: Metadata = {
    title: "Proyectos de clientes",
};

export const dynamic = "force-dynamic";

export default async function ClientesAdminPage() {
    const usuario = await requerirPermiso("verClientes");
    // Solo quien crea proyectos necesita la lista de clientes (un developer no puede leerla).
    const gestiona = puede(usuario.role, "gestionarClientes");
    const [proyectos, clientes] = await Promise.all([getProyectosAdmin(), gestiona ? getClientesAdmin() : []]);
    return (
        <PanelProyectosClientes
            proyectos={proyectos}
            clientes={clientes}
            puedeGestionar={gestiona}
            puedeEscribir={puede(usuario.role, "comentarClientes")}
        />
    );
}
