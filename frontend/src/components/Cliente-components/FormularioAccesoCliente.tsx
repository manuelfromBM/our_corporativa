"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import MarcaBM from "./MarcaBM";
import styles from "./AuthCliente.module.css";

export default function FormularioAccesoCliente() {
    const router = useRouter();
    const [correo, setCorreo] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [enviando, setEnviando] = useState(false);

    async function ingresar(e: FormEvent) {
        e.preventDefault();
        setError("");
        setEnviando(true);
        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ usuario: correo, password, portal: "cliente" }),
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                // Este login solo admite clientes (el backend rechaza al equipo).
                router.replace("/portal");
                router.refresh();
                return;
            }
            setError(res.status === 401 ? "Correo o contraseña incorrectos." : data.error ?? "No se pudo iniciar sesión.");
        } catch {
            setError("No se pudo conectar. Intenta de nuevo.");
        }
        setEnviando(false);
    }

    return (
        <section className={styles.pantalla}>
            <div className={styles.caja}>
                <MarcaBM />
                <form className={styles.tarjeta} onSubmit={ingresar}>
                    <span className={styles.etiqueta}>Portal de clientes</span>
                    <h1 className={styles.titulo}>Ingresa a tu cuenta</h1>
                    <p className={styles.texto}>Revisa los enlaces y novedades de tu proyecto.</p>

                    <label className={styles.campo}>
                        Correo
                        <input
                            className={styles.input}
                            type="email"
                            value={correo}
                            onChange={(e) => setCorreo(e.target.value)}
                            autoComplete="email"
                            autoFocus
                            required
                        />
                    </label>
                    <label className={styles.campo}>
                        Contraseña
                        <input
                            className={styles.input}
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="current-password"
                            required
                        />
                    </label>
                    <Link href="/recuperar-contrasena" className={styles.enlaceChico}>
                        ¿Olvidaste tu contraseña?
                    </Link>

                    {error && <p className={styles.error} role="alert">{error}</p>}

                    <button type="submit" className={styles.boton} disabled={enviando}>
                        {enviando ? "Ingresando…" : "Ingresar"}
                    </button>
                    <p className={styles.pie}>
                        ¿No tienes cuenta? <Link href="/registro">Regístrate</Link>
                    </p>
                </form>
            </div>
        </section>
    );
}
