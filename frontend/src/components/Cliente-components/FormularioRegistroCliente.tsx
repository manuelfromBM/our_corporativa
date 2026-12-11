"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import MarcaBM from "./MarcaBM";
import styles from "./AuthCliente.module.css";

// Debe coincidir con config.MinPasswordLength del backend.
const MIN_LARGO = 12;

export default function FormularioRegistroCliente() {
    const router = useRouter();
    const [nombre, setNombre] = useState("");
    const [correo, setCorreo] = useState("");
    const [password, setPassword] = useState("");
    const [confirmar, setConfirmar] = useState("");
    const [error, setError] = useState("");
    const [enviando, setEnviando] = useState(false);

    async function registrar(e: FormEvent) {
        e.preventDefault();
        setError("");
        if (password.length < MIN_LARGO) {
            setError(`La contraseña debe tener al menos ${MIN_LARGO} caracteres.`);
            return;
        }
        if (password !== confirmar) {
            setError("Las contraseñas no coinciden.");
            return;
        }

        setEnviando(true);
        try {
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nombre, correo, password }),
            });
            if (res.ok) {
                // El backend ya dejó la sesión iniciada: directo al portal.
                router.replace("/portal");
                router.refresh();
                return;
            }
            const data = await res.json().catch(() => ({}));
            setError(data.error ?? "No se pudo crear la cuenta.");
        } catch {
            setError("No se pudo conectar. Intenta de nuevo.");
        }
        setEnviando(false);
    }

    return (
        <section className={styles.pantalla}>
            <div className={styles.caja}>
                <MarcaBM />
                <form className={styles.tarjeta} onSubmit={registrar}>
                    <span className={styles.etiqueta}>Portal de clientes</span>
                    <h1 className={styles.titulo}>Crea tu cuenta</h1>
                    <p className={styles.texto}>Sigue el avance de tu proyecto con BM Code Lab.</p>

                    <label className={styles.campo}>
                        Nombre
                        <input
                            className={styles.input}
                            value={nombre}
                            onChange={(e) => setNombre(e.target.value)}
                            autoComplete="name"
                            maxLength={100}
                            autoFocus
                            required
                        />
                    </label>
                    <label className={styles.campo}>
                        Correo
                        <input
                            className={styles.input}
                            type="email"
                            value={correo}
                            onChange={(e) => setCorreo(e.target.value)}
                            autoComplete="email"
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
                            autoComplete="new-password"
                            minLength={MIN_LARGO}
                            required
                        />
                        <span className={styles.ayuda}>Mínimo {MIN_LARGO} caracteres.</span>
                    </label>
                    <label className={styles.campo}>
                        Repite la contraseña
                        <input
                            className={styles.input}
                            type="password"
                            value={confirmar}
                            onChange={(e) => setConfirmar(e.target.value)}
                            autoComplete="new-password"
                            minLength={MIN_LARGO}
                            required
                        />
                    </label>

                    {error && <p className={styles.error} role="alert">{error}</p>}

                    <button type="submit" className={styles.boton} disabled={enviando}>
                        {enviando ? "Creando cuenta…" : "Crear cuenta"}
                    </button>
                    <p className={styles.pie}>
                        ¿Ya tienes cuenta? <Link href="/acceso">Ingresa</Link>
                    </p>
                </form>
            </div>
        </section>
    );
}
