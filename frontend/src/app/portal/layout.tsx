import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Mis proyectos",
    robots: { index: false, follow: false },
};

// Layout aislado (sin navbar del sitio) para el portal de clientes.
export default function PortalLayout({ children }: { children: React.ReactNode }) {
    return <main>{children}</main>;
}
