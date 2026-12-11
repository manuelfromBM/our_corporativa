"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import styles from "./Contenido.module.css";
import type { Proyecto } from "@/components/BM-components/Proyectos/Proyectos.data";
import { eliminarProyecto, guardarProyecto } from "@/app/admin/contenido-acciones";
import SubirImagen from "./SubirImagen";

type Borrador = Omit<Proyecto, "id" | "tags"> & { id: number | null; tags: string };

const VACIO: Borrador = {
    id: null, slug: "", titulo: "", url: "", desc: "", cliente: "", imagen: "",
    accentColor: "#16c47f", tags: "", visible: true, posicion: 0,
};

// "Mi Proyecto Ñandú" -> "mi-proyecto-nandu"
export function aSlug(texto: string) {
    return texto
        .normalize("NFD").replace(/[̀-ͯ]/g, "")
        .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function miniatura(p: Proyecto) {
    if (p.imagen) return p.imagen;
    if (/^https?:\/\//.test(p.url)) return `https://s0.wp.com/mshots/v1/${encodeURIComponent(p.url)}?w=200&h=200`;
    return undefined;
}

export default function PanelPortafolio({ proyectos }: { proyectos: Proyecto[] }) {
    const [editando, setEditando] = useState<Borrador | null>(null);
    const [error, setError] = useState("");
    const [pendiente, startTransition] = useTransition();

    const nuevo = () => {
        const siguiente = proyectos.reduce((max, p) => Math.max(max, p.posicion + 1), 0);
        setEditando({ ...VACIO, posicion: siguiente });
    };

    const editar = (p: Proyecto) =>
        setEditando({
            ...p, cliente: p.cliente ?? "", imagen: p.imagen ?? "",
            accentColor: p.accentColor || "#16c47f", tags: (p.tags ?? []).join(", "),
        });

    const eliminar = (p: Proyecto) => {
        if (!confirm(`¿Eliminar "${p.titulo}"? Esta acción no se puede deshacer.`)) return;
        startTransition(async () => {
            const r = await eliminarProyecto(p.id);
            setError(r.ok ? "" : r.error);
        });
    };

    const alternarVisible = (p: Proyecto) =>
        startTransition(async () => {
            const { id, ...datos } = p;
            const r = await guardarProyecto(id, { ...datos, visible: !p.visible });
            setError(r.ok ? "" : r.error);
        });

    return (
        <section className={styles.seccion}>
            <div className={styles.contenedor}>
                <header className={styles.encabezado}>
                    <div>
                        <Link href="/admin" className={styles.volver}>← Panel</Link>
                        <div><span className={styles.etiqueta}>Contenido del sitio</span></div>
                        <h1 className={styles.titulo}>Proyectos</h1>
                        <p className={styles.subtitulo}>
                            Lo que aparece en la sección “Nuestro trabajo” de la home. Los cambios se ven al instante.
                        </p>
                    </div>
                    <button type="button" className={styles.btn} onClick={nuevo}>+ Nuevo proyecto</button>
                </header>

                {error && <p className={styles.mensajeError} role="alert">{error}</p>}

                {proyectos.length === 0 ? (
                    <p className={styles.vacio}>Todavía no hay proyectos. Crea el primero.</p>
                ) : (
                    <ul className={styles.lista}>
                        {proyectos.map((p) => {
                            const img = miniatura(p);
                            return (
                                <li
                                    key={p.id}
                                    className={`${styles.fila} ${p.visible ? "" : styles.filaOculta}`}
                                    style={{ "--acento": p.accentColor || undefined } as React.CSSProperties}
                                >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    {img ? <img src={img} alt="" className={styles.miniatura} /> : <span className={styles.miniatura} />}
                                    <div className={styles.filaInfo}>
                                        <p className={styles.filaTitulo}>
                                            {p.titulo}
                                            {!p.visible && <span className={styles.pill}>Oculto</span>}
                                            <span className={styles.pill}>#{p.posicion}</span>
                                        </p>
                                        <p className={styles.filaMeta}>{p.cliente ? `${p.cliente} · ` : ""}{p.url}</p>
                                    </div>
                                    <div className={styles.filaAcciones}>
                                        <button type="button" className={styles.btnSec} disabled={pendiente} onClick={() => alternarVisible(p)}>
                                            {p.visible ? "Ocultar" : "Mostrar"}
                                        </button>
                                        <button type="button" className={styles.btnSec} onClick={() => editar(p)}>Editar</button>
                                        <button type="button" className={styles.btnPeligro} disabled={pendiente} onClick={() => eliminar(p)}>Eliminar</button>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            {editando && <FormularioProyecto inicial={editando} onCerrar={() => setEditando(null)} />}
        </section>
    );
}

function FormularioProyecto({ inicial, onCerrar }: { inicial: Borrador; onCerrar: () => void }) {
    const [p, setP] = useState(inicial);
    const [slugManual, setSlugManual] = useState(inicial.id !== null);
    const [error, setError] = useState("");
    const [pendiente, startTransition] = useTransition();

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [onCerrar]);

    const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => setP((prev) => ({ ...prev, [k]: v }));

    const guardar = (e: React.FormEvent) => {
        e.preventDefault();
        startTransition(async () => {
            const { id, tags, ...resto } = p;
            const r = await guardarProyecto(id, {
                ...resto,
                tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
            });
            if (r.ok) onCerrar();
            else setError(r.error);
        });
    };

    return (
        <div className={styles.modalFondo} onClick={onCerrar}>
            <form className={styles.modal} onClick={(e) => e.stopPropagation()} onSubmit={guardar} role="dialog" aria-modal="true">
                <div className={styles.modalCabecera}>
                    <h2 className={styles.tarjetaTitulo} style={{ margin: 0 }}>
                        {inicial.id === null ? "Nuevo proyecto" : `Editar ${inicial.titulo}`}
                    </h2>
                    <button type="button" className={styles.btnIcono} onClick={onCerrar} aria-label="Cerrar">✕</button>
                </div>

                <div className={styles.rejilla}>
                    <label className={styles.campo}>
                        Título *
                        <input
                            className={styles.input} required value={p.titulo}
                            onChange={(e) => {
                                const titulo = e.target.value;
                                setP((prev) => ({ ...prev, titulo, slug: slugManual ? prev.slug : aSlug(titulo) }));
                            }}
                        />
                    </label>
                    <label className={styles.campo}>
                        Slug *
                        <input
                            className={styles.input} required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={p.slug}
                            onChange={(e) => { setSlugManual(true); set("slug", e.target.value); }}
                        />
                        <span className={styles.ayuda}>Identificador único: minúsculas y guiones.</span>
                    </label>
                    <label className={`${styles.campo} ${styles.ancho}`}>
                        URL del sitio *
                        <input className={styles.input} required placeholder="https://cliente.cl o /krona" value={p.url} onChange={(e) => set("url", e.target.value)} />
                    </label>
                    <label className={`${styles.campo} ${styles.ancho}`}>
                        Descripción *
                        <textarea className={styles.input} required rows={2} value={p.desc} onChange={(e) => set("desc", e.target.value)} />
                    </label>
                    <label className={styles.campo}>
                        Cliente
                        <input className={styles.input} placeholder="Tienda de ropa urbana" value={p.cliente} onChange={(e) => set("cliente", e.target.value)} />
                    </label>
                    <label className={styles.campo}>
                        Etiquetas
                        <input className={styles.input} placeholder="Next.js, Go, E-commerce" value={p.tags} onChange={(e) => set("tags", e.target.value)} />
                        <span className={styles.ayuda}>Separadas por comas.</span>
                    </label>
                    <div className={`${styles.campo} ${styles.ancho}`}>
                        Imagen de la tarjeta
                        <SubirImagen
                            valor={p.imagen ?? ""}
                            onChange={(url) => set("imagen", url)}
                            vacio="Sin imagen: se mostrará una captura automática del sitio"
                        />
                    </div>
                    <label className={styles.campo}>
                        Color de acento
                        <span className={styles.colorFila}>
                            <input type="color" className={styles.colorMuestra} value={p.accentColor || "#16c47f"} onChange={(e) => set("accentColor", e.target.value)} />
                            <input className={styles.input} value={p.accentColor} onChange={(e) => set("accentColor", e.target.value)} />
                        </span>
                    </label>
                    <label className={styles.campo}>
                        Posición
                        <input type="number" className={styles.input} value={p.posicion} onChange={(e) => set("posicion", Number(e.target.value) || 0)} />
                        <span className={styles.ayuda}>Menor número = aparece antes.</span>
                    </label>
                    <label className={`${styles.check} ${styles.ancho}`}>
                        <input type="checkbox" checked={p.visible} onChange={(e) => set("visible", e.target.checked)} />
                        Visible en la home
                    </label>
                </div>

                <div className={styles.barra}>
                    {error && <p className={styles.mensajeError} role="alert">{error}</p>}
                    <button type="button" className={styles.btnSec} onClick={onCerrar}>Cancelar</button>
                    <button type="submit" className={styles.btn} disabled={pendiente}>
                        {pendiente ? "Guardando…" : "Guardar"}
                    </button>
                </div>
            </form>
        </div>
    );
}
