import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DetalleProyectoCliente from "@/components/Admin-components/DetalleProyectoCliente";
import { getProyectoAdmin } from "@/lib/proyectosClientesApi";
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
    const proyecto = await getProyectoAdmin(id);
    if (!proyecto) notFound();
    return <DetalleProyectoCliente proyecto={proyecto} puedeEscribir={puede(usuario.role, "comentarClientes")} />;
}
