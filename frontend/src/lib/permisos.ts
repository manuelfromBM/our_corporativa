// Qué puede hacer cada rol del equipo. Es un espejo de backend/internal/server/router.go:
// el backend es quien decide; esto solo oculta lo que la persona no puede usar.

export type Rol = "cliente" | "developer" | "socio" | "admin";
export type RolEquipo = Exclude<Rol, "cliente">;

export const ROLES_EQUIPO: { valor: RolEquipo; etiqueta: string; descripcion: string }[] = [
    { valor: "developer", etiqueta: "Developer", descripcion: "URLs y comentarios en proyectos de clientes, y su perfil" },
    { valor: "socio", etiqueta: "Socio", descripcion: "Portafolio, solicitudes, ver clientes y su perfil" },
    { valor: "admin", etiqueta: "Admin", descripcion: "Todo, incluidos usuarios y clientes" },
];

export const ETIQUETA_ROL: Record<Rol, string> = {
    cliente: "Cliente",
    developer: "Developer",
    socio: "Socio",
    admin: "Admin",
};

const PERMISOS = {
    usuarios: ["admin"],
    equipoCompleto: ["admin"], // Crear, ordenar, borrar y editar cualquier perfil.
    gestionarClientes: ["admin"], // Crear clientes y proyectos de clientes.
    portafolio: ["admin", "socio"],
    solicitudes: ["admin", "socio"],
    verClientes: ["admin", "socio", "developer"],
    comentarClientes: ["admin", "developer"], // URLs y comentarios que ve el cliente.
} satisfies Record<string, RolEquipo[]>;

export type Permiso = keyof typeof PERMISOS;

export function puede(rol: Rol | undefined, permiso: Permiso): boolean {
    return rol !== undefined && (PERMISOS[permiso] as Rol[]).includes(rol);
}
