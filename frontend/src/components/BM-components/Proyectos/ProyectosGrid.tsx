"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./Proyectos.module.css";
import type { Proyecto } from "./Proyectos.data";

const esExterna = (url: string) => /^https?:\/\//i.test(url);

function dominio(url: string) {
    if (!esExterna(url)) return "bmcodelab.cl" + url;
    try {
        return new URL(url).hostname.replace(/^www\./, "");
    } catch {
        return url;
    }
}

/** Captura automática del sitio (servicio público de WordPress, sin API key). */
function captura(url: string) {
    return `https://s0.wp.com/mshots/v1/${encodeURIComponent(url)}?w=1280&h=800`;
}

function Miniatura({ proyecto }: { proyecto: Proyecto }) {
    const src = proyecto.imagen || (esExterna(proyecto.url) ? captura(proyecto.url) : undefined);
    const [error, setError] = useState(false);

    if (!src || error) {
        return (
            <div className={styles.miniFallback}>
                <span>{proyecto.titulo}</span>
            </div>
        );
    }
    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            className={styles.imagen}
            src={src}
            alt={`Vista del sitio ${proyecto.titulo}`}
            loading="lazy"
            onError={() => setError(true)}
        />
    );
}

function ProyectoCard({ proyecto, onPreview }: { proyecto: Proyecto; onPreview: () => void }) {
    const externa = esExterna(proyecto.url);
    return (
        <article
            className={styles.card}
            style={{ "--card-color": proyecto.accentColor ?? "var(--c-green)" } as React.CSSProperties}
        >
            <button type="button" className={styles.imagenWrap} onClick={onPreview} aria-label={`Vista previa de ${proyecto.titulo}`}>
                <div className={styles.browserBar}>
                    <span /><span /><span />
                    <em>{dominio(proyecto.url)}</em>
                </div>
                <div className={styles.imagenInner}>
                    <Miniatura proyecto={proyecto} />
                    <span className={styles.overlay}>Vista previa en vivo</span>
                </div>
            </button>

            <div className={styles.body}>
                {proyecto.cliente && <span className={styles.cliente}>{proyecto.cliente}</span>}
                <h3 className={styles.cardTitle}>{proyecto.titulo}</h3>
                <p className={styles.desc}>{proyecto.desc}</p>
                {proyecto.tags && proyecto.tags.length > 0 && (
                    <ul className={styles.tags}>
                        {proyecto.tags.map((t) => (
                            <li key={t} className={styles.tag}>{t}</li>
                        ))}
                    </ul>
                )}
                <div className={styles.acciones}>
                    <button type="button" className={styles.btnSec} onClick={onPreview}>
                        Vista previa
                    </button>
                    <a
                        href={proyecto.url}
                        className={styles.btnPri}
                        {...(externa ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                        Visitar sitio ↗
                    </a>
                </div>
            </div>
        </article>
    );
}

function ModalPreview({ proyecto, onClose }: { proyecto: Proyecto; onClose: () => void }) {
    const [cargado, setCargado] = useState(false);
    const [lento, setLento] = useState(false);
    const [movil, setMovil] = useState(false);
    const externa = esExterna(proyecto.url);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const t = setTimeout(() => setLento(true), 6000);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prev;
            clearTimeout(t);
        };
    }, [onClose]);

    return (
        <div className={styles.modalFondo} onClick={onClose} role="dialog" aria-modal="true" aria-label={`Vista previa de ${proyecto.titulo}`}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <header className={styles.modalBar}>
                    <div className={styles.modalInfo}>
                        <strong>{proyecto.titulo}</strong>
                        <span>{dominio(proyecto.url)}</span>
                    </div>
                    <div className={styles.modalAcciones}>
                        <button type="button" className={styles.toggle} onClick={() => setMovil((m) => !m)}>
                            {movil ? "Escritorio" : "Móvil"}
                        </button>
                        <a
                            href={proyecto.url}
                            className={styles.btnPri}
                            {...(externa ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        >
                            Abrir ↗
                        </a>
                        <button type="button" className={styles.cerrar} onClick={onClose} aria-label="Cerrar">
                            ✕
                        </button>
                    </div>
                </header>

                <div className={styles.modalCuerpo}>
                    {!cargado && <div className={styles.cargando}><span className={styles.spinner} />Cargando sitio…</div>}
                    {lento && !cargado && (
                        <p className={styles.aviso}>
                            ¿No carga? Algunos sitios no permiten mostrarse dentro de otra página.{" "}
                            <a href={proyecto.url} target="_blank" rel="noopener noreferrer">Ábrelo en una pestaña nueva ↗</a>
                        </p>
                    )}
                    <iframe
                        key={proyecto.url}
                        src={proyecto.url}
                        title={`Sitio ${proyecto.titulo}`}
                        className={`${styles.iframe} ${movil ? styles.iframeMovil : ""}`}
                        onLoad={() => setCargado(true)}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                    />
                </div>
            </div>
        </div>
    );
}

export default function ProyectosGrid({ proyectos }: { proyectos: Proyecto[] }) {
    const [activo, setActivo] = useState<Proyecto | null>(null);
    const [slide, setSlide] = useState(0);
    const gridRef = useRef<HTMLDivElement>(null);

    /* En móvil la grilla es un carrusel con scroll-snap: calculamos qué tarjeta está centrada. */
    const onScroll = () => {
        const el = gridRef.current;
        if (!el || !el.firstElementChild) return;
        const ancho = (el.firstElementChild as HTMLElement).offsetWidth + 16;
        setSlide(Math.min(proyectos.length - 1, Math.round(el.scrollLeft / ancho)));
    };

    const irA = (i: number) => {
        const el = gridRef.current;
        const card = el?.children[i] as HTMLElement | undefined;
        if (!el || !card) return;
        el.scrollTo({ left: card.offsetLeft - el.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: "smooth" });
    };

    return (
        <>
            <div className={styles.grid} ref={gridRef} onScroll={onScroll}>
                {proyectos.map((p) => (
                    <ProyectoCard key={p.slug} proyecto={p} onPreview={() => setActivo(p)} />
                ))}
            </div>
            {proyectos.length > 1 && (
                <div className={styles.carruselNav}>
                    <button type="button" className={styles.flecha} onClick={() => irA(slide - 1)} disabled={slide === 0} aria-label="Proyecto anterior">‹</button>
                    <div className={styles.dots}>
                        {proyectos.map((p, i) => (
                            <button
                                key={p.slug}
                                type="button"
                                className={`${styles.dot} ${i === slide ? styles.dotActivo : ""}`}
                                onClick={() => irA(i)}
                                aria-label={`Ir a ${p.titulo}`}
                            />
                        ))}
                    </div>
                    <button type="button" className={styles.flecha} onClick={() => irA(slide + 1)} disabled={slide === proyectos.length - 1} aria-label="Proyecto siguiente">›</button>
                </div>
            )}
            {activo && <ModalPreview proyecto={activo} onClose={() => setActivo(null)} />}
        </>
    );
}
