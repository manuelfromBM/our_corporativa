import type { Metadata } from "next";
import EditorMiembro from "@/components/Admin-components/EditorMiembro";
import { requerirPermiso } from "@/lib/sesionAdmin";

export const metadata: Metadata = {
    title: "Nuevo integrante",
};

export const dynamic = "force-dynamic";

export default async function NuevoMiembroPage() {
    await requerirPermiso("equipoCompleto");
    return <EditorMiembro />;
}
