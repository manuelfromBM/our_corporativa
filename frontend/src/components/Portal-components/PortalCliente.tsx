import { cerrarSesionCliente } from "@/app/portal/acciones";
import { ETIQUETA_ESTADO, formatearFecha, type DetalleProyecto } from "@/lib/proyectosClientes";
import styles from "./Portal.module.css";

export default function PortalCliente({ nombre, proyectos }: { nombre: string; proyectos: DetalleProyecto[] }) {
    return (
        <section className={styles.seccion}>
            <div className={styles.contenedor}>
                <header className={styles.encabezado}>
                    <div>
                        <span className={styles.etiqueta}>BM Code Lab · Portal de clientes</span>
                        <h1 className={styles.titulo}>Hola, {nombre}</h1>
                        <p className={styles.subtitulo}>Aquí encuentras los enlaces de tu proyecto y las novedades que te deja el equipo.</p>
                    </div>
                    <form action={cerrarSesionCliente}>
                        <button type="submit" className={styles.btnSec}>Cerrar sesión</button>
                    </form>
                </header>

                {proyectos.length === 0 ? (
                    <p className={styles.vacio}>
                        Todavía no tienes proyectos asociados. Cuando el equipo los agregue, aparecerán aquí.
                    </p>
                ) : (
                    proyectos.map((p) => <Proyecto key={p.id} p={p} />)
                )}
            </div>
        </section>
    );
}

function Proyecto({ p }: { p: DetalleProyecto }) {
    return (
        <article className={styles.proyecto}>
            <div className={styles.proyectoCabecera}>
                <div>
                    <h2 className={styles.proyectoTitulo}>{p.name}</h2>
                    {p.description && <p className={styles.texto}>{p.description}</p>}
                </div>
                <span className={styles.pill}>{ETIQUETA_ESTADO[p.status] ?? p.status}</span>
            </div>

            <div className={styles.avance} aria-label={`Avance ${p.progress}%`}>
                <div className={styles.avanceBarra} style={{ width: `${p.progress}%` }} />
            </div>
            <p className={styles.meta}>
                Avance {p.progress}%
                {p.due_on && <> · Entrega estimada {formatearFecha(p.due_on)}</>}
            </p>

            <div className={styles.columnas}>
                <div>
                    <h3 className={styles.subtituloSeccion}>Enlaces del proyecto</h3>
                    {p.links.length === 0 ? (
                        <p className={styles.vacioChico}>Aún no hay enlaces.</p>
                    ) : (
                        <ul className={styles.enlaces}>
                            {p.links.map((l) => (
                                <li key={l.id}>
                                    <a href={l.url} target="_blank" rel="noopener noreferrer" className={styles.enlace}>
                                        <span className={styles.enlaceTitulo}>{l.title}</span>
                                        <span className={styles.enlaceUrl}>{l.url}</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div>
                    <h3 className={styles.subtituloSeccion}>Comentarios del equipo</h3>
                    {p.updates.length === 0 ? (
                        <p className={styles.vacioChico}>Aún no hay comentarios.</p>
                    ) : (
                        <ul className={styles.comentarios}>
                            {p.updates.map((c) => (
                                <li key={c.id} className={styles.comentario}>
                                    <p className={styles.comentarioTitulo}>{c.title}</p>
                                    {c.body && <p className={styles.comentarioTexto}>{c.body}</p>}
                                    <p className={styles.meta}>
                                        {c.author_name || "Equipo BM"} · {formatearFecha(c.created_at)}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </article>
    );
}
