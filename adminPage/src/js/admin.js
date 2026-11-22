/*
@ Descripcion: Lógica del panel de administración. Carga dinámica de datos
para el usuario activo, soporte de id_rol/rol y cierre de sesión.
*/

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

document.addEventListener("DOMContentLoaded", () => {
    // ==========================================
    // FUNCIÓN AUXILIAR PARA OBTENER LA IMAGEN
    // ==========================================
    function obtenerAvatarUsuario(user) {
        if (user && user.foto && user.foto.trim() !== "") {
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

    // Mantiene compatibilidad con localStorage si existe, sin romper si está vacío tras migrar a MySQL
    const usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];

    const cardUsuariosTotales = document.querySelector(".col-sm-6.col-xl-3:nth-child(1) h3");
    if (cardUsuariosTotales && usuarios.length > 0) {
        cardUsuariosTotales.textContent = usuarios.length;
    }

    const contenedorRegistros = document.querySelector(".col-lg-7 .card .d-flex.flex-column.gap-3");

    if (contenedorRegistros && usuarios.length > 0) {
        const ultimosUsuarios = [...usuarios].reverse().slice(0, 3);
        let htmlRegistros = "";

        ultimosUsuarios.forEach(user => {
            const rutaImagen = obtenerAvatarUsuario(user);
            const rolUser = obtenerRolSeguro(user);

            let fechaStr = "Reciente";
            if (user.fechaRegistro) {
                const fechaObj = new Date(user.fechaRegistro);
                fechaStr = fechaObj.toLocaleDateString() + " " + fechaObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            }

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
                <div class="d-flex align-items-center justify-content-between pb-3 border-bottom">
                    <div class="d-flex align-items-center gap-3">
                        <div class="rounded-circle overflow-hidden d-flex align-items-center justify-content-center border flex-shrink-0" style="width: 38px; height: 38px; background-color: #f8f9fa;">
                            <img src="${rutaImagen}" alt="Avatar de ${user.nombre}" style="width: 100%; height: 100%; object-fit: cover;">
                        </div>
                        <div>
                            <span class="d-block fw-semibold text-dark" style="font-size: 0.9rem;">${user.nombre}</span>
                            <small class="text-muted" style="font-size: 0.75rem;">${user.correo} · ${fechaStr}</small>
                        </div>
                    </div>
                    <span class="badge px-3 py-2 rounded-pill fw-normal ${estiloBadgeText}" style="font-size: 0.75rem; background-color: ${estiloBadgeBg};">${nombreRol}</span>
                </div>
            `;
        });

        contenedorRegistros.innerHTML = htmlRegistros;
    }

    // Cierre de sesión: busca #logoutBtn o cualquier botón/enlace con data-logout / texto "Cerrar sesión"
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

/*
@ Descripcion: Cargar dinámicamente el número de fichas activas en el Dashboard del Administrador.
*/
document.addEventListener("DOMContentLoaded", () => {
    const cardFichasActivasAdmin = document.getElementById("contadorFichasAdmin");

    if (cardFichasActivasAdmin) {
        const fichas = JSON.parse(localStorage.getItem("fichas")) || [];
        if (fichas.length > 0) {
            const fichasActivasCount = fichas.filter(f => f.estado === "activa").length;
            cardFichasActivasAdmin.textContent = fichasActivasCount;
        }
    }
});



