"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { actualizarCuenta, invitarUsuario, reenviarInvitacion } from "@/app/admin/usuarios/acciones";
import { ETIQUETA_ROL, ROLES_EQUIPO, type RolEquipo } from "@/lib/permisos";
import type { Cuenta } from "@/lib/usuariosApi";
import styles from "./Contenido.module.css";

type Miembro = { slug: string; name: string };

export default function PanelUsuarios({
    cuentas,
    miembros,
    miId,
}: {
    cuentas: Cuenta[];
    miembros: Miembro[];
    miId: number;
}) {
    return (
        <section className={styles.seccion}>
            <div className={styles.contenedor}>
                <header className={styles.encabezado}>
                    <div>
                        <Link href="/admin" className={styles.volver}>← Panel</Link>
                        <div><span className={styles.etiqueta}>Accesos</span></div>
                        <h1 className={styles.titulo}>Usuarios</h1>
                        <p className={styles.subtitulo}>
                            Invita al equipo y asigna a cada cuenta su rol y su perfil de &quot;Nosotros&quot; (el que podrá editar).
                        </p>
                    </div>
                </header>

                {cuentas.length === 0 ? (
                    <p className={styles.vacio}>Todavía no hay cuentas.</p>
                ) : (
                    <ul className={styles.lista}>
                        {cuentas.map((c) => (
                            <FilaCuenta key={c.id} cuenta={c} esYo={c.id === miId} miembros={miembros} />
                        ))}
                    </ul>
                )}

                <div className={styles.rejilla} style={{ marginTop: "2rem" }}>
                    <NuevoUsuario miembros={miembros} />
                </div>
            </div>
        </section>
    );
}

function FilaCuenta({ cuenta, esYo, miembros }: { cuenta: Cuenta; esYo: boolean; miembros: Miembro[] }) {
    const [error, setError] = useState("");
    const [aviso, setAviso] = useState("");
    const [pendiente, startTransition] = useTransition();
    const esEquipo = cuenta.role !== "cliente";

    const ejecutar = (accion: () => Promise<{ ok: boolean; error?: string }>, ok = "") =>
        startTransition(async () => {
            const r = await accion();
            setError(r.ok ? "" : (r.error ?? "Error"));
            setAviso(r.ok ? ok : "");
        });

    return (
        <li className={`${styles.fila} ${cuenta.active ? "" : styles.filaOculta}`}>
            <div className={styles.filaInfo}>
                <p className={styles.filaTitulo}>
                    {cuenta.name}
                    {esYo && " (tú)"}
                    <span className={styles.pill}>{ETIQUETA_ROL[cuenta.role] ?? cuenta.role}</span>
                    {cuenta.pending && <span className={styles.pill}>Invitación pendiente</span>}
                    {!cuenta.active && <span className={styles.pill}>Desactivada</span>}
                </p>
                <p className={styles.filaMeta}>
                    {cuenta.email}
                    {esEquipo && ` · Perfil: ${miembros.find((m) => m.slug === cuenta.member_slug)?.name ?? "sin asignar"}`}
                </p>
                {error && <p className={styles.mensajeError} role="alert">{error}</p>}
                {aviso && <p className={styles.mensajeOk}>{aviso}</p>}
            </div>
            <div className={styles.filaAcciones}>
                {esEquipo && (
                    <select
                        className={styles.input}
                        value={cuenta.member_slug}
                        disabled={pendiente}
                        aria-label={`Perfil de ${cuenta.name}`}
                        onChange={(e) => ejecutar(() => actualizarCuenta(cuenta.id, { member_slug: e.target.value }), "Perfil asignado.")}
                    >
                        <option value="">Sin perfil</option>
                        {miembros.map((m) => (
                            <option key={m.slug} value={m.slug}>{m.name}</option>
                        ))}
                    </select>
                )}
            </div>
            {/* Nadie se cambia el rol ni se desactiva a sí mismo (el backend también lo impide). */}
            {!esYo && (
                <div className={styles.filaAcciones}>
                    {esEquipo && (
                        <select
                            className={styles.input}
                            value={cuenta.role}
                            disabled={pendiente}
                            aria-label={`Rol de ${cuenta.name}`}
                            onChange={(e) => ejecutar(() => actualizarCuenta(cuenta.id, { role: e.target.value as RolEquipo }), "Rol actualizado.")}
                        >
                            {ROLES_EQUIPO.map((r) => (
                                <option key={r.valor} value={r.valor}>{r.etiqueta}</option>
                            ))}
                        </select>
                    )}
                    {cuenta.pending && cuenta.active && (
                        <button
                            type="button"
                            className={styles.btnSec}
                            disabled={pendiente}
                            onClick={() => ejecutar(() => reenviarInvitacion(cuenta.id), "Invitación reenviada.")}
                        >
                            Reenviar invitación
                        </button>
                    )}
                    <button
                        type="button"
                        className={cuenta.active ? styles.btnPeligro : styles.btnSec}
                        disabled={pendiente}
                        onClick={() => {
                            if (cuenta.active && !confirm(`¿Desactivar la cuenta de ${cuenta.name}? No podrá iniciar sesión.`)) return;
                            ejecutar(() => actualizarCuenta(cuenta.id, { active: !cuenta.active }));
                        }}
                    >
                        {cuenta.active ? "Desactivar" : "Reactivar"}
                    </button>
                </div>
            )}
        </li>
    );
}

