"use client";

import { useRef, useState, useTransition } from "react";
import styles from "./Contenido.module.css";
import { subirImagen } from "@/app/admin/contenido-acciones";

const LADO_MAXIMO = 1600;

// Achica la imagen a LADO_MAXIMO px y la pasa a WebP: una foto de celular de 5 MB queda en ~200 KB.
// Los GIF se suben tal cual para no perder la animación.
async function preparar(archivo: File): Promise<Blob> {
    if (archivo.type === "image/gif") return archivo;
    const bitmap = await createImageBitmap(archivo);
    const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return new Promise((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No se pudo procesar la imagen."))), "image/webp", 0.85),
    );
}

export default function SubirImagen({ valor, onChange, vacio, forma = "rect" }: {
    valor: string;
    onChange: (url: string) => void;
    /** Texto cuando no hay imagen. */
    vacio: string;
    forma?: "rect" | "circulo";
}) {
    const input = useRef<HTMLInputElement>(null);
    const [error, setError] = useState("");
    const [arrastrando, setArrastrando] = useState(false);
    const [subiendo, startTransition] = useTransition();

    const procesar = (archivo: File | undefined) => {
        if (!archivo) return;
        if (!archivo.type.startsWith("image/") || archivo.type === "image/svg+xml") {
            setError("Elige una imagen JPG, PNG, WebP o GIF.");
            return;
        }
        setError("");
        startTransition(async () => {
            try {
                const blob = await preparar(archivo);
                const datos = new FormData();
                datos.append("imagen", blob, "imagen");
                const r = await subirImagen(datos);
                if (r.ok) onChange(r.url);
                else setError(r.error);
            } catch (e) {
                setError(e instanceof Error ? e.message : "No se pudo subir la imagen.");
            }
        });
    };

    return (
        <div className={styles.subida}>
            <button
                type="button"
                className={`${styles.zonaSubida} ${forma === "circulo" ? styles.zonaCirculo : ""} ${arrastrando ? styles.zonaActiva : ""}`}
                onClick={() => input.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
                onDragLeave={() => setArrastrando(false)}
                onDrop={(e) => { e.preventDefault(); setArrastrando(false); procesar(e.dataTransfer.files[0]); }}
                disabled={subiendo}
                aria-label={valor ? "Cambiar imagen" : "Subir imagen"}
            >
                {valor ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={valor} alt="" className={styles.zonaImagen} />
                ) : (
                    <span className={styles.zonaTexto}>{vacio}</span>
                )}
                {subiendo && <span className={styles.zonaCargando}>Subiendo…</span>}
            </button>

            <div className={styles.subidaAcciones}>
                <button type="button" className={styles.btnSec} disabled={subiendo} onClick={() => input.current?.click()}>
                    {valor ? "Cambiar imagen" : "Subir imagen"}
                </button>
                {valor && (
                    <button type="button" className={styles.btnPeligro} disabled={subiendo} onClick={() => onChange("")}>
                        Quitar
                    </button>
                )}
                <span className={styles.ayuda}>Arrastra una imagen o haz clic. Se optimiza sola antes de subirse.</span>
                {error && <span className={styles.mensajeError} role="alert">{error}</span>}
            </div>

            <input
                ref={input}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                hidden
                onChange={(e) => { procesar(e.target.files?.[0]); e.target.value = ""; }}
            />
        </div>
    );
}
