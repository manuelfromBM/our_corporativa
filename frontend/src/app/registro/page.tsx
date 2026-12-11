import type { Metadata } from "next";
import { redirect } from "next/navigation";
import FormularioRegistroCliente from "@/components/Cliente-components/FormularioRegistroCliente";
import { getUsuarioSesion, inicioSegunRol } from "@/lib/sesionAdmin";

export const metadata: Metadata = {
    title: "Crea tu cuenta",
    robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function RegistroPage() {
    const usuario = await getUsuarioSesion();
    if (usuario) redirect(inicioSegunRol(usuario.role));
    return <FormularioRegistroCliente />;
}
