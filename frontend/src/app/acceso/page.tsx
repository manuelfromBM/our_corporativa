import type { Metadata } from "next";
import { redirect } from "next/navigation";
import FormularioAccesoCliente from "@/components/Cliente-components/FormularioAccesoCliente";
import { getUsuarioSesion, inicioSegunRol } from "@/lib/sesionAdmin";

export const metadata: Metadata = {
    title: "Acceso clientes",
    robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AccesoPage() {
    const usuario = await getUsuarioSesion();
    if (usuario) redirect(inicioSegunRol(usuario.role));
    return <FormularioAccesoCliente />;
}
