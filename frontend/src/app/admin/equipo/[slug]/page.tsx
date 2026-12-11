import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EditorMiembro from "@/components/Admin-components/EditorMiembro";
import { getMemberBySlug } from "@/lib/teamApi";
import { requerirEquipo } from "@/lib/sesionAdmin";

export const metadata: Metadata = {
    title: "Editar integrante",
};

export const dynamic = "force-dynamic";

export default async function EditarMiembroPage({ params }: { params: Promise<{ slug: string }> }) {
    await requerirEquipo();
    const { slug } = await params;
    const miembro = await getMemberBySlug(slug);
    if (!miembro) notFound();
    // key: al cambiar el slug se monta un editor nuevo con los datos guardados.
    return <EditorMiembro key={miembro.slug} miembro={miembro} />;
}
