"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { crearCliente, crearProyectoCliente } from "@/app/admin/clientes/acciones";
import { ETIQUETA_ESTADO, type Cliente, type ProyectoCliente } from "@/lib/proyectosClientes";
import styles from "./Contenido.module.css";

export default function PanelProyectosClientes({
    proyectos,
    clientes,
    puedeGestionar,
    puedeEscribir,
}: {
    proyectos: ProyectoCliente[];
    clientes: Cliente[];
    puedeGestionar: boolean; // Crear clientes y proyectos.
    puedeEscribir: boolean; // Dejar URLs y comentarios.
}) {
    return (
        <section className={styles.seccion}>
            <div className={styles.contenedor}>
                <header className={styles.encabezado}>
                    <div>
                        <Link href="/admin" className={styles.volver}>← Panel</Link>
                        <div><span className={styles.etiqueta}>Portal de clientes</span></div>
                        <h1 className={styles.titulo}>Proyectos de clientes</h1>
                        <p className={styles.subtitulo}>
                            {puedeEscribir
                                ? "Entra a un proyecto para dejarle URLs y comentarios al cliente. Lo ven en /portal."
                                : "Entra a un proyecto para ver sus URLs y comentarios."}
                        </p>
                    </div>
                </header>

                {proyectos.length === 0 ? (
                    <p className={styles.vacio}>Todavía no hay proyectos de clientes.</p>
                ) : (
                    <ul className={styles.lista}>
                        {proyectos.map((p) => (
                            <li key={p.id} className={styles.fila}>
                                <div className={styles.filaInfo}>
                                    <p className={styles.filaTitulo}>
                                        {p.name}
                                        <span className={styles.pill}>{ETIQUETA_ESTADO[p.status] ?? p.status}</span>
                                    </p>
                                    <p className={styles.filaMeta}>{p.client_name} · Avance {p.progress}%</p>
                                </div>
                                <div className={styles.filaAcciones}>
                                    <Link href={`/admin/clientes/${p.id}`} className={styles.btnSec}>
                                        {puedeEscribir ? "URLs y comentarios" : "Ver"}
                                    </Link>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                {puedeGestionar && (
                    <div className={styles.rejilla} style={{ marginTop: "2rem" }}>
                        <NuevoProyecto clientes={clientes} />
                        <NuevoCliente />
                    </div>
                )}
            </div>
        </section>
    );
}

function NuevoProyecto({ clientes }: { clientes: Cliente[] }) {
    const [clienteId, setClienteId] = useState("");
    const [nombre, setNombre] = useState("");
    const [descripcion, setDescripcion] = useState("");
    const [error, setError] = useState("");
    const [pendiente, startTransition] = useTransition();

    const guardar = (e: React.FormEvent) => {
        e.preventDefault();
        startTransition(async () => {
            const r = await crearProyectoCliente({ client_id: Number(clienteId), name: nombre, description: descripcion });
            setError(r.ok ? "" : r.error);
            if (r.ok) {
                setNombre("");
                setDescripcion("");
            }
        });
    };

    return (
        <form className={styles.tarjeta} onSubmit={guardar}>
            <h2 className={styles.tarjetaTitulo}>Nuevo proyecto</h2>
            <label className={styles.campo}>
                Cliente
                <select className={styles.input} value={clienteId} onChange={(e) => setClienteId(e.target.value)} required>
                    <option value="">Elige un cliente</option>
                    {clientes.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}{c.email ? ` (${c.email})` : ""}</option>
                    ))}
                </select>
            </label>
            <label className={styles.campo}>
                Nombre
                <input className={styles.input} value={nombre} onChange={(e) => setNombre(e.target.value)} required />
            </label>
            <label className={styles.campo}>
                Descripción (la ve el cliente)
                <textarea className={styles.input} rows={3} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
            </label>
            {error && <p className={styles.mensajeError} role="alert">{error}</p>}
            <button type="submit" className={styles.btn} disabled={pendiente}>
                {pendiente ? "Creando…" : "Crear proyecto"}
            </button>
        </form>
    );
}

function NuevoCliente() {
    const [datos, setDatos] = useState({ name: "", contact_name: "", email: "" });
    const [error, setError] = useState("");
    const [ok, setOk] = useState(false);
    const [pendiente, startTransition] = useTransition();
    const set = (k: keyof typeof datos, v: string) => setDatos((d) => ({ ...d, [k]: v }));

    const guardar = (e: React.FormEvent) => {
        e.preventDefault();
        startTransition(async () => {
            const r = await crearCliente(datos);
            setError(r.ok ? "" : r.error);
            setOk(r.ok);
            if (r.ok) setDatos({ name: "", contact_name: "", email: "" });
        });
    };

    return (
        <form className={styles.tarjeta} onSubmit={guardar}>
            <h2 className={styles.tarjetaTitulo}>Nuevo cliente</h2>
            <p className={styles.tarjetaAyuda}>
                Solo registra la empresa o persona. La cuenta de acceso al portal se crea aparte.
            </p>
            <label className={styles.campo}>
                Nombre o empresa
                <input className={styles.input} value={datos.name} onChange={(e) => set("name", e.target.value)} required />
            </label>
            <label className={styles.campo}>
                Contacto
                <input className={styles.input} value={datos.contact_name} onChange={(e) => set("contact_name", e.target.value)} />
            </label>
            <label className={styles.campo}>
                Correo
                <input className={styles.input} type="email" value={datos.email} onChange={(e) => set("email", e.target.value)} />
            </label>
            {error && <p className={styles.mensajeError} role="alert">{error}</p>}
            {ok && <p className={styles.mensajeOk}>Cliente creado.</p>}
            <button type="submit" className={styles.btn} disabled={pendiente}>
                {pendiente ? "Guardando…" : "Crear cliente"}
            </button>
        </form>
    );
}
