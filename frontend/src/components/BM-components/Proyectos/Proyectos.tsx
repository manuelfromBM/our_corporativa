import styles from "./Proyectos.module.css";
import { getPortafolioPublico } from "@/lib/contenidoApi";
import ProyectosGrid from "./ProyectosGrid";
import CircuitBackground from "../Circuit/CircuitBackground";

export default async function ProyectosSection() {
    const proyectos = await getPortafolioPublico();
    // Sin proyectos (o sin backend) la sección no se muestra.
    if (!proyectos || proyectos.length === 0) return null;

    return (
        <section id="proyectos" className={styles.section}>
            <CircuitBackground variant="section" />

            <div className={styles.container}>
                <div className={styles.header}>
                    <span className={styles.badge}>Nuestro trabajo</span>
                    <h2 className={styles.title}>
                        Proyectos que ya{" "}
                        <span className={styles.highlight}>están funcionando</span>
                    </h2>
                    <p className={styles.subtitle}>
                        Sitios y plataformas que hemos desarrollado. Míralos en vivo
                        sin salir de aquí o visítalos directamente.
                    </p>
                </div>

                <ProyectosGrid proyectos={proyectos} />
            </div>
        </section>
    );
}
