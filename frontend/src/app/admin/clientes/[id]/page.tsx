import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DetalleProyectoCliente from "@/components/Admin-components/DetalleProyectoCliente";
import { getClientesAdmin, getProyectoAdmin } from "@/lib/proyectosClientesApi";
import { puede } from "@/lib/permisos";
import { requerirPermiso } from "@/lib/sesionAdmin";

export const metadata: Metadata = {
    title: "Proyecto de cliente",
};

export const dynamic = "force-dynamic";

export default async function ProyectoClienteAdminPage({ params }: { params: Promise<{ id: string }> }) {
    const usuario = await requerirPermiso("verClientes");
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id <= 0) notFound();
    // Solo quien gestiona clientes puede reasignar el proyecto (y leer la lista de clientes).
    const gestiona = puede(usuario.role, "gestionarClientes");
    const [proyecto, clientes] = await Promise.all([getProyectoAdmin(id), gestiona ? getClientesAdmin() : []]);
    if (!proyecto) notFound();
    return (
        <DetalleProyectoCliente
            proyecto={proyecto}
            clientes={clientes}
            puedeGestionar={gestiona}
            puedeEscribir={puede(usuario.role, "comentarClientes")}
        />
    );
}
