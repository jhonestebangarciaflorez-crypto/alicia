/*
@ Descripcion: Lógica para la gestión de usuarios (Etapas 1, 2 y 3: crear, listar, editar y eliminar desde FastAPI / MySQL).
*/

const API_URL = "http://127.0.0.1:8000";

const ROL_A_ID = {
    admin: 1,
    administrador: 1,
    instructor: 2,
    profesor: 2,
    aprendiz: 3,
    estudiante: 3,
    usuario: 4
};

const ID_A_ROL_INTERNO = {
    1: "admin",
    2: "instructor",
    3: "aprendiz",
    4: "usuario"
};

function obtenerIdRolDesdeValor(valorRol) {
    if (!valorRol) return 4;
    const normalizado = String(valorRol).toLowerCase().trim();
    return ROL_A_ID[normalizado] || 4;
}

function obtenerRolInternoDesdeUsuario(user) {
    if (typeof user?.rol === "string" && user.rol.trim() !== "") {
        return user.rol.toLowerCase().trim();
    }
    if (user?.id_rol !== undefined && user?.id_rol !== null) {
        return ID_A_ROL_INTERNO[Number(user.id_rol)] || "usuario";
    }
    return "usuario";
}

async function crearUsuarioEnBackend(payload) {
    const response = await fetch(`${API_URL}/auth/registro`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || "No se pudo crear el usuario.");
    }

    return data;
}

async function obtenerUsuariosDesdeBackend() {
    const response = await fetch(`${API_URL}/usuarios`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json"
        }
    });

    const data = await response.json().catch(() => ([]));

    if (!response.ok) {
        throw new Error(data.detail || "No se pudieron cargar los usuarios desde el servidor.");
    }

    return Array.isArray(data) ? data : [];
}

