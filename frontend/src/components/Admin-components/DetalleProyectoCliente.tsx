"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
    agregarComentario,
    agregarEnlace,
    eliminarComentario,
    eliminarEnlace,
} from "@/app/admin/clientes/acciones";
import { ETIQUETA_ESTADO, formatearFecha, type DetalleProyecto } from "@/lib/proyectosClientes";
import styles from "./Contenido.module.css";

export default function DetalleProyectoCliente({
    proyecto: p,
    puedeEscribir,
}: {
    proyecto: DetalleProyecto;
    puedeEscribir: boolean; // Los socios solo leen.
}) {
    const [error, setError] = useState("");
    const [pendiente, startTransition] = useTransition();

    const borrar = (accion: () => Promise<{ ok: boolean; error?: string }>, que: string) => {
        if (!confirm(`¿Eliminar ${que}? El cliente dejará de verlo.`)) return;
        startTransition(async () => {
            const r = await accion();
            setError(r.ok ? "" : r.error ?? "No se pudo eliminar.");
        });
    };

    return (
        <section className={styles.seccion}>
            <div className={styles.contenedor}>
                <header className={styles.encabezado}>
                    <div>
                        <Link href="/admin/clientes" className={styles.volver}>← Proyectos de clientes</Link>
                        <div><span className={styles.etiqueta}>{p.client_name}</span></div>
                        <h1 className={styles.titulo}>{p.name}</h1>
                        <p className={styles.subtitulo}>
                            {ETIQUETA_ESTADO[p.status] ?? p.status} · Avance {p.progress}%
                        </p>
                    </div>
                </header>

                {error && <p className={styles.mensajeError} role="alert">{error}</p>}

                <div className={styles.rejilla}>
                    <div className={styles.tarjeta}>
                        <h2 className={styles.tarjetaTitulo}>URLs del proyecto</h2>
                        <p className={styles.tarjetaAyuda}>El cliente ve todas las URLs de esta lista.</p>
                        {p.links.length === 0 ? (
                            <p className={styles.vacio}>Sin URLs todavía.</p>
                        ) : (
                            <ul className={styles.lista}>
                                {p.links.map((l) => (
                                    <li key={l.id} className={styles.fila}>
                                        <div className={styles.filaInfo}>
                                            <p className={styles.filaTitulo}>{l.title}</p>
                                            <a href={l.url} target="_blank" rel="noopener noreferrer" className={styles.filaMeta}>{l.url}</a>
                                        </div>
                                        {puedeEscribir && (
                                            <div className={styles.filaAcciones}>
                                                <button
                                                    type="button"
                                                    className={styles.btnPeligro}
                                                    disabled={pendiente}
                                                    onClick={() => borrar(() => eliminarEnlace(p.id, l.id), `"${l.title}"`)}
                                                >
                                                    Eliminar
                                                </button>
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                        {puedeEscribir && <NuevoEnlace proyectoId={p.id} />}
                    </div>

                    <div className={styles.tarjeta}>
                        <h2 className={styles.tarjetaTitulo}>Comentarios y observaciones</h2>
                        <p className={styles.tarjetaAyuda}>Los marcados como internos no los ve el cliente.</p>
                        {puedeEscribir && <NuevoComentario proyectoId={p.id} />}
                        {p.updates.length === 0 ? (
                            <p className={styles.vacio}>Sin comentarios todavía.</p>
                        ) : (
                            <ul className={styles.lista}>
                                {p.updates.map((c) => (
                                    <li key={c.id} className={`${styles.fila} ${c.visible_to_client ? "" : styles.filaOculta}`}>
                                        <div className={styles.filaInfo}>
                                            <p className={styles.filaTitulo}>
                                                {c.title}
                                                {!c.visible_to_client && <span className={styles.pill}>Interno</span>}
                                            </p>
                                            {c.body && <p className={styles.filaMeta} style={{ whiteSpace: "pre-wrap" }}>{c.body}</p>}
                                            <p className={styles.filaMeta}>
                                                {c.author_name || "Equipo"} · {formatearFecha(c.created_at)}
                                            </p>
                                        </div>
                                        {puedeEscribir && (
                                            <div className={styles.filaAcciones}>
                                                <button
                                                    type="button"
                                                    className={styles.btnPeligro}
                                                    disabled={pendiente}
                                                    onClick={() => borrar(() => eliminarComentario(p.id, c.id), "este comentario")}
                                                >
                                                    Eliminar
                                                </button>
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}

function NuevoEnlace({ proyectoId }: { proyectoId: number }) {
    const [titulo, setTitulo] = useState("");
    const [url, setUrl] = useState("");
    const [error, setError] = useState("");
    const [pendiente, startTransition] = useTransition();

    const guardar = (e: React.FormEvent) => {
        e.preventDefault();
        startTransition(async () => {
            const r = await agregarEnlace(proyectoId, { title: titulo, url });
            setError(r.ok ? "" : r.error);
            if (r.ok) {
                setTitulo("");
                setUrl("");
            }
        });
    };

    return (
        <form onSubmit={guardar} className={styles.formulario} style={{ marginTop: "1rem" }}>
            <label className={styles.campo}>
                Título
                <input className={styles.input} value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Sitio en pruebas" required />
            </label>
            <label className={styles.campo}>
                URL
                <input className={styles.input} type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" required />
            </label>
            {error && <p className={styles.mensajeError} role="alert">{error}</p>}
            <button type="submit" className={styles.btn} disabled={pendiente}>
                {pendiente ? "Agregando…" : "+ Agregar URL"}
            </button>
        </form>
    );
}

function NuevoComentario({ proyectoId }: { proyectoId: number }) {
    const [titulo, setTitulo] = useState("");
    const [texto, setTexto] = useState("");
    const [visible, setVisible] = useState(true);
    const [error, setError] = useState("");
    const [pendiente, startTransition] = useTransition();

    const guardar = (e: React.FormEvent) => {
        e.preventDefault();
        startTransition(async () => {
            const r = await agregarComentario(proyectoId, { title: titulo, body: texto, visible_to_client: visible });
            setError(r.ok ? "" : r.error);
            if (r.ok) {
                setTitulo("");
                setTexto("");
                setVisible(true);
            }
        });
    };

    return (
        <form onSubmit={guardar} className={styles.formulario} style={{ marginBottom: "1rem" }}>
            <label className={styles.campo}>
                Título
                <input className={styles.input} value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Avance de la semana" required />
            </label>
            <label className={styles.campo}>
                Comentario
                <textarea className={styles.input} rows={4} value={texto} onChange={(e) => setTexto(e.target.value)} />
            </label>
            <label className={styles.check}>
                <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
                Visible para el cliente
            </label>
            {error && <p className={styles.mensajeError} role="alert">{error}</p>}
            <button type="submit" className={styles.btn} disabled={pendiente}>
                {pendiente ? "Publicando…" : "Publicar comentario"}
            </button>
        </form>
    );
}
