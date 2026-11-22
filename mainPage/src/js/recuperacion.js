/*
@ Autor: Jhon Esteban Garcia Florez
@ Descripcion: Flujo de recuperación y restablecimiento de contraseña conectado a FastAPI / MySQL (sin localStorage).
*/

const API_URL = "http://127.0.0.1:8000";
// Tiempo en segundos para que el usuario alcance a copiar el código mientras no hay API de correo
const SEGUNDOS_ANTES_DE_REDIRIGIR = 10;

document.addEventListener("DOMContentLoaded", () => {
    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

    const formRecuperar = document.getElementById("form-recuperar");
    const formRestablecer = document.getElementById("form-restablecer");
    const mensajeRespuesta = document.getElementById("mensaje-respuesta");

    function mostrarAlerta(html, tipo = "info") {
        if (!mensajeRespuesta) return;
        mensajeRespuesta.className = `alerta ${tipo}`;
        mensajeRespuesta.innerHTML = html;
        if (typeof lucide !== "undefined") {
            lucide.createIcons();
        }
    }

    // --- VISTA 1: recuperarContrasena.html ---
    if (formRecuperar) {
        formRecuperar.addEventListener("submit", async (e) => {
            e.preventDefault();

            const correo = document.getElementById("correo")?.value.trim() || "";
            const btnSubmit = formRecuperar.querySelector('button[type="submit"]');

            if (!correo) {
                mostrarAlerta("Por favor, ingresa tu correo electrónico.", "error");
                return;
            }

            if (btnSubmit) btnSubmit.disabled = true;
            mostrarAlerta("Generando código de verificación...", "info");

            try {
                const response = await fetch(`${API_URL}/auth/solicitar-recuperacion`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ correo })
                });

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    mostrarAlerta(data.detail || "No se pudo solicitar la recuperación.", "error");
                    if (btnSubmit) btnSubmit.disabled = false;
                    return;
                }

                const codigo = data.codigo_verificacion_mock || data.token_recuperacion || "";
                let segundosRestantes = SEGUNDOS_ANTES_DE_REDIRIGIR;

                // [FUTURO - API GMAIL / SMTP]: Cuando envíes el código por correo,
                // podrás ocultar este recuadro de código en pantalla y reducir o quitar la espera.
                const renderizarCajaCodigo = () => {
                    mostrarAlerta(`
                        <div style="padding: 12px; border-radius: 8px; border: 1px solid #4b5563; background: rgba(255,255,255,0.04);">
                            <p style="margin: 0 0 8px 0;"><strong>Código temporal:</strong></p>
                            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                                <input id="codigo-generado-box" type="text" readonly value="${codigo}"
                                    style="flex: 1; padding: 8px; font-weight: bold; letter-spacing: 2px; border-radius: 6px; border: 1px solid #6b7280;">
                                <button type="button" id="btn-copiar-codigo"
                                    style="padding: 8px 12px; cursor: pointer; border-radius: 6px; border: none;">
                                    Copiar
                                </button>
                            </div>
                            <p id="contador-redireccion" style="margin: 0; font-size: 0.9rem;">
                                Cópialo ahora. Serás redirigido a restablecer contraseña en <strong>${segundosRestantes}</strong>s...
                            </p>
                            <p style="margin: 6px 0 0 0; font-size: 0.85rem;">
                                <a href="./restablecerContrasena.html">Ir ahora mismo</a>
                            </p>
                        </div>
                    `, "exito");

                    const btnCopiar = document.getElementById("btn-copiar-codigo");
                    const cajaCodigo = document.getElementById("codigo-generado-box");
                    if (btnCopiar && cajaCodigo) {
                        btnCopiar.addEventListener("click", async () => {
                            try {
                                await navigator.clipboard.writeText(cajaCodigo.value);
                                btnCopiar.textContent = "¡Copiado!";
                            } catch {
                                cajaCodigo.select();
                                document.execCommand("copy");
                                btnCopiar.textContent = "¡Copiado!";
                            }
                        });
                    }
                };

                renderizarCajaCodigo();

                const intervalo = setInterval(() => {
                    segundosRestantes -= 1;
                    const contadorEl = document.getElementById("contador-redireccion");
                    if (contadorEl) {
                        contadorEl.innerHTML = `Cópialo ahora. Serás redirigido a restablecer contraseña en <strong>${Math.max(segundosRestantes, 0)}</strong>s...`;
                    }

                    if (segundosRestantes <= 0) {
                        clearInterval(intervalo);
                        window.location.href = "./restablecerContrasena.html";
                    }
                }, 1000);
            } catch (error) {
                mostrarAlerta("No se pudo conectar con el servidor en http://127.0.0.1:8000.", "error");
                if (btnSubmit) btnSubmit.disabled = false;
            }
        });
    }

    // --- VISTA 2: restablecerContrasena.html ---
    if (formRestablecer) {
        formRestablecer.addEventListener("submit", async (e) => {
            e.preventDefault();

            const tokenOCodigo = document.getElementById("codigo")?.value.trim() || "";
            const nuevaContrasena = document.getElementById("nueva_contrasena")?.value || "";
            const btnSubmit = formRestablecer.querySelector('button[type="submit"]');

            if (!tokenOCodigo || !nuevaContrasena) {
                mostrarAlerta("Por favor, ingresa el código y tu nueva contraseña.", "error");
                return;
            }

            if (nuevaContrasena.length < 6) {
                mostrarAlerta("La nueva contraseña debe tener al menos 6 caracteres.", "error");
                return;
            }

            if (btnSubmit) btnSubmit.disabled = true;
            mostrarAlerta("Actualizando contraseña...", "info");

            try {
                const response = await fetch(`${API_URL}/auth/restablecer-contrasena`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        token_o_codigo: tokenOCodigo,
                        nueva_contrasena: nuevaContrasena
                    })
                });

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    mostrarAlerta(data.detail || "No se pudo restablecer la contraseña.", "error");
                    if (btnSubmit) btnSubmit.disabled = false;
                    return;
                }

                mostrarAlerta("¡Contraseña restablecida exitosamente! Redirigiendo al inicio de sesión...", "exito");

                setTimeout(() => {
                    window.location.href = "./inicioSesion.html";
                }, 1500);
            } catch (error) {
                mostrarAlerta("No se pudo conectar con el servidor en http://127.0.0.1:8000.", "error");
                if (btnSubmit) btnSubmit.disabled = false;
            }
        });
    }
});



