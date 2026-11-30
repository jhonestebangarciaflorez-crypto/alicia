
/*
@ Descripcion: Logica del panel de administración y Cargar los datos
para el usuario, total de usuarios, fichas activas y registros recientes
desde MySQL y cierre de sesión.
*/

const API_URL_ADMIN = "http://127.0.0.1:8000";

const MAPA_ROLES_ADMIN = {
    1: "admin",
    2: "instructor",
    3: "aprendiz",
    4: "usuario"
};

function obtenerRolSeguro(user) {
    if (!user) return "usuario";
    if (typeof user.rol === "string" && user.rol.trim() !== "") {
        return user.rol.toLowerCase().trim();
    }
    if (user.id_rol !== undefined && user.id_rol !== null) {
        return MAPA_ROLES_ADMIN[Number(user.id_rol)] || "usuario";
    }
    return "usuario";
}

function ejecutarCierreSesion() {
    localStorage.removeItem("usuarioActivo");
    alert("Sesión cerrada correctamente.");
    window.location.href = "../mainPage/inicioSesion.html";
}

async function cargarTotalUsuariosDesdeBD(elementoContador) {
    if (!elementoContador) return;

    try {
        const response = await fetch(`${API_URL_ADMIN}/usuarios/count`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json"
            }
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.detail || "No se pudo obtener el total de usuarios.");
        }

        const total = typeof data.total_usuarios === "number"
            ? data.total_usuarios
            : Number(data.total ?? 0);

        elementoContador.textContent = Number.isFinite(total) ? total : 0;
    } catch (error) {
        elementoContador.textContent = "—";
    }
}

async function cargarFichasActivasDesdeBD(elementoContador) {
    if (!elementoContador) return;

    try {
        const response = await fetch(`${API_URL_ADMIN}/fichas`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json"
            }
        });

        const data = await response.json().catch(() => ([]));

        if (!response.ok) {
            throw new Error(data.detail || "No se pudieron obtener las fichas.");
        }

        const fichas = Array.isArray(data) ? data : [];
        const fichasActivasCount = fichas.filter(
            f => String(f.estado_ficha || "").trim().toLowerCase() === "activa"
        ).length;

        elementoContador.textContent = fichasActivasCount;
    } catch (error) {
        elementoContador.textContent = "—";
    }
}

