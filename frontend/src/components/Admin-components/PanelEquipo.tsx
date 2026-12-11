"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import styles from "./Contenido.module.css";
import type { TeamMember } from "@/components/BM-components/Nosotros/ProfileTeam/ProfileTeamData";
import { eliminarMiembro, ordenarEquipo } from "@/app/admin/contenido-acciones";

export default function PanelEquipo({ equipo }: { equipo: TeamMember[] }) {
    const [error, setError] = useState("");
    const [pendiente, startTransition] = useTransition();

    const mover = (i: number, dir: -1 | 1) => {
        const slugs = equipo.map((m) => m.slug);
        [slugs[i], slugs[i + dir]] = [slugs[i + dir], slugs[i]];
        startTransition(async () => {
            const r = await ordenarEquipo(slugs);
            setError(r.ok ? "" : r.error);
        });
    };

    const eliminar = (m: TeamMember) => {
        if (!confirm(`¿Eliminar a ${m.name} del equipo? Su perfil público dejará de existir.`)) return;
        startTransition(async () => {
            const r = await eliminarMiembro(m.slug);
            setError(r.ok ? "" : r.error);
        });
    };

    return (
        <section className={styles.seccion}>
            <div className={styles.contenedor}>
                <header className={styles.encabezado}>
                    <div>
                        <Link href="/admin" className={styles.volver}>← Panel</Link>
                        <div><span className={styles.etiqueta}>Contenido del sitio</span></div>
                        <h1 className={styles.titulo}>Equipo</h1>
                        <p className={styles.subtitulo}>
                            Los devs que aparecen en la home y en /equipo. Usa las flechas para cambiar el orden.
                        </p>
                    </div>
                    <Link href="/admin/equipo/nuevo" className={styles.btn}>+ Nuevo integrante</Link>
                </header>

                {error && <p className={styles.mensajeError} role="alert">{error}</p>}

                {equipo.length === 0 ? (
                    <p className={styles.vacio}>No hay integrantes cargados.</p>
                ) : (
                    <ul className={styles.lista}>
                        {equipo.map((m, i) => (
                            <li key={m.slug} className={styles.fila}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={m.img} alt="" className={styles.miniatura} />
                                <div className={styles.filaInfo}>
                                    <p className={styles.filaTitulo}>
                                        {m.name}
                                        {m.badge && <span className={styles.pill}>{m.badge}</span>}
                                    </p>
                                    <p className={styles.filaMeta}>{m.role} · /equipo/{m.slug}</p>
                                </div>
                                <div className={styles.filaAcciones}>
                                    <button type="button" className={styles.btnIcono} disabled={pendiente || i === 0} onClick={() => mover(i, -1)} aria-label={`Subir a ${m.name}`}>↑</button>
                                    <button type="button" className={styles.btnIcono} disabled={pendiente || i === equipo.length - 1} onClick={() => mover(i, 1)} aria-label={`Bajar a ${m.name}`}>↓</button>
                                    <Link href={`/equipo/${m.slug}`} target="_blank" className={styles.btnSec}>Ver ↗</Link>
                                    <Link href={`/admin/equipo/${m.slug}`} className={styles.btnSec}>Editar</Link>
                                    <button type="button" className={styles.btnPeligro} disabled={pendiente} onClick={() => eliminar(m)}>Eliminar</button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}
