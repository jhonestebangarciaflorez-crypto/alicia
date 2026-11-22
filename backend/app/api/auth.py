from datetime import datetime, timedelta
import random
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import generar_hash_contrasena, verificar_contrasena
from app.db.database import get_db
from app.models.recuperacion import RecuperacionContrasena
from app.models.usuario import Usuario
from app.schemas.recuperacion import PasswordResetConfirm, PasswordResetRequest
from app.schemas.usuario import LoginRequest, UsuarioCrear, UsuarioRespuesta

router = APIRouter(
    prefix="/auth",
    tags=["Autenticación"],
)


# 1. Endpoint para Registrar un Nuevo Usuario
# [CONEXIÓN FUTURA / ELIMINAR localStorage]:
# Aquí llegará el fetch("http://127.0.0.1:8000/auth/registro", { method: "POST", ... })
# desde el formulario de registro en JS, reemplazando el guardado en localStorage.
@router.post("/registro", response_model=UsuarioRespuesta, status_code=status.HTTP_201_CREATED)
def registrar_usuario(usuario_data: UsuarioCrear, db: Session = Depends(get_db)):
    usuario_existente = db.query(Usuario).filter(Usuario.correo == usuario_data.correo).first()
    if usuario_existente:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El correo electrónico ya está registrado en el sistema.",
        )

    contrasena_encriptada = generar_hash_contrasena(usuario_data.contrasena)

    nuevo_usuario = Usuario(
        nombre=usuario_data.nombre,
        apellidos=usuario_data.apellidos,
        correo=usuario_data.correo,
        contrasena=contrasena_encriptada,
        fecha_nacimiento=usuario_data.fecha_nacimiento,
        id_rol=usuario_data.id_rol,
    )

    db.add(nuevo_usuario)
    db.commit()
    db.refresh(nuevo_usuario)

    return nuevo_usuario


# 2. Endpoint para Iniciar Sesión
# [CONEXIÓN FUTURA / ELIMINAR localStorage]:
# Aquí llegará el fetch("http://127.0.0.1:8000/auth/login", { method: "POST", ... })
# desde el formulario de login en JS en lugar de validar credenciales en localStorage.
@router.post("/login")
def iniciar_sesion(credenciales: LoginRequest, db: Session = Depends(get_db)):
    usuario = db.query(Usuario).filter(Usuario.correo == credenciales.correo).first()

    if not usuario or not verificar_contrasena(credenciales.contrasena, usuario.contrasena):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Correo o contraseña incorrectos.",
        )

    if usuario.estado_cuenta != "Activo":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="La cuenta se encuentra inactiva.",
        )

    return {
        "mensaje": "Inicio de sesión exitoso",
        "usuario": {
            "id_usuario": usuario.id_usuario,
            "nombre": usuario.nombre,
            "correo": usuario.correo,
            "id_rol": usuario.id_rol,
        },
    }


# 3. Endpoint para Solicitar Código de Recuperación
# [CONEXIÓN FUTURA / ELIMINAR localStorage]:
# Se llamará desde la vista de recuperación en JS para generar y guardar el código
# de 6 dígitos en MySQL (tabla recuperacion_contrasena) en vez de simularlo en localStorage.
@router.post("/solicitar-recuperacion")
def solicitar_recuperacion(datos: PasswordResetRequest, db: Session = Depends(get_db)):
    usuario = db.query(Usuario).filter(Usuario.correo == datos.correo).first()
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="El correo electrónico no se encuentra registrado en el sistema.",
        )

    codigo_verificacion = "".join([str(random.randint(0, 9)) for _ in range(6)])
    token_recuperacion = f"token-{usuario.id_usuario}-{random.randint(1000, 9999)}"
    fecha_expiracion = datetime.utcnow() + timedelta(minutes=5)

    recuperacion_existente = (
        db.query(RecuperacionContrasena)
        .filter(RecuperacionContrasena.id_usuario == usuario.id_usuario)
        .first()
    )

    if recuperacion_existente:
        recuperacion_existente.token_recuperacion = token_recuperacion
        recuperacion_existente.codigo_verificacion = codigo_verificacion
        recuperacion_existente.fecha_expiracion = fecha_expiracion
        recuperacion_existente.correo = usuario.correo
    else:
        nueva_recuperacion = RecuperacionContrasena(
            id_usuario=usuario.id_usuario,
            correo=usuario.correo,
            token_recuperacion=token_recuperacion,
            codigo_verificacion=codigo_verificacion,
            fecha_expiracion=fecha_expiracion,
        )
        db.add(nueva_recuperacion)

    db.commit()

    return {
        "mensaje": "Se ha enviado un código de verificación a su correo electrónico.",
        "correo": usuario.correo,
        "codigo_verificacion_mock": codigo_verificacion,
        "token_recuperacion": token_recuperacion,
    }


# 4. Endpoint para Restablecer Contraseña con Código o Token
# [CONEXIÓN FUTURA / ELIMINAR localStorage]:
# Se llamará desde la vista de restablecimiento en JS para validar el código,
# hashear la nueva clave y actualizarla en MySQL.
@router.post("/restablecer-contrasena")
def restablecer_contrasena(datos: PasswordResetConfirm, db: Session = Depends(get_db)):
    recuperacion = (
        db.query(RecuperacionContrasena)
        .filter(
            (RecuperacionContrasena.token_recuperacion == datos.token_o_codigo)
            | (RecuperacionContrasena.codigo_verificacion == datos.token_o_codigo)
        )
        .first()
    )

    if not recuperacion:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El token o código de verificación es inválido.",
        )

    if recuperacion.fecha_expiracion and datetime.utcnow() > recuperacion.fecha_expiracion:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El código de recuperación ha expirado. Solicite uno nuevo.",
        )

    usuario = db.query(Usuario).filter(Usuario.id_usuario == recuperacion.id_usuario).first()
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado.",
        )

    # Guardamos el hash anterior antes de sobrescribirlo con la nueva contraseña hasheada
    contrasena_anterior_hash = usuario.contrasena
    nueva_contrasena_hash = generar_hash_contrasena(datos.nueva_contrasena)

    usuario.contrasena = nueva_contrasena_hash
    recuperacion.ultima_contrasena = contrasena_anterior_hash
    recuperacion.nueva_contrasena = nueva_contrasena_hash

    recuperacion.token_recuperacion = None
    recuperacion.codigo_verificacion = None
    recuperacion.fecha_expiracion = None

    db.commit()

    return {"mensaje": "Contraseña restablecida exitosamente."}