const VACIO = { email: "", name: "", role: "developer" as RolEquipo, member_slug: "" };

function NuevoUsuario({ miembros }: { miembros: Miembro[] }) {
    const [datos, setDatos] = useState(VACIO);
    const [error, setError] = useState("");
    const [aviso, setAviso] = useState("");
    const [pendiente, startTransition] = useTransition();
    const set = <K extends keyof typeof datos>(k: K, v: (typeof datos)[K]) => setDatos((d) => ({ ...d, [k]: v }));

    const elegirPerfil = (slug: string) => {
        const m = miembros.find((x) => x.slug === slug);
        setDatos((d) => ({ ...d, member_slug: slug, name: d.name || m?.name || "" }));
    };

    const guardar = (e: React.FormEvent) => {
        e.preventDefault();
        startTransition(async () => {
            const r = await invitarUsuario(datos);
            if (!r.ok) {
                setError(r.error);
                setAviso("");
                return;
            }
            setError("");
            setAviso(
                r.correoEnviado
                    ? `Invitación enviada a ${datos.email}.`
                    : "La cuenta se creó, pero el correo falló. Usa «Reenviar invitación» en la lista.",
            );
            setDatos(VACIO);
        });
    };

    return (
        <form className={styles.tarjeta} onSubmit={guardar}>
            <h2 className={styles.tarjetaTitulo}>Invitar usuario del equipo</h2>
            <p className={styles.tarjetaAyuda}>
                El enlace para activar la cuenta vence en 7 días. Las cuentas de cliente se crean desde el registro público.
            </p>
            <label className={styles.campo}>
                Perfil de &quot;Nosotros&quot; que podrá editar (opcional)
                <select className={styles.input} value={datos.member_slug} onChange={(e) => elegirPerfil(e.target.value)}>
                    <option value="">Sin perfil en la web</option>
                    {miembros.map((m) => (
                        <option key={m.slug} value={m.slug}>{m.name}</option>
                    ))}
                </select>
            </label>
            <label className={styles.campo}>
                Nombre
                <input className={styles.input} value={datos.name} onChange={(e) => set("name", e.target.value)} required />
            </label>
            <label className={styles.campo}>
                Correo
                <input className={styles.input} type="email" value={datos.email} onChange={(e) => set("email", e.target.value)} required />
            </label>
            <label className={styles.campo}>
                Rol
                <select className={styles.input} value={datos.role} onChange={(e) => set("role", e.target.value as typeof datos.role)}>
                    {ROLES_EQUIPO.map((r) => (
                        <option key={r.valor} value={r.valor}>{r.etiqueta}: {r.descripcion}</option>
                    ))}
                </select>
            </label>
            {error && <p className={styles.mensajeError} role="alert">{error}</p>}
            {aviso && <p className={styles.mensajeOk}>{aviso}</p>}
            <button type="submit" className={styles.btn} disabled={pendiente}>
                {pendiente ? "Enviando…" : "Enviar invitación"}
            </button>
        </form>
    );
}
