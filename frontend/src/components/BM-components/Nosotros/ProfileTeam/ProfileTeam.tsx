"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { TeamMember } from "./ProfileTeamData";
import styles from "./ProfileTeam.module.css";

export const ICON_MAP: Record<string, string> = {
  rocket: "🚀",
  "shield-check": "🛡️",
  brain: "🧠",
  layers: "📐",
  users: "👥",
  plug: "🔌",
  server: "🖥️",
  database: "🗄️",
  clock: "⏱️",
  eye: "👁️",
  "device-mobile": "📱",
  palette: "🎨",
  code: "💻",
  target: "🎯",
};

type View = "tech" | "biz";

export default function TeamProfileClient({
  member,
  team,
}: {
  member: TeamMember;
  team: Pick<TeamMember, "slug" | "name">[];
}) {
  const [view, setView] = useState<View>("tech");
  const router = useRouter();

  return (
    <main className={styles.page}>
      <nav className={styles.nav}>
        <Link href="/" className={styles.navLink}>
          ← Volver al inicio
        </Link>
        <Link href="/#nosotros" className={styles.navLinkSecondary}>
          Ver equipo completo
        </Link>
      </nav>

      <div className={styles.container}>

        {/* Team switcher */}
        <div className={styles.teamSwitcher}>
          {team.map((m) => (
            <button
              key={m.slug}
              onClick={() => router.push(`/equipo/${m.slug}`)}
              className={`${styles.switcherBtn} ${m.slug === member.slug ? styles.switcherBtnActive : ""}`}
            >
              {m.name}
            </button>
          ))}
        </div>

        {/* Hero */}
        <div className={styles.hero}>
          {/* Avatar */}
          <div className={styles.avatarWrap}>
            <div className={styles.avatar}>
              {/* {member.initials} */}
              <Image
                src={member.img}
                alt={member.alt}
                fill
                className={styles.avatarImg}
                sizes="128px"
                priority
              />
            </div>
            <span className={styles.avatarBadge}>{member.badge}</span>
          </div>

          {/* Info */}
          <div className={styles.heroInfo}>
            <p className={styles.heroTag}>BMCodeLab · {member.badge}</p>
            <h1 className={styles.heroName}>{member.name}</h1>
            <p className={styles.heroRole}>{member.role}</p>

            {/* Toggle */}
            <div className={styles.toggle}>
              <button
                onClick={() => setView("tech")}
                className={`${styles.toggleBtn} ${view === "tech" ? styles.toggleBtnActive : ""}`}
              >
                💻 Técnico
              </button>
              <button
                onClick={() => setView("biz")}
                className={`${styles.toggleBtn} ${view === "biz" ? styles.toggleBtnActive : ""}`}
              >
                💼 Negocio
              </button>
            </div>
          </div>
        </div>

        <hr className={styles.divider} />

        {/* ── VISTA TÉCNICA ── */}
        {view === "tech" && (
          <>
            <div className={styles.section}>
              <p className={styles.sectionLabel}>Perfil técnico</p>
              <p className={styles.bioText}>{member.tech.bio}</p>
            </div>

            {member.tech.experience && member.tech.experience.length > 0 && (
              <div className={styles.section}>
                <p className={styles.sectionLabel}>Experiencia</p>
                <div className={styles.timeline}>
                  {member.tech.experience.map((exp) => (
                    <div key={`${exp.company}-${exp.role}`} className={styles.timelineItem}>
                      <span className={styles.timelineDot} />
                      <div className={styles.timelineHeader}>
                        <h3 className={styles.timelineRole}>{exp.role}</h3>
                        <span className={styles.timelinePeriod}>{exp.period}</span>
                      </div>
                      <p className={styles.timelineCompany}>{exp.company}</p>
                      <p className={styles.timelineDesc}>{exp.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {member.tech.education && member.tech.education.length > 0 && (
              <div className={styles.section}>
                <p className={styles.sectionLabel}>Educación</p>
                <div className={styles.timeline}>
                  {member.tech.education.map((edu) => (
                    <div key={`${edu.institution}-${edu.degree}`} className={styles.timelineItem}>
                      <span className={styles.timelineDot} />
                      <div className={styles.timelineHeader}>
                        <h3 className={styles.timelineRole}>{edu.degree}</h3>
                        <span className={styles.timelinePeriod}>{edu.period}</span>
                      </div>
                      <p className={styles.timelineCompany}>{edu.institution}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className={styles.statsGrid}>
              {member.tech.stats.map((s) => (
                <div key={s.label} className={styles.statCard}>
                  <p className={styles.statValue}>{s.value}</p>
                  <p className={styles.statLabel}>{s.label}</p>
                </div>
              ))}
            </div>

            <div className={styles.section}>
              <p className={styles.sectionLabel}>Lenguajes & Frameworks</p>
              <div className={styles.skillsWrap}>
                {member.tech.skills.map((s) => (
                  <span key={s} className={styles.skillPill}>
                    <span className={styles.skillDot} />
                    {s}
                  </span>
                ))}
              </div>
            </div>

            {member.tech.libraries && member.tech.libraries.length > 0 && (
              <div className={styles.section}>
                <p className={styles.sectionLabel}>Librerías</p>
                <div className={styles.libraryGroups}>
                  {member.tech.libraries.map((group) => (
                    <div key={group.category} className={styles.libraryGroup}>
                      <p className={styles.libraryGroupTitle}>{group.category}</p>
                      <div className={styles.skillsWrap}>
                        {group.items.map((item) => (
                          <span key={item} className={styles.skillPill}>
                            <span className={styles.skillDot} />
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className={styles.section}>
              <p className={styles.sectionLabel}>Herramientas & Plataformas</p>
              <div className={styles.toolsGrid}>
                {member.tech.tools.map((t) => (
                  <div key={t} className={styles.toolCard}>
                    <span className={styles.toolIcon}>⬡</span>
                    {t}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ── VISTA NEGOCIO ── */}
        {view === "biz" && (
          <>
            <div className={styles.section}>
              <p className={styles.sectionLabel}>¿Por qué trabajar con nosotros?</p>
              <p className={styles.bioText}>{member.biz.bio}</p>
            </div>

            <div className={styles.bizCards}>
              {member.biz.cards.map((c) => (
                <div key={c.title} className={styles.bizCard}>
                  <div className={styles.bizCardTitle}>
                    <span className={styles.bizCardIcon}>{ICON_MAP[c.icon] ?? "✦"}</span>
                    <h3 className={styles.bizCardTitleText}>{c.title}</h3>
                  </div>
                  <p className={styles.bizCardDesc}>{c.desc}</p>
                </div>
              ))}
            </div>

            <div className={styles.cta}>
              <p className={styles.ctaText}>
                ¿Te gustaría trabajar con {member.name.split(" ")[0]}?
              </p>
              <Link href="/#contacto" className={styles.ctaBtn}>
                Contáctanos
              </Link>
            </div>
          </>
        )}

      </div>
    </main>
  );
}