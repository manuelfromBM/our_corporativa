"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./Contenido.module.css";
import type { TeamMember } from "@/components/BM-components/Nosotros/ProfileTeam/ProfileTeamData";
import { ICON_MAP } from "@/components/BM-components/Nosotros/ProfileTeam/ProfileTeam";
import { guardarMiembro } from "@/app/admin/contenido-acciones";
import { aSlug } from "./PanelPortafolio";
import SubirImagen from "./SubirImagen";

type Tech = TeamMember["tech"];
type Experiencia = NonNullable<Tech["experience"]>[number];
type Estudio = NonNullable<Tech["education"]>[number];
type Stat = Tech["stats"][number];
type Tarjeta = TeamMember["biz"]["cards"][number];

// En el formulario las listas de texto se editan como texto separado por comas.
type Libreria = { category: string; items: string };

interface Borrador {
    slug: string; name: string; role: string; badge: string; img: string; alt: string; initials: string;
    techBio: string; skills: string; tools: string;
    experience: Experiencia[]; education: Estudio[]; stats: Stat[]; libraries: Libreria[];
    bizBio: string; cards: Tarjeta[];
}

const lista = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);

function aBorrador(m?: TeamMember): Borrador {
    return {
        slug: m?.slug ?? "", name: m?.name ?? "", role: m?.role ?? "", badge: m?.badge ?? "",
        img: m?.img ?? "", alt: m?.alt ?? "", initials: m?.initials ?? "",
        techBio: m?.tech.bio ?? "",
        skills: (m?.tech.skills ?? []).join(", "),
        tools: (m?.tech.tools ?? []).join(", "),
        experience: m?.tech.experience ?? [],
        education: m?.tech.education ?? [],
        stats: m?.tech.stats ?? [{ value: "", label: "años experiencia" }],
        libraries: (m?.tech.libraries ?? []).map((l) => ({ category: l.category, items: l.items.join(", ") })),
        bizBio: m?.biz.bio ?? "",
        cards: m?.biz.cards ?? [],
    };
}

function aMiembro(b: Borrador): TeamMember {
    return {
        slug: b.slug, name: b.name, role: b.role, badge: b.badge, img: b.img, alt: b.alt, initials: b.initials,
        tech: {
            bio: b.techBio, skills: lista(b.skills), tools: lista(b.tools),
            experience: b.experience, education: b.education, stats: b.stats,
            libraries: b.libraries.map((l) => ({ category: l.category, items: lista(l.items) })),
        },
        biz: { bio: b.bizBio, cards: b.cards },
    };
}