document.addEventListener("DOMContentLoaded", () => {
    function obtenerAvatarUsuario(user) {
        if (user && typeof user.foto === "string" && user.foto.trim() !== "") {
            return user.foto;
        }

        const rolLower = obtenerRolSeguro(user);

        switch (rolLower) {
            case "admin":
            case "administrador":
                return "../global_src/assets/img/admin.png";
            case "instructor":
            case "profesor":
                return "../global_src/assets/img/instructor.png";
            case "aprendiz":
            case "estudiante":
                return "../global_src/assets/img/aprendiz.png";
            default:
                return "../global_src/assets/img/user.png";
        }
    }

    let usuarioActivo = null;
    try {
        const rawActivo = localStorage.getItem("usuarioActivo");
        usuarioActivo = rawActivo ? JSON.parse(rawActivo) : null;
    } catch {
        usuarioActivo = null;
    }

    if (usuarioActivo) {
        const spanNombre = document.querySelector(".sidebar-user-card .user-name");
        const spanRol = document.querySelector(".sidebar-user-card .user-role-sub");
        const imgAvatarSidebar = document.querySelector(".sidebar-user-card .avatar-circle img");
        const rolTexto = obtenerRolSeguro(usuarioActivo);

        if (spanNombre && usuarioActivo.nombre) {
            spanNombre.textContent = usuarioActivo.nombre;
        }
        if (spanRol) {
            spanRol.textContent = rolTexto.charAt(0).toUpperCase() + rolTexto.slice(1);
        }
        if (imgAvatarSidebar) {
            imgAvatarSidebar.src = obtenerAvatarUsuario(usuarioActivo);
        }
    }

    const cardUsuariosTotales =
        document.getElementById("contadorUsuariosTotales") ||
        document.querySelector(".col-sm-6.col-xl-3:nth-child(1) h3");

    cargarTotalUsuariosDesdeBD(cardUsuariosTotales);

    const cardFichasActivasAdmin = document.getElementById("contadorFichasAdmin");
    cargarFichasActivasDesdeBD(cardFichasActivasAdmin);

    // Registros recientes consultados desde MySQL vía GET /usuarios
    const contenedorRegistros =
        document.getElementById("contenedorRegistrosRecientes") ||
        document.querySelector(".col-lg-7 .card .d-flex.flex-column.gap-3");

    async function cargarRegistrosRecientesDesdeBD() {
        if (!contenedorRegistros) return;

        try {
            const response = await fetch(`${API_URL_ADMIN}/usuarios`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json"
                }
            });

            const data = await response.json().catch(() => ([]));

            if (!response.ok) {
                throw new Error(data.detail || "No se pudieron cargar los usuarios recientes.");
            }

            const listaUsuarios = Array.isArray(data) ? [...data] : [];

            if (listaUsuarios.length === 0) {
                contenedorRegistros.innerHTML = `
                    <div class="text-muted small">No hay usuarios registrados en la base de datos.</div>
                `;
                return;
            }

            // Ordenar por id_usuario descendente si existe; si no, invertir el arreglo
            listaUsuarios.sort((a, b) => {
                const idA = Number(a.id_usuario ?? 0);
                const idB = Number(b.id_usuario ?? 0);
                if (idA && idB) return idB - idA;
                return 0;
            });

            const ultimosUsuarios = (
                listaUsuarios.some(u => u.id_usuario !== undefined)
                    ? listaUsuarios
                    : listaUsuarios.reverse()
            ).slice(0, 3);

            let htmlRegistros = "";

            ultimosUsuarios.forEach((user, idx) => {
                const rutaImagen = obtenerAvatarUsuario(user);
                const rolUser = obtenerRolSeguro(user);
                const nombreCompleto = [user.nombre, user.apellidos].filter(Boolean).join(" ").trim() || "Usuario";
                const correoTexto = user.correo || "Sin correo";
                const esUltimo = idx === ultimosUsuarios.length - 1;

                let estiloBadgeBg = "#eef2ff";
                let estiloBadgeText = "text-primary";
                let nombreRol = rolUser.charAt(0).toUpperCase() + rolUser.slice(1);

                if (rolUser === "instructor" || rolUser === "profesor") {
                    estiloBadgeBg = "#eefcf4";
                    estiloBadgeText = "text-success";
                } else if (rolUser === "admin" || rolUser === "administrador") {
                    estiloBadgeBg = "#fdf2f8";
                    estiloBadgeText = "text-danger";
                }

                htmlRegistros += `
                    <div class="d-flex align-items-center justify-content-between ${esUltimo ? "" : "pb-3 border-bottom"}">
                        <div class="d-flex align-items-center gap-3">
                            <div class="rounded-circle overflow-hidden d-flex align-items-center justify-content-center border flex-shrink-0" style="width: 38px; height: 38px; background-color: #f8f9fa;">
                                <img src="${rutaImagen}" alt="Avatar de ${nombreCompleto}" style="width: 100%; height: 100%; object-fit: cover;">
                            </div>
                            <div>
                                <span class="d-block fw-semibold text-dark" style="font-size: 0.9rem;">${nombreCompleto}</span>
                                <small class="text-muted" style="font-size: 0.75rem;">${correoTexto}</small>
                            </div>
                        </div>
                        <span class="badge px-3 py-2 rounded-pill fw-normal ${estiloBadgeText}" style="font-size: 0.75rem; background-color: ${estiloBadgeBg};">${nombreRol}</span>
                    </div>
                `;
            });

            contenedorRegistros.innerHTML = htmlRegistros;
        } catch (error) {
            contenedorRegistros.innerHTML = `
                <div class="text-danger small">No se pudieron cargar los registros recientes desde MySQL.</div>
            `;
        }
    }

    cargarRegistrosRecientesDesdeBD();

    const btnLogout =
        document.getElementById("logoutBtn") ||
        document.querySelector("[data-logout]") ||
        Array.from(document.querySelectorAll("a, button")).find(el =>
            el.textContent.trim().toLowerCase().includes("cerrar sesión") ||
            el.textContent.trim().toLowerCase().includes("cerrar sesion")
        );

    if (btnLogout) {
        btnLogout.addEventListener("click", (e) => {
            e.preventDefault();
            ejecutarCierreSesion();
        });
    }
});






