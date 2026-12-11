import type { Metadata } from "next";
import EditorMiembro from "@/components/Admin-components/EditorMiembro";
import { requerirEquipo } from "@/lib/sesionAdmin";

export const metadata: Metadata = {
    title: "Nuevo integrante",
};

export const dynamic = "force-dynamic";

export default async function NuevoMiembroPage() {
    await requerirEquipo();
    return <EditorMiembro />;
}
