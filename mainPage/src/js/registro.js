/*
@ Autor: Jhon Esteban Garcia Florez
@ fecha: 06/09/2026 (actualizado para conectar con API FastAPI / MySQL)
@ descripcion: validaciones para el formulario de registro conectado al backend (sin localStorage)
*/

const API_URL = "http://127.0.0.1:8000";

async function registrarEnBackend(payload) {
    const response = await fetch(`${API_URL}/auth/registro`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const mensajeError = data.detail || "No se pudo completar el registro.";
        throw new Error(mensajeError);
    }

    return data;
}

async function validacionCampos(event) {
    if (event) {
        event.preventDefault();
    }

    const nombre = document.getElementById("nombre")?.value.trim() || "";
    const email = document.getElementById("email")?.value.trim() || "";
    const password = document.getElementById("password")?.value || "";
    const confirmacion = document.getElementById("confirm-password")?.value || "";
    const terminos = document.getElementById("terms")?.checked ?? true;

    if (nombre === "" || email === "" || password === "" || confirmacion === "") {
        alert("Por favor, completa todos los campos obligatorios.");
        return false;
    }

    if (password.length < 6) {
        alert("La contraseña debe tener al menos 6 caracteres.");
        return false;
    }

    if (password !== confirmacion) {
        alert("Las contraseñas no coinciden. Revisa e inténtalo de nuevo.");
        return false;
    }

    if (!terminos) {
        alert("Debes aceptar el tratamiento de datos personales (Ley 1581) para continuar.");
        return false;
    }

    try {
        await registrarEnBackend({
            nombre: nombre,
            correo: email,
            contrasena: password,
            id_rol: 4
        });

        alert("¡Registro exitoso!");
        window.location.href = "inicioSesion.html";
    } catch (error) {
        alert(error.message || "Error de conexión con el servidor.");
    }

    return false;
}

/*
@ Autor: Jhon Esteban Garcia Florez
@ fecha: 11/09/2026
@ descripcion: Crear un icono de ojo para mostrar la contraseña o ocultarla.
*/
document.addEventListener("DOMContentLoaded", () => {
    const toggleButtons = document.querySelectorAll(".btn-toggle-password");

    toggleButtons.forEach(button => {
        button.addEventListener("click", () => {
            const targetId = button.getAttribute("data-target");
            const input = document.getElementById(targetId);
            if (!input) return;

            if (input.type === "password") {
                input.type = "text";
                button.innerHTML = '<i data-lucide="eye-off"></i>';
                button.setAttribute("aria-label", "Ocultar contraseña");
            } else {
                input.type = "password";
                button.innerHTML = '<i data-lucide="eye"></i>';
                button.setAttribute("aria-label", "Mostrar contraseña");
            }

            if (typeof lucide !== "undefined") {
                lucide.createIcons();
            }
        });
    });

    const formRegistro = document.getElementById("registroForm");
    const mensajeAlerta = document.getElementById("mensajeAlerta");

    function mostrarMensaje(texto, tipo) {
        if (!mensajeAlerta) return;
        mensajeAlerta.textContent = texto;
        mensajeAlerta.className = `alerta ${tipo}`;
    }

    if (formRegistro) {
        formRegistro.addEventListener("submit", async (e) => {
            e.preventDefault();

            const nombreCampo = document.getElementById("nombre")?.value.trim()
                || document.getElementById("usuario")?.value.trim()
                || "";
            const correoCampo = document.getElementById("email")?.value.trim()
                || document.getElementById("correo")?.value.trim()
                || "";
            const passwordCampo = document.getElementById("password")?.value || "";
            const confirmCampo = document.getElementById("confirm-password")?.value;

            if (!nombreCampo || !correoCampo || !passwordCampo) {
                mostrarMensaje("Por favor, completa todos los campos.", "error");
                return;
            }

            if (passwordCampo.length < 6) {
                mostrarMensaje("La contraseña debe tener al menos 6 caracteres.", "error");
                return;
            }

            if (typeof confirmCampo === "string" && passwordCampo !== confirmCampo) {
                mostrarMensaje("Las contraseñas no coinciden.", "error");
                return;
            }

            try {
                await registrarEnBackend({
                    nombre: nombreCampo,
                    correo: correoCampo,
                    contrasena: passwordCampo,
                    id_rol: 4
                });

                mostrarMensaje("¡Registro exitoso! Redirigiendo...", "exito");
                setTimeout(() => {
                    window.location.href = "inicioSesion.html";
                }, 1500);
            } catch (error) {
                mostrarMensaje(error.message || "Error al registrar usuario.", "error");
            }
        });
    }
});







