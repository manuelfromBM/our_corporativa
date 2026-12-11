import { NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8080";

// Reenvía el registro de clientes al backend y devuelve al navegador la cookie de sesión.
export async function POST(request: Request) {
    const { nombre, correo, password } = await request.json().catch(() => ({}));
    if (typeof nombre !== "string" || typeof correo !== "string" || typeof password !== "string") {
        return NextResponse.json({ error: "Faltan datos del registro." }, { status: 400 });
    }

    try {
        const res = await fetch(`${BACKEND_URL}/api/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: nombre, email: correo, password }),
            cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        const respuesta = NextResponse.json(data, { status: res.status });
        res.headers.getSetCookie().forEach((cookie) => respuesta.headers.append("Set-Cookie", cookie));
        return respuesta;
    } catch (error) {
        console.error("[registro] backend no disponible:", error);
        return NextResponse.json({ error: "El servicio no está disponible. Intenta de nuevo en unos minutos." }, { status: 503 });
    }
}
