from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.auth import router as auth_router
from app.db.database import Base, engine

from app.api.auth import router as auth_router
from app.api.usuarios import router as usuarios_router

from app.api.fichas import router as fichas_router
from app.models.ficha import Ficha
# 1. Crear automáticamente las tablas en MySQL si aún no existen
Base.metadata.create_all(bind=engine)

# 2. Inicializar la aplicación FastAPI como API REST
app = FastAPI(
    title="A.L.I.C.I.A API",
    description="Asistente Local con Inteligencia Cognitiva e Interacción Académica",
    version="1.0.0",
)

# 3. Configurar CORS para permitir peticiones desde el frontend (Live Server / navegador)
# [CONEXIÓN FUTURA / ELIMINAR localStorage]:
# Esto permitirá que los fetch() de registro, login y recuperación desde tu frontend
# se comuniquen con http://127.0.0.1:8000 sin errores de bloqueo CORS.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 4. Registrar los routers de la API (/auth/registro, /auth/login, etc.)
app.include_router(auth_router)
app.include_router(usuarios_router)
app.include_router(fichas_router)

# 5. Ruta raíz de verificación de estado de la API
@app.get("/")
def estado_api():
    return {
        "estado": "activo",
        "mensaje": "Backend de A.L.I.C.I.A funcionando correctamente",
    }