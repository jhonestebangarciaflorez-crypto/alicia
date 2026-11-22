/*
@ Descripcion: Script de protección de rutas por rol.
Coloca este script en las páginas que requieren un rol específico.
*/

const MAPA_ROLES_POR_ID = {
    1: "admin",
    2: "instructor",
    3: "aprendiz",
    4: "usuario"
};

function resolverRolUsuario(usuario) {
    if (!usuario) return null;
    if (typeof usuario.rol === "string" && usuario.rol.trim() !== "") {
        return usuario.rol.toLowerCase();
    }
    if (usuario.id_rol !== undefined && usuario.id_rol !== null) {
        return MAPA_ROLES_POR_ID[Number(usuario.id_rol)] || "usuario";
    }
    return "usuario";
}

document.addEventListener("DOMContentLoaded", () => {
    const rawUsuario = localStorage.getItem("usuarioActivo");
    let usuarioActivo = null;

    try {
        usuarioActivo = rawUsuario ? JSON.parse(rawUsuario) : null;
    } catch {
        usuarioActivo = null;
    }

    if (!usuarioActivo) {
        alert("Debes iniciar sesión para acceder a esta sección.");
        window.location.href = "../mainPage/inicioSesion.html";
        return;
    }

    const rolActual = resolverRolUsuario(usuarioActivo);

    // 2. Roles permitidos en esta página (exclusiva de Admin)
    const rolesPermitidos = ["admin"];

    // 3. Validamos si el rol del usuario está dentro de los permitidos
    if (!rolesPermitidos.includes(rolActual)) {
        alert("Acceso denegado. No tienes los permisos necesarios para ver esta página.");

        switch (rolActual) {
            case "instructor":
                window.location.href = "../instructorPage/instructor.html";
                break;
            case "aprendiz":
                window.location.href = "../aprendizPage/aprendiz.html";
                break;
            default:
                window.location.href = "../userPage/user.html";
                break;
        }
    }
});