async function actualizarUsuarioEnBackend(idUsuario, payload) {
    const response = await fetch(`${API_URL}/usuarios/${idUsuario}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || "No se pudo actualizar el usuario.");
    }

    return data;
}

async function eliminarUsuarioEnBackend(idUsuario) {
    const response = await fetch(`${API_URL}/usuarios/${idUsuario}`, {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json"
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || "No se pudo eliminar el usuario.");
    }

    return data;
}

document.addEventListener("DOMContentLoaded", () => {
    // ==========================================
    // 1. LÓGICA DEL MODAL DE CREAR USUARIO
    // ==========================================
    const btnAbrirModal = document.getElementById("btnAbrirModal");
    const modalNuevoUsuario = document.getElementById("modalNuevoUsuario");
    const cerrarModalBtn = document.getElementById("cerrarModalBtn");
    const cancelarModalBtn = document.getElementById("cancelarModalBtn");
    const formCrearUsuario = document.getElementById("formCrearUsuario");

    const cerrarModal = () => {
        if (modalNuevoUsuario) modalNuevoUsuario.style.display = "none";
        if (formCrearUsuario) formCrearUsuario.reset();
    };

    if (btnAbrirModal && modalNuevoUsuario) {
        btnAbrirModal.addEventListener("click", () => {
            modalNuevoUsuario.style.display = "flex";
        });
    }

    if (cerrarModalBtn) cerrarModalBtn.addEventListener("click", cerrarModal);
    if (cancelarModalBtn) cancelarModalBtn.addEventListener("click", cerrarModal);

    // ==========================================
    // 2. FUNCIÓN AUXILIAR PARA OBTENER LA IMAGEN
    // ==========================================
    function obtenerAvatarUsuario(user) {
        if (user && typeof user.foto === "string" && user.foto.trim() !== "") {
            return user.foto;
        }

        const rolLower = obtenerRolInternoDesdeUsuario(user);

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

    // ==========================================
    // 3. RENDERIZADO DINÁMICO DE LA TABLA DESDE BACKEND / MYSQL
    // ==========================================
    const tablaBody = document.getElementById("tablaUsuariosBody");
    const inputBusqueda = document.getElementById("inputBusqueda");
    const grupoFiltros = document.getElementById("grupoFiltros");

    let usuariosCache = [];
    let rolActual = "todos";
    let textoBusqueda = "";

    function renderizarTablaFiltrada() {
        if (!tablaBody) return;

        const usuariosFiltrados = usuariosCache.filter(user => {
            const nombreCompleto = `${user.nombre || ""} ${user.apellidos || ""}`.toLowerCase();
            const correo = (user.correo || "").toLowerCase();
            const rolUser = obtenerRolInternoDesdeUsuario(user);

            const coincideTexto = nombreCompleto.includes(textoBusqueda) || correo.includes(textoBusqueda);

            let coincideRol = false;
            if (rolActual === "todos") {
                coincideRol = true;
            } else if (rolActual === "estudiante" && (rolUser === "aprendiz" || rolUser === "estudiante")) {
                coincideRol = true;
            } else if (rolActual === "profesor" && (rolUser === "instructor" || rolUser === "profesor")) {
                coincideRol = true;
            } else {
                coincideRol = (rolUser === rolActual);
            }

            return coincideTexto && coincideRol;
        });

        if (usuariosFiltrados.length === 0) {
            tablaBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">No se encontraron usuarios coincidentes.</td></tr>`;
            return;
        }

        let htmlFilas = "";

        usuariosFiltrados.forEach((user) => {
            const rolInterno = obtenerRolInternoDesdeUsuario(user);
            const rutaImagen = obtenerAvatarUsuario(user);

            let rolFormateado = "Usuario";
            let badgeBg = "bg-secondary";
            let badgeText = "text-secondary";

            switch (rolInterno) {
                case "admin":
                case "administrador":
                    rolFormateado = "Administrador";
                    badgeBg = "bg-danger";
                    badgeText = "text-danger";
                    break;
                case "instructor":
                case "profesor":
                    rolFormateado = "Profesor";
                    badgeBg = "bg-success";
                    badgeText = "text-success";
                    break;
                case "aprendiz":
                case "estudiante":
                    rolFormateado = "Estudiante";
                    badgeBg = "bg-primary";
                    badgeText = "text-primary";
                    break;
                default:
                    rolFormateado = "Usuario";
                    badgeBg = "bg-secondary";
                    badgeText = "text-secondary";
                    break;
            }

            const nombreMostrar = `${user.nombre || ""}${user.apellidos ? ` ${user.apellidos}` : ""}`.trim() || "Sin nombre";
            const fichaUser = user.ficha || "N/A";
            const estadoTexto = user.estado_cuenta || user.estado || "Activo";
            const esActivo = String(estadoTexto).toLowerCase() === "activo";
            const badgeEstadoClass = esActivo
                ? "bg-success bg-opacity-10 text-success"
                : "bg-secondary bg-opacity-10 text-secondary";
            const registroTexto = user.fechaRegistro
                ? new Date(user.fechaRegistro).toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })
                : `#${user.id_usuario ?? ""}`;

            htmlFilas += `
                <tr>
                    <td class="ps-4">
                        <div class="d-flex align-items-center">
                            <div class="rounded-circle overflow-hidden me-3 flex-shrink-0 d-flex align-items-center justify-content-center border" style="width: 40px; height: 40px; background-color: #f8f9fa;">
                                <img src="${rutaImagen}" alt="Avatar de ${nombreMostrar}" style="width: 100%; height: 100%; object-fit: cover;">
                            </div>
                            <div>
                                <h6 class="mb-0 fw-bold">${nombreMostrar}</h6>
                                <small class="text-muted">${user.correo || ""}</small>
                            </div>
                        </div>
                    </td>
                    <td>
                        <span class="badge ${badgeBg} bg-opacity-10 ${badgeText} px-3 py-2 rounded-pill">${rolFormateado}</span>
                    </td>
                    <td class="fw-medium text-secondary">${fichaUser}</td>
                    <td>
                        <span class="badge ${badgeEstadoClass} px-3 py-2 rounded-pill">${estadoTexto}</span>
                    </td>
                    <td class="text-secondary small">${registroTexto}</td>
                    <td class="text-end pe-4">
                        <button type="button" class="btn btn-sm btn-light rounded-2 px-2 py-1 me-1 d-inline-flex align-items-center btn-editar" data-id="${user.id_usuario}">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7d8da1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>
                        </button>
                        <button type="button" class="btn btn-sm btn-light rounded-2 px-2 py-1 d-inline-flex align-items-center btn-eliminar" data-id="${user.id_usuario}">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ff5c6c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="18" y1="8" x2="23" y2="13"></line><line x1="23" y1="8" x2="18" y2="13"></line></svg>
                        </button>
                    </td>
                </tr>
            `;
        });

        tablaBody.innerHTML = htmlFilas;
    }

    async function cargarTablaUsuarios() {
        if (!tablaBody) return;

        tablaBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">Cargando usuarios desde la base de datos...</td></tr>`;

        try {
            usuariosCache = await obtenerUsuariosDesdeBackend();
            renderizarTablaFiltrada();
        } catch (error) {
            tablaBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-danger">${error.message || "Error al cargar usuarios."}</td></tr>`;
        }
    }

    if (formCrearUsuario) {
        formCrearUsuario.addEventListener("submit", async (e) => {
            e.preventDefault();

            const nombre = document.getElementById("nuevoNombre")?.value.trim() || "";
            const correo = document.getElementById("nuevoEmail")?.value.trim() || "";
            const contrasena = document.getElementById("nuevoPassword")?.value || "";
            const rolSeleccionado = document.getElementById("nuevoRol")?.value || "usuario";
            const btnSubmit = formCrearUsuario.querySelector('button[type="submit"]');

            if (!nombre || !correo || !contrasena) {
                alert("Por favor, completa nombre, correo y contraseña.");
                return;
            }

            if (contrasena.length < 6) {
                alert("La contraseña debe tener al menos 6 caracteres.");
                return;
            }

            const payload = {
                nombre,
                correo,
                contrasena,
                id_rol: obtenerIdRolDesdeValor(rolSeleccionado)
            };

            if (btnSubmit) btnSubmit.disabled = true;

            try {
                await crearUsuarioEnBackend(payload);
                alert("¡Usuario creado exitosamente en la base de datos!");
                cerrarModal();
                await cargarTablaUsuarios();
            } catch (error) {
                alert(error.message || "Error de conexión al crear el usuario.");
            } finally {
                if (btnSubmit) btnSubmit.disabled = false;
            }
        });
    }

    // ==========================================
    // 4. LÓGICA DE EDICIÓN DE USUARIO (PUT /usuarios/{id})
    // ==========================================
    const modalEditar = document.getElementById("modalEditarUsuario");
    const cerrarModalEditarBtn = document.getElementById("cerrarModalEditarBtn");
    const cancelarModalEditarBtn = document.getElementById("cancelarModalEditarBtn");
    const formEditarUsuario = document.getElementById("formEditarUsuario");

    const cerrarModalEditar = () => {
        if (modalEditar) modalEditar.style.display = "none";
        if (formEditarUsuario) formEditarUsuario.reset();
    };

    if (cerrarModalEditarBtn) cerrarModalEditarBtn.addEventListener("click", cerrarModalEditar);
    if (cancelarModalEditarBtn) cancelarModalEditarBtn.addEventListener("click", cerrarModalEditar);

    if (formEditarUsuario) {
        formEditarUsuario.addEventListener("submit", async (e) => {
            e.preventDefault();

            const idUsuario = Number(document.getElementById("editIndex")?.value);
            const nombre = document.getElementById("editNombre")?.value.trim() || "";
            const correo = document.getElementById("editEmail")?.value.trim() || "";
            const rolSeleccionado = document.getElementById("editRol")?.value || "usuario";
            const estadoSeleccionado = document.getElementById("editEstado")?.value || "activo";
            const btnSubmit = formEditarUsuario.querySelector('button[type="submit"]');

            if (!idUsuario || !nombre || !correo) {
                alert("Por favor, completa nombre y correo.");
                return;
            }

            const payload = {
                nombre,
                correo,
                id_rol: obtenerIdRolDesdeValor(rolSeleccionado),
                estado_cuenta: estadoSeleccionado.toLowerCase() === "inactivo" ? "Inactivo" : "Activo"
            };

            if (btnSubmit) btnSubmit.disabled = true;

            try {
                await actualizarUsuarioEnBackend(idUsuario, payload);
                alert("¡Usuario actualizado exitosamente en la base de datos!");
                cerrarModalEditar();
                await cargarTablaUsuarios();
            } catch (error) {
                alert(error.message || "Error al actualizar el usuario.");
            } finally {
                if (btnSubmit) btnSubmit.disabled = false;
            }
        });
    }

    // ==========================================
    // 5. ACCIONES EN TABLA (EDITAR Y ELIMINAR)
    // ==========================================
    if (tablaBody) {
        tablaBody.addEventListener("click", async (e) => {
            const btnEditar = e.target.closest(".btn-editar");
            if (btnEditar && modalEditar) {
                const idUsuario = Number(btnEditar.getAttribute("data-id"));
                const user = usuariosCache.find(u => Number(u.id_usuario) === idUsuario);

                if (user) {
                    document.getElementById("editIndex").value = user.id_usuario;
                    document.getElementById("editNombre").value = user.nombre || "";
                    document.getElementById("editEmail").value = user.correo || "";
                    document.getElementById("editRol").value = obtenerRolInternoDesdeUsuario(user);

                    const estadoActual = String(user.estado_cuenta || "Activo").toLowerCase();
                    document.getElementById("editEstado").value = estadoActual === "inactivo" ? "inactivo" : "activo";

                    modalEditar.style.display = "flex";
                }
                return;
            }

            const btnEliminar = e.target.closest(".btn-eliminar");
            if (btnEliminar) {
                const idUsuario = Number(btnEliminar.getAttribute("data-id"));
                const user = usuariosCache.find(u => Number(u.id_usuario) === idUsuario);
                const nombreUsuario = user ? user.nombre : `ID ${idUsuario}`;

                if (confirm(`¿Estás seguro de que deseas eliminar al usuario "${nombreUsuario}"?`)) {
                    try {
                        await eliminarUsuarioEnBackend(idUsuario);
                        alert("Usuario eliminado correctamente de la base de datos.");
                        await cargarTablaUsuarios();
                    } catch (error) {
                        alert(error.message || "Error al eliminar el usuario.");
                    }
                }
            }
        });
    }

    if (inputBusqueda) {
        inputBusqueda.addEventListener("input", (e) => {
            textoBusqueda = e.target.value.toLowerCase().trim();
            renderizarTablaFiltrada();
        });
    }

    if (grupoFiltros) {
        grupoFiltros.addEventListener("click", (e) => {
            const btnFiltro = e.target.closest(".btn-filtro");
            if (btnFiltro) {
                const botones = grupoFiltros.querySelectorAll(".btn-filtro");
                botones.forEach(b => {
                    b.classList.remove("text-white");
                    b.classList.add("btn-light", "text-secondary", "border");
                    b.style.backgroundColor = "";
                });

                btnFiltro.classList.remove("btn-light", "text-secondary", "border");
                btnFiltro.classList.add("text-white");
                btnFiltro.style.backgroundColor = "#e91e63";

                rolActual = btnFiltro.getAttribute("data-rol");
                renderizarTablaFiltrada();
            }
        });
    }

    cargarTablaUsuarios();
});


