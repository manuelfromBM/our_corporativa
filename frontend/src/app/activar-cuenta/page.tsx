import type { Metadata } from "next";
import FormularioRestablecer from "@/components/Admin-components/FormularioRestablecer";

export const metadata: Metadata = {
    title: "Activa tu cuenta",
    robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

// Destino del correo de invitación. El backend usa el mismo endpoint que la recuperación.
export default async function ActivarCuentaPage({
    searchParams,
}: {
    searchParams: Promise<{ token?: string }>;
}) {
    const { token } = await searchParams;
    return <FormularioRestablecer token={token ?? ""} />;
}
