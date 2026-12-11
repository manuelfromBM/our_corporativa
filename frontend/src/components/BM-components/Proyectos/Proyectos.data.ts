/* ============================================================
   Proyectos.data.ts — tipo de los proyectos de "Nuestro trabajo"

   Los proyectos ya no se escriben aquí: se guardan en el backend
   (tabla portafolio) y se editan desde /admin/proyectos.
   Si no tienen `imagen`, la tarjeta genera sola una captura del
   sitio (solo funciona con URLs públicas https://).
   ============================================================ */

export interface Proyecto {
    id: number;
    slug: string;
    titulo: string;
    /** URL del sitio. Externa (https://...) o interna (/krona). */
    url: string;
    desc: string;
    cliente?: string;
    tags?: string[];
    /** Imagen propia para la tarjeta. Si se omite se usa una captura automática. */
    imagen?: string;
    accentColor?: string;
    visible: boolean;
    posicion: number;
}
