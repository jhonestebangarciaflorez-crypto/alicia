from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.usuario import Usuario
from app.schemas.usuario import UsuarioActualizar, UsuarioRespuesta

from pydantic import BaseModel, Field
from app.core.security import generar_hash_contrasena, verificar_contrasena

router = APIRouter(
    prefix="/usuarios",
    tags=["Usuarios"],
)



@router.get("/count")
def contar_usuarios(db: Session = Depends(get_db)):
    total = db.query(func.count(Usuario.id_usuario)).scalar() or 0
    return {"total_usuarios": total}

@router.get("", response_model=list[UsuarioRespuesta])
def listar_usuarios(db: Session = Depends(get_db)):
    usuarios = db.query(Usuario).order_by(Usuario.id_usuario.desc()).all()
    return usuarios


@router.put("/{id_usuario}", response_model=UsuarioRespuesta)
def actualizar_usuario(
    id_usuario: int,
    datos: UsuarioActualizar,
    db: Session = Depends(get_db),
):
    usuario = db.query(Usuario).filter(Usuario.id_usuario == id_usuario).first()
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado.",
        )

    if datos.correo is not None and datos.correo != usuario.correo:
        correo_en_uso = (
            db.query(Usuario)
            .filter(Usuario.correo == datos.correo, Usuario.id_usuario != id_usuario)
            .first()
        )
        if correo_en_uso:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El correo electrónico ya está registrado por otro usuario.",
            )
        usuario.correo = datos.correo

    if datos.nombre is not None:
        usuario.nombre = datos.nombre

    if datos.apellidos is not None:
        usuario.apellidos = datos.apellidos

    if datos.id_rol is not None:
        usuario.id_rol = datos.id_rol

    if datos.estado_cuenta is not None:
        estado_normalizado = datos.estado_cuenta.capitalize()
        if estado_normalizado not in ("Activo", "Inactivo"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Estado de cuenta inválido. Use 'Activo' o 'Inactivo'.",
            )
        usuario.estado_cuenta = estado_normalizado

    db.commit()
    db.refresh(usuario)
    return usuario


@router.delete("/{id_usuario}")
def eliminar_usuario(id_usuario: int, db: Session = Depends(get_db)):
    usuario = db.query(Usuario).filter(Usuario.id_usuario == id_usuario).first()
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado.",
        )

    db.delete(usuario)
    db.commit()
    return {"mensaje": "Usuario eliminado correctamente."}



class CambiarPasswordRequest(BaseModel):
    contrasena_actual: str = Field(..., min_length=1)
    nueva_contrasena: str = Field(..., min_length=4)


@router.put("/{id_usuario}/cambiar-password")
def cambiar_password_usuario(
    id_usuario: int,
    datos: CambiarPasswordRequest,
    db: Session = Depends(get_db),
):
    usuario = db.query(Usuario).filter(Usuario.id_usuario == id_usuario).first()
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado.",
        )

    if not verificar_contrasena(datos.contrasena_actual, usuario.contrasena):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La contraseña actual ingresada es incorrecta.",
        )

    if datos.contrasena_actual == datos.nueva_contrasena:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La nueva contraseña debe ser diferente a la actual.",
        )

    usuario.contrasena = generar_hash_contrasena(datos.nueva_contrasena)
    db.commit()

    return {"mensaje": "Contraseña actualizada exitosamente."}