// soloPropio: socio o developer con su propio perfil. Lo crea una vez (queda enlazado a su cuenta)
// y después lo edita, sin cambiar el slug ni ver la lista del equipo.
export default function EditorMiembro({
    miembro,
    soloPropio = false,
    nombreInicial = "",
}: {
    miembro?: TeamMember;
    soloPropio?: boolean;
    nombreInicial?: string;
}) {
    const volver = soloPropio ? "/admin" : "/admin/equipo";
    const router = useRouter();
    const [b, setB] = useState(() => {
        const inicial = aBorrador(miembro);
        if (miembro || !nombreInicial) return inicial;
        return { ...inicial, name: nombreInicial, slug: aSlug(nombreInicial.split(" ")[0] ?? "") };
    });
    const [slugManual, setSlugManual] = useState(Boolean(miembro));
    const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
    const [pendiente, startTransition] = useTransition();

    const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => setB((prev) => ({ ...prev, [k]: v }));

    const guardar = (e: React.FormEvent) => {
        e.preventDefault();
        if (!b.img) {
            setMensaje({ ok: false, texto: "Falta subir la foto." });
            return;
        }
        startTransition(async () => {
            const r = await guardarMiembro(miembro?.slug ?? null, aMiembro(b));
            if (!r.ok) {
                setMensaje({ ok: false, texto: r.error });
                return;
            }
            setMensaje({ ok: true, texto: "Cambios guardados." });
            // Si es nuevo o cambió el slug, la URL del editor cambia.
            if (!miembro || miembro.slug !== b.slug) router.replace(`/admin/equipo/${b.slug}`);
            else router.refresh();
        });
    };

    return (
        <section className={styles.seccion}>
            <form className={`${styles.contenedor} ${styles.formulario}`} onSubmit={guardar}>
                <header className={styles.encabezado} style={{ marginBottom: 0 }}>
                    <div>
                        <Link href={volver} className={styles.volver}>{soloPropio ? "← Panel" : "← Equipo"}</Link>
                        <div><span className={styles.etiqueta}>Perfil del equipo</span></div>
                        <h1 className={styles.titulo}>{miembro ? miembro.name : soloPropio ? "Crea tu perfil" : "Nuevo integrante"}</h1>
                    </div>
                    {miembro && <Link href={`/equipo/${miembro.slug}`} target="_blank" className={styles.btnSec}>Ver perfil público ↗</Link>}
                </header>

                {/* ── Datos básicos ── */}
                <div className={styles.tarjeta}>
                    <h2 className={styles.tarjetaTitulo}>Datos básicos</h2>
                    <div className={styles.rejilla}>
                        <label className={styles.campo}>
                            Nombre *
                            <input
                                className={styles.input} required value={b.name}
                                onChange={(e) => {
                                    const name = e.target.value;
                                    setB((prev) => ({ ...prev, name, slug: slugManual ? prev.slug : aSlug(name.split(" ")[0] ?? "") }));
                                }}
                            />
                        </label>
                        <label className={styles.campo}>
                            Slug *
                            <input
                                className={styles.input} required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={b.slug}
                                readOnly={soloPropio && Boolean(miembro)}
                                onChange={(e) => { setSlugManual(true); set("slug", e.target.value); }}
                            />
                            <span className={styles.ayuda}>
                                Su perfil queda en /equipo/{b.slug || "slug"}
                                {soloPropio && (miembro ? ". Solo un admin puede cambiarlo." : ". Después solo un admin puede cambiarlo.")}
                            </span>
                        </label>
                        <label className={styles.campo}>
                            Insignia
                            <input className={styles.input} placeholder="Fundador, Cofundador…" value={b.badge} onChange={(e) => set("badge", e.target.value)} />
                        </label>
                        <label className={styles.campo}>
                            Cargo *
                            <input className={styles.input} required placeholder="Full Stack Developer" value={b.role} onChange={(e) => set("role", e.target.value)} />
                        </label>
                        <div className={`${styles.campo} ${styles.ancho}`}>
                            Foto *
                            <SubirImagen valor={b.img} onChange={(url) => set("img", url)} vacio="Sube su foto" forma="circulo" />
                        </div>
                        <label className={styles.campo}>
                            Texto alternativo
                            <input className={styles.input} placeholder={`Foto de ${b.name || "…"}`} value={b.alt} onChange={(e) => set("alt", e.target.value)} />
                        </label>
                        <label className={styles.campo}>
                            Iniciales
                            <input className={styles.input} maxLength={3} placeholder="Automáticas" value={b.initials} onChange={(e) => set("initials", e.target.value)} />
                        </label>
                    </div>
                </div>

                {/* ── Perfil técnico ── */}
                <div className={styles.tarjeta}>
                    <h2 className={styles.tarjetaTitulo}>Perfil técnico</h2>
                    <div className={styles.rejilla}>
                        <label className={`${styles.campo} ${styles.ancho}`}>
                            Bio técnica
                            <textarea className={styles.input} rows={4} value={b.techBio} onChange={(e) => set("techBio", e.target.value)} />
                        </label>
                        <label className={`${styles.campo} ${styles.ancho}`}>
                            Habilidades
                            <textarea className={styles.input} rows={2} value={b.skills} onChange={(e) => set("skills", e.target.value)} />
                            <span className={styles.ayuda}>Separadas por comas.</span>
                        </label>
                        <label className={`${styles.campo} ${styles.ancho}`}>
                            Herramientas
                            <textarea className={styles.input} rows={2} value={b.tools} onChange={(e) => set("tools", e.target.value)} />
                            <span className={styles.ayuda}>Separadas por comas.</span>
                        </label>
                    </div>
                </div>

                <Repetible
                    titulo="Estadísticas" ayuda="Los números destacados del perfil (ej: 3+ · años experiencia)."
                    items={b.stats} onChange={(v) => set("stats", v)} nuevo={{ value: "", label: "" }} etiqueta="Dato"
                    render={(s, cambiar) => (
                        <div className={styles.rejilla}>
                            <Campo label="Valor" value={s.value} onChange={(v) => cambiar({ ...s, value: v })} />
                            <Campo label="Etiqueta" value={s.label} onChange={(v) => cambiar({ ...s, label: v })} />
                        </div>
                    )}
                />

                <Repetible
                    titulo="Experiencia" items={b.experience} onChange={(v) => set("experience", v)}
                    nuevo={{ company: "", role: "", period: "", description: "" }} etiqueta="Trabajo"
                    render={(x, cambiar) => (
                        <div className={styles.rejilla}>
                            <Campo label="Empresa" value={x.company} onChange={(v) => cambiar({ ...x, company: v })} />
                            <Campo label="Cargo" value={x.role} onChange={(v) => cambiar({ ...x, role: v })} />
                            <Campo label="Periodo" value={x.period} onChange={(v) => cambiar({ ...x, period: v })} placeholder="2023 - Actualidad" />
                            <Campo label="Descripción" value={x.description} onChange={(v) => cambiar({ ...x, description: v })} largo />
                        </div>
                    )}
                />

                <Repetible
                    titulo="Estudios" items={b.education} onChange={(v) => set("education", v)}
                    nuevo={{ institution: "", degree: "", period: "" }} etiqueta="Estudio"
                    render={(x, cambiar) => (
                        <div className={styles.rejilla}>
                            <Campo label="Institución" value={x.institution} onChange={(v) => cambiar({ ...x, institution: v })} />
                            <Campo label="Título" value={x.degree} onChange={(v) => cambiar({ ...x, degree: v })} />
                            <Campo label="Periodo" value={x.period} onChange={(v) => cambiar({ ...x, period: v })} />
                        </div>
                    )}
                />

                <Repetible
                    titulo="Librerías por categoría" items={b.libraries} onChange={(v) => set("libraries", v)}
                    nuevo={{ category: "", items: "" }} etiqueta="Categoría"
                    render={(x, cambiar) => (
                        <div className={styles.rejilla}>
                            <Campo label="Categoría" value={x.category} onChange={(v) => cambiar({ ...x, category: v })} />
                            <Campo label="Librerías (separadas por comas)" value={x.items} onChange={(v) => cambiar({ ...x, items: v })} largo />
                        </div>
                    )}
                />

                {/* ── Perfil de negocio ── */}
                <div className={styles.tarjeta}>
                    <h2 className={styles.tarjetaTitulo}>Perfil de negocio</h2>
                    <label className={styles.campo}>
                        Bio para clientes
                        <textarea className={styles.input} rows={4} value={b.bizBio} onChange={(e) => set("bizBio", e.target.value)} />
                    </label>
                </div>

                <Repetible
                    titulo="Tarjetas de negocio" items={b.cards} onChange={(v) => set("cards", v)}
                    nuevo={{ icon: "code", title: "", desc: "" }} etiqueta="Tarjeta"
                    render={(x, cambiar) => (
                        <div className={styles.rejilla}>
                            <label className={styles.campo}>
                                Ícono
                                <select className={styles.input} value={x.icon} onChange={(e) => cambiar({ ...x, icon: e.target.value })}>
                                    {Object.entries(ICON_MAP).map(([k, emoji]) => (
                                        <option key={k} value={k}>{emoji} {k}</option>
                                    ))}
                                </select>
                            </label>
                            <Campo label="Título" value={x.title} onChange={(v) => cambiar({ ...x, title: v })} />
                            <Campo label="Descripción" value={x.desc} onChange={(v) => cambiar({ ...x, desc: v })} largo />
                        </div>
                    )}
                />

                <div className={styles.barra}>
                    {mensaje && (
                        <p className={mensaje.ok ? styles.mensajeOk : styles.mensajeError} role="status">{mensaje.texto}</p>
                    )}
                    <Link href={volver} className={styles.btnSec}>Volver</Link>
                    <button type="submit" className={styles.btn} disabled={pendiente}>
                        {pendiente ? "Guardando…" : miembro ? "Guardar cambios" : soloPropio ? "Crear mi perfil" : "Crear integrante"}
                    </button>
                </div>
            </form>
        </section>
    );
}

