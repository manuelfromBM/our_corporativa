import Image from "next/image";
import Link from "next/link";
import styles from "./AuthCliente.module.css";

// Logo de BM Code Lab, igual al del navbar. Lleva de vuelta a la home.
export default function MarcaBM() {
    return (
        <Link href="/" className={styles.marca} aria-label="BM Code Lab, volver al inicio">
            <span className={styles.marcaBadge}>
                <Image src="/BM-imagenes/iconoBM2.png" alt="" width={30} height={30} priority />
            </span>
            BM <span className={styles.marcaResalte}>Code Lab</span>
        </Link>
    );
}
