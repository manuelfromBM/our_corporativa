const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8080";

// Sirve las imágenes subidas desde el panel. El navegador nunca habla directo con el backend;
// la respuesta trae Cache-Control inmutable, así que la CDN la guarda y el backend casi no se toca.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (!/^\d+$/.test(id)) return new Response("No encontrada", { status: 404 });

    const res = await fetch(`${BACKEND_URL}/api/imagenes/${id}`, { cache: "no-store" });
    if (!res.ok) return new Response("No encontrada", { status: res.status === 404 ? 404 : 502 });

    return new Response(res.body, {
        headers: {
            "Content-Type": res.headers.get("Content-Type") ?? "application/octet-stream",
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
        },
    });
}
