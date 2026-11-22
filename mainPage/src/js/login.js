/*
@ Autor: Jhon Esteban Garcia Florez
@ Descripcion: visibilidad de contraseña y lógica de autenticación conectada al backend FastAPI / MySQL.
*/

const API_URL = "http://127.0.0.1:8000";

const MAPA_ROLES = {
    1: "admin",
    2: "instructor",
    3: "aprendiz",
    4: "usuario"
};

function obtenerRutaPorRol(idRol, rolTexto) {
    // Soporta tanto el id_rol devuelto por el backend como un nombre de rol si llegara en texto
    if (typeof rolTexto === "string" && rolTexto.trim() !== "") {
        switch (rolTexto.toLowerCase()) {
            case "admin":
            case "administrador":
                return "../adminPage/admin.html";
            case "instructor":
                return "../instructorPage/instructor.html";
            case "aprendiz":
                return "../aprendizPage/aprendiz.html";
            case "usuario":
                return "../userPage/user.html";
        }
    }

    switch (Number(idRol)) {
        case 1:
            return "../adminPage/admin.html";
        case 2:
            return "../instructorPage/instructor.html";
        case 3:
            return "../aprendizPage/aprendiz.html";
        case 4:
        default:
            return "../userPage/user.html";
    }
}

document.addEventListener("DOMContentLoaded", () => {
    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

    const toggleButtons = document.querySelectorAll(".btn-toggle-password");

    toggleButtons.forEach(button => {
        button.addEventListener("click", () => {
            const targetId = button.getAttribute("data-target");
            const input = document.getElementById(targetId);

            if (input) {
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
            }
        });
    });

    const formLogin = document.getElementById("formLogin");

    if (formLogin) {
        formLogin.addEventListener("submit", async (e) => {
            e.preventDefault();

            const email = document.getElementById("email")?.value.trim() || "";
            const password = document.getElementById("password")?.value || "";

            if (!email || !password) {
                alert("Por favor, completa todos los campos.");
                return;
            }

            try {
                const response = await fetch(`${API_URL}/auth/login`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        correo: email,
                        contrasena: password
                    })
                });

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    alert(data.detail || "Correo o contraseña incorrectos.");
                    return;
                }

                const usuarioBase = data.usuario || {};
                const rolNormalizado =
                    (typeof usuarioBase.rol === "string" && usuarioBase.rol.trim() !== "")
                        ? usuarioBase.rol.toLowerCase()
                        : (MAPA_ROLES[Number(usuarioBase.id_rol)] || "usuario");

                const usuario = {
                    ...usuarioBase,
                    rol: rolNormalizado
                };

                const nombreUsuario = usuario.nombre || "Usuario";

                // Se guarda la sesión activa con id_rol y rol normalizado para compatibilidad con authGuard
                localStorage.setItem("usuarioActivo", JSON.stringify(usuario));

                alert(`¡Bienvenido/a, ${nombreUsuario}!`);

                const destino = obtenerRutaPorRol(usuario.id_rol, usuario.rol);
                window.location.href = destino;
            } catch (error) {
                alert("No se pudo conectar con el servidor. Verifica que FastAPI esté corriendo en http://127.0.0.1:8000.");
            }
        });
    }
});












