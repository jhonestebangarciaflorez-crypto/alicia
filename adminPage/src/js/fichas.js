/*
@ Descripcion: Lógica limpia para la gestión de fichas conectada a FastAPI / MySQL.
*/

const API_URL_FICHAS = "http://127.0.0.1:8000";

async function crearFichaEnBackend(payload) {
    const response = await fetch(`${API_URL_FICHAS}/fichas`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || "No se pudo registrar la ficha.");
    }

    return data;
}

async function obtenerFichasDesdeBackend() {
    const response = await fetch(`${API_URL_FICHAS}/fichas`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json"
        }
    });

    const data = await response.json().catch(() => ([]));

    if (!response.ok) {
        throw new Error(data.detail || "No se pudieron cargar las fichas desde la base de datos.");
    }

    return Array.isArray(data) ? data : [];
}

async function actualizarFichaEnBackend(idFicha, payload) {
    const response = await fetch(`${API_URL_FICHAS}/fichas/${idFicha}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || "No se pudo actualizar la ficha.");
    }

    return data;
}

async function eliminarFichaEnBackend(idFicha) {
    const response = await fetch(`${API_URL_FICHAS}/fichas/${idFicha}`, {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json"
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.detail || "No se pudo eliminar la ficha.");
    }

    return data;
}

document.addEventListener("DOMContentLoaded", () => {
    const btnAbrirModal = document.getElementById("btnAbrirModalFicha");
    const modalFicha = document.getElementById("modalNuevaFicha");
    const cerrarModalBtn = document.getElementById("cerrarModalFichaBtn");
    const cancelarModalBtn = document.getElementById("cancelarModalFichaBtn");
    const formCrearFicha = document.getElementById("formCrearFicha");

    const modalEditarFicha = document.getElementById("modalEditarFicha");
    const cerrarModalEditarFichaBtn = document.getElementById("cerrarModalEditarFichaBtn");
    const cancelarModalEditarFichaBtn = document.getElementById("cancelarModalEditarFichaBtn");
    const formEditarFicha = document.getElementById("formEditarFicha");

    const contenedorFichas = document.getElementById("contenedorFichas");
    const contadorFichasActivas = document.getElementById("contadorFichasActivas");

    let fichasCache = [];
    let fichaEditandoId = null;

    const cerrarModal = () => {
        if (modalFicha) modalFicha.style.display = "none";
        if (formCrearFicha) formCrearFicha.reset();
    };

    const cerrarModalEditar = () => {
        fichaEditandoId = null;
        if (modalEditarFicha) modalEditarFicha.style.display = "none";
        if (formEditarFicha) formEditarFicha.reset();
    };

    if (btnAbrirModal && modalFicha) {
        btnAbrirModal.addEventListener("click", () => {
            modalFicha.style.display = "flex";
        });
    }

    if (cerrarModalBtn) cerrarModalBtn.addEventListener("click", cerrarModal);
    if (cancelarModalBtn) cancelarModalBtn.addEventListener("click", cerrarModal);

    if (cerrarModalEditarFichaBtn) cerrarModalEditarFichaBtn.addEventListener("click", cerrarModalEditar);
    if (cancelarModalEditarFichaBtn) cancelarModalEditarFichaBtn.addEventListener("click", cerrarModalEditar);

    function renderizarFichas(fichas) {
        if (!contenedorFichas) return;

        const activas = fichas.filter(f => String(f.estado_ficha || "").toLowerCase() === "activa").length;
        if (contadorFichasActivas) {
            contadorFichasActivas.textContent = `${activas} fichas activas`;
        }

        if (fichas.length === 0) {
            contenedorFichas.innerHTML = `
                <div class="col-12">
                    <div class="card border-0 shadow-sm rounded-4 p-4 text-center text-muted">
                        No hay fichas registradas en la base de datos todavía.
                    </div>
                </div>
            `;
            return;
        }

        let htmlTarjetas = "";

        fichas.forEach((ficha) => {
            const estadoTexto = ficha.estado_ficha || "Activa";
            const esActiva = estadoTexto.toLowerCase() === "activa";
            const badgeClass = esActiva
                ? "bg-success bg-opacity-10 text-success"
                : "bg-secondary bg-opacity-10 text-secondary";
            const instructorTexto = ficha.nombre_instructor || "Sin asignar";

            htmlTarjetas += `
                <div class="col-lg-6">
                    <div class="card border-0 shadow-sm rounded-4 p-4">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <div>
                                <div class="d-flex align-items-center gap-2 mb-1">
                                    <h5 class="fw-bold mb-0">${ficha.numero_ficha}</h5>
                                    <span class="badge ${badgeClass} px-2 py-1 rounded-pill small">${estadoTexto}</span>
                                </div>
                                <p class="text-secondary small mb-1">${ficha.programa_formacion}</p>
                                <p class="text-muted small mb-1">Instructor: ${instructorTexto}</p>
                                <p class="text-muted small mb-0">Jornada: ${ficha.jornada}</p>
                            </div>
                            <div class="d-flex gap-2">
                                <button type="button" class="btn btn-sm btn-light text-secondary border-0 p-1 rounded-2 btn-editar-ficha" data-id="${ficha.id_ficha}" title="Editar ficha">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7d8da1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>
                                </button>
                                <button type="button" class="btn btn-sm btn-light text-danger border-0 p-1 rounded-2 btn-eliminar-ficha" data-id="${ficha.id_ficha}" title="Eliminar ficha">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#FF4D4D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M9 3h6v2H9z"/>
                                        <path d="M3 6h18"/>
                                        <path d="M5 6l1 14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-14"/>
                                        <line x1="10" y1="11" x2="10" y2="17"/>
                                        <line x1="14" y1="11" x2="14" y2="17"/>
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });

        contenedorFichas.innerHTML = htmlTarjetas;
    }

    async function cargarFichas() {
        if (!contenedorFichas) return;

        contenedorFichas.innerHTML = `
            <div class="col-12">
                <div class="card border-0 shadow-sm rounded-4 p-4 text-center text-muted">
                    Cargando fichas desde la base de datos...
                </div>
            </div>
        `;

        try {
            fichasCache = await obtenerFichasDesdeBackend();
            renderizarFichas(fichasCache);
        } catch (error) {
            contenedorFichas.innerHTML = `
                <div class="col-12">
                    <div class="card border-0 shadow-sm rounded-4 p-4 text-center text-danger">
                        ${error.message || "Error al cargar las fichas."}
                    </div>
                </div>
            `;
        }
    }

    if (formCrearFicha) {
        formCrearFicha.addEventListener("submit", async (e) => {
            e.preventDefault();

            const numeroFicha = document.getElementById("codigoFicha")?.value.trim().toUpperCase() || "";
            const programaFormacion = document.getElementById("nombrePrograma")?.value.trim() || "";
            const nombreInstructor = document.getElementById("nombreProfesor")?.value.trim() || "";
            const jornada = document.getElementById("jornadaFicha")?.value.trim() || "";
            const estadoFicha = document.getElementById("estadoFicha")?.value || "Activa";
            const btnSubmit = formCrearFicha.querySelector('button[type="submit"]');

            if (!numeroFicha || !programaFormacion || !nombreInstructor || !jornada) {
                alert("Por favor, completa todos los campos de la ficha.");
                return;
            }

            const payload = {
                numero_ficha: numeroFicha,
                programa_formacion: programaFormacion,
                nombre_instructor: nombreInstructor,
                jornada,
                estado_ficha: estadoFicha
            };

            if (btnSubmit) btnSubmit.disabled = true;

            try {
                await crearFichaEnBackend(payload);
                alert("¡Ficha registrada exitosamente en la base de datos!");
                cerrarModal();
                await cargarFichas();
            } catch (error) {
                alert(error.message || "Error de conexión al registrar la ficha.");
            } finally {
                if (btnSubmit) btnSubmit.disabled = false;
            }
        });
    }

    if (formEditarFicha) {
        formEditarFicha.addEventListener("submit", async (e) => {
            e.preventDefault();

            const inputEditIdVal = document.getElementById("editIndexFicha")?.value;
            const idFicha = Number(fichaEditandoId ?? inputEditIdVal);
            const numeroFicha = document.getElementById("editCodigoFicha")?.value.trim().toUpperCase() || "";
            const programaFormacion = document.getElementById("editNombrePrograma")?.value.trim() || "";
            const nombreInstructor = document.getElementById("editNombreProfesor")?.value.trim() || "";
            const jornada = document.getElementById("editJornadaFicha")?.value.trim() || "";
            const estadoFicha = document.getElementById("editEstadoFicha")?.value || "Activa";
            const btnSubmit = formEditarFicha.querySelector('button[type="submit"]');

            if (!idFicha || Number.isNaN(idFicha)) {
                alert("Error interno: no se detectó el ID de la ficha.");
                return;
            }

            if (!numeroFicha || !programaFormacion || !nombreInstructor || !jornada) {
                alert("Por favor, completa todos los campos obligatorios.");
                return;
            }

            const payload = {
                numero_ficha: numeroFicha,
                programa_formacion: programaFormacion,
                nombre_instructor: nombreInstructor,
                jornada,
                estado_ficha: estadoFicha
            };

            if (btnSubmit) btnSubmit.disabled = true;

            try {
                await actualizarFichaEnBackend(idFicha, payload);
                alert("¡Ficha actualizada exitosamente en la base de datos!");
                cerrarModalEditar();
                await cargarFichas();
            } catch (error) {
                alert(error.message || "Error al actualizar la ficha.");
            } finally {
                if (btnSubmit) btnSubmit.disabled = false;
            }
        });
    }

    if (contenedorFichas) {
        contenedorFichas.addEventListener("click", async (e) => {
            const btnEditar = e.target.closest(".btn-editar-ficha");
            if (btnEditar && modalEditarFicha) {
                const idFicha = Number(btnEditar.getAttribute("data-id"));
                const ficha = fichasCache.find(f => Number(f.id_ficha) === idFicha);

                if (ficha) {
                    fichaEditandoId = Number(ficha.id_ficha);

                    const hiddenId = document.getElementById("editIndexFicha");
                    if (hiddenId) hiddenId.value = String(ficha.id_ficha);

                    document.getElementById("editCodigoFicha").value = ficha.numero_ficha || "";
                    document.getElementById("editNombrePrograma").value = ficha.programa_formacion || "";

                    const inputInstructor = document.getElementById("editNombreProfesor");
                    if (inputInstructor) {
                        inputInstructor.value = ficha.nombre_instructor || "";
                    }

                    const selectJornada = document.getElementById("editJornadaFicha");
                    if (selectJornada) {
                        selectJornada.value = ficha.jornada || "Mañana";
                    }

                    const selectEstado = document.getElementById("editEstadoFicha");
                    if (selectEstado) {
                        const esCerrada = String(ficha.estado_ficha || "").toLowerCase() === "cerrada";
                        selectEstado.value = esCerrada ? "cerrada" : "activa";
                    }

                    modalEditarFicha.style.display = "flex";
                }
                return;
            }

            const btnEliminar = e.target.closest(".btn-eliminar-ficha");
            if (btnEliminar) {
                const idFicha = Number(btnEliminar.getAttribute("data-id"));
                const ficha = fichasCache.find(f => Number(f.id_ficha) === idFicha);
                const codigoTexto = ficha ? ficha.numero_ficha : `ID ${idFicha}`;

                if (confirm(`¿Deseas eliminar la ficha ${codigoTexto}?`)) {
                    try {
                        await eliminarFichaEnBackend(idFicha);
                        alert("Ficha eliminada correctamente de la base de datos.");
                        await cargarFichas();
                    } catch (error) {
                        alert(error.message || "Error al eliminar la ficha.");
                    }
                }
            }
        });
    }

    cargarFichas();
});





