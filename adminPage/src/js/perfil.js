/*
@ Descripcion: Gestión de Mi Perfil conectada a FastAPI / MySQL para
actualizar nombre/correo y cambiar contraseña
*/

const API_URL_PERFIL = "http://127.0.0.1:8000";

function obtenerIdUsuarioSesion() {
    try {
        const raw = localStorage.getItem("usuarioActivo");
        if (!raw) return null;
        const sesion = JSON.parse(raw);
        const id = sesion?.id_usuario ?? sesion?.id ?? null;
        return id ? Number(id) : null;
    } catch {
        return null;
    }
}

async function obtenerUsuarioDesdeBackend(idUsuario) {
    const response = await fetch(`${API_URL_PERFIL}/usuarios`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json"
        }
    });

    const data = await response.json().catch(() => ([]));
    if (!response.ok) {
        throw new Error(data.detail || "No se pudo cargar la información del perfil.");
    }

    const lista = Array.isArray(data) ? data : [];
    const encontrado = lista.find(u => Number(u.id_usuario) === Number(idUsuario));
    if (!encontrado) {
        throw new Error("No se encontró el usuario en la base de datos.");
    }
    return encontrado;
}

async function actualizarPerfilEnBackend(idUsuario, payload) {
    const response = await fetch(`${API_URL_PERFIL}/usuarios/${idUsuario}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.detail || "No se pudo actualizar la información personal.");
    }
    return data;
}

async function cambiarPasswordEnBackend(idUsuario, payload) {
    const response = await fetch(`${API_URL_PERFIL}/usuarios/${idUsuario}/cambiar-password`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.detail || "No se pudo actualizar la contraseña.");
    }
    return data;
}

document.addEventListener("DOMContentLoaded", async () => {
    const idUsuario = obtenerIdUsuarioSesion();

    if (!idUsuario) {
        window.location.href = "../mainPage/inicioSesion.html";
        return;
    }

    const sidebarUserName = document.getElementById("sidebarUserName");
    const profileNameCard = document.getElementById("profileNameCard");
    const profileEmailCard = document.getElementById("profileEmailCard");
    const profileAvatarInitial = document.getElementById("profileAvatarInitial");
    const inputNombre = document.getElementById("inputNombre");
    const inputCorreo = document.getElementById("inputCorreo");
    const alertContainer = document.getElementById("alertContainer");

    const formPersonalInfo = document.getElementById("formPersonalInfo");
    const formPassword = document.getElementById("formPassword");

    let usuarioActualBD = null;

    function mostrarAlerta(mensaje, tipo = "success") {
        if (!alertContainer) {
            alert(mensaje);
            return;
        }
        alertContainer.innerHTML = `
            <div class="alert alert-${tipo} alert-dismissible fade show rounded-3 shadow-sm mb-4" role="alert">
                ${mensaje}
                <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        `;
        setTimeout(() => {
            if (alertContainer) alertContainer.innerHTML = "";
        }, 4000);
    }

    function pintarDatosUsuario(usuario) {
        const nombreMostrar = usuario?.nombre || "Usuario";
        const correoMostrar = usuario?.correo || "Sin correo";

        if (sidebarUserName) sidebarUserName.textContent = nombreMostrar;
        if (profileNameCard) profileNameCard.textContent = nombreMostrar;
        if (profileEmailCard) profileEmailCard.textContent = correoMostrar;

        if (inputNombre) inputNombre.value = nombreMostrar;
        if (inputCorreo) inputCorreo.value = correoMostrar;

        if (profileAvatarInitial) {
            profileAvatarInitial.textContent = nombreMostrar.charAt(0).toUpperCase();
        }
    }

    async function cargarPerfilDesdeBD() {
        try {
            usuarioActualBD = await obtenerUsuarioDesdeBackend(idUsuario);
            pintarDatosUsuario(usuarioActualBD);
        } catch (error) {
            mostrarAlerta(error.message || "Error al cargar el perfil desde la base de datos.", "danger");
        }
    }

    await cargarPerfilDesdeBD();

    // 1. Actualizar Nombre y Correo en MySQL
    if (formPersonalInfo) {
        formPersonalInfo.addEventListener("submit", async (e) => {
            e.preventDefault();

            const nuevoNombre = inputNombre?.value.trim() || "";
            const nuevoCorreo = inputCorreo?.value.trim() || "";
            const btnSubmit = formPersonalInfo.querySelector('button[type="submit"]');

            if (!nuevoNombre || !nuevoCorreo) {
                mostrarAlerta("Por favor, completa todos los campos de información personal.", "danger");
                return;
            }

            if (btnSubmit) btnSubmit.disabled = true;

            try {
                const actualizado = await actualizarPerfilEnBackend(idUsuario, {
                    nombre: nuevoNombre,
                    correo: nuevoCorreo
                });
                usuarioActualBD = actualizado;
                pintarDatosUsuario(usuarioActualBD);
                mostrarAlerta("¡Información personal actualizada correctamente en la base de datos!", "success");
            } catch (error) {
                mostrarAlerta(error.message || "No se pudo actualizar la información personal.", "danger");
            } finally {
                if (btnSubmit) btnSubmit.disabled = false;
            }
        });
    }

    // 2. Cambiar Contraseña en MySQL (hasheada en backend)
    if (formPassword) {
        formPassword.addEventListener("submit", async (e) => {
            e.preventDefault();

            const passwordActualInput = document.getElementById("inputPasswordActual")?.value || "";
            const passwordNuevaInput = document.getElementById("inputPasswordNueva")?.value || "";
            const passwordConfirmarInput = document.getElementById("inputPasswordConfirmar")?.value || "";
            const btnSubmit = formPassword.querySelector('button[type="submit"]');

            if (!passwordActualInput || !passwordNuevaInput || !passwordConfirmarInput) {
                mostrarAlerta("Completa todos los campos de contraseña.", "danger");
                return;
            }

            if (passwordNuevaInput !== passwordConfirmarInput) {
                mostrarAlerta("Las nuevas contraseñas no coinciden.", "danger");
                return;
            }

            if (passwordActualInput === passwordNuevaInput) {
                mostrarAlerta("La nueva contraseña debe ser diferente a la actual.", "warning");
                return;
            }

            if (btnSubmit) btnSubmit.disabled = true;

            try {
                await cambiarPasswordEnBackend(idUsuario, {
                    contrasena_actual: passwordActualInput,
                    nueva_contrasena: passwordNuevaInput
                });
                formPassword.reset();
                mostrarAlerta("¡Contraseña actualizada y encriptada en la base de datos!", "success");
            } catch (error) {
                mostrarAlerta(error.message || "No se pudo cambiar la contraseña.", "danger");
            } finally {
                if (btnSubmit) btnSubmit.disabled = false;
            }
        });
    }
});




    