function Campo({ label, value, onChange, largo, placeholder }: {
    label: string; value: string; onChange: (v: string) => void; largo?: boolean; placeholder?: string;
}) {
    return (
        <label className={`${styles.campo} ${largo ? styles.ancho : ""}`}>
            {label}
            {largo
                ? <textarea className={styles.input} rows={3} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
                : <input className={styles.input} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}
        </label>
    );
}

// Lista de bloques que se pueden agregar, quitar y reordenar.
function Repetible<T>({ titulo, ayuda, items, onChange, nuevo, etiqueta, render }: {
    titulo: string; ayuda?: string; items: T[]; onChange: (v: T[]) => void; nuevo: T; etiqueta: string;
    render: (item: T, cambiar: (v: T) => void) => React.ReactNode;
}) {
    const cambiar = (i: number, v: T) => onChange(items.map((x, j) => (j === i ? v : x)));
    const quitar = (i: number) => onChange(items.filter((_, j) => j !== i));
    const mover = (i: number, dir: -1 | 1) => {
        const copia = [...items];
        [copia[i], copia[i + dir]] = [copia[i + dir], copia[i]];
        onChange(copia);
    };

    return (
        <div className={styles.tarjeta}>
            <h2 className={styles.tarjetaTitulo}>{titulo}</h2>
            {ayuda && <p className={styles.tarjetaAyuda}>{ayuda}</p>}
            {items.map((item, i) => (
                <div key={i} className={styles.item}>
                    <div className={styles.itemCabecera}>
                        <span>{etiqueta} {i + 1}</span>
                        <span className={styles.itemAcciones}>
                            <button type="button" className={styles.btnIcono} disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir">↑</button>
                            <button type="button" className={styles.btnIcono} disabled={i === items.length - 1} onClick={() => mover(i, 1)} aria-label="Bajar">↓</button>
                            <button type="button" className={styles.btnIcono} onClick={() => quitar(i)} aria-label="Quitar">✕</button>
                        </span>
                    </div>
                    {render(item, (v) => cambiar(i, v))}
                </div>
            ))}
            <button type="button" className={`${styles.btnSec} ${styles.agregar}`} onClick={() => onChange([...items, nuevo])}>
                + Agregar {etiqueta.toLowerCase()}
            </button>
        </div>
    );
}
