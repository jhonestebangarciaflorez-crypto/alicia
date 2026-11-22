from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.ficha import Ficha
from app.schemas.ficha import FichaActualizar, FichaCrear, FichaRespuesta

router = APIRouter(
    prefix="/fichas",
    tags=["Fichas"],
)


def normalizar_estado_ficha(estado: str | None) -> str:
    if not estado:
        return "Activa"
    valor = estado.strip().lower()
    if valor in ("cerrada", "inactiva"):
        return "Cerrada"
    return "Activa"


@router.post("", response_model=FichaRespuesta, status_code=status.HTTP_201_CREATED)
def crear_ficha(ficha_data: FichaCrear, db: Session = Depends(get_db)):
    numero_limpio = ficha_data.numero_ficha.strip().upper()

    ficha_existente = db.query(Ficha).filter(Ficha.numero_ficha == numero_limpio).first()
    if ficha_existente:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ya existe una ficha registrada con ese número.",
        )

    nueva_ficha = Ficha(
        numero_ficha=numero_limpio,
        programa_formacion=ficha_data.programa_formacion.strip(),
        jornada=ficha_data.jornada.strip(),
        nombre_instructor=ficha_data.nombre_instructor.strip(),
        estado_ficha=normalizar_estado_ficha(ficha_data.estado_ficha),
    )

    db.add(nueva_ficha)
    db.commit()
    db.refresh(nueva_ficha)

    return nueva_ficha


@router.get("", response_model=list[FichaRespuesta])
def listar_fichas(db: Session = Depends(get_db)):
    fichas = db.query(Ficha).order_by(Ficha.id_ficha.desc()).all()
    return fichas


@router.put("/{id_ficha}", response_model=FichaRespuesta)
def actualizar_ficha(
    id_ficha: int,
    ficha_data: FichaActualizar,
    db: Session = Depends(get_db),
):
    ficha = db.query(Ficha).filter(Ficha.id_ficha == id_ficha).first()
    if not ficha:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Ficha no encontrada.",
        )

    if ficha_data.numero_ficha is not None:
        numero_limpio = ficha_data.numero_ficha.strip().upper()
        if numero_limpio != ficha.numero_ficha:
            duplicada = (
                db.query(Ficha)
                .filter(Ficha.numero_ficha == numero_limpio, Ficha.id_ficha != id_ficha)
                .first()
            )
            if duplicada:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Ya existe otra ficha registrada con ese número.",
                )
            ficha.numero_ficha = numero_limpio

    if ficha_data.programa_formacion is not None:
        ficha.programa_formacion = ficha_data.programa_formacion.strip()

    if ficha_data.jornada is not None:
        ficha.jornada = ficha_data.jornada.strip()

    if ficha_data.nombre_instructor is not None:
        ficha.nombre_instructor = ficha_data.nombre_instructor.strip()

    if ficha_data.estado_ficha is not None:
        ficha.estado_ficha = normalizar_estado_ficha(ficha_data.estado_ficha)

    db.commit()
    db.refresh(ficha)
    return ficha


@router.delete("/{id_ficha}")
def eliminar_ficha(id_ficha: int, db: Session = Depends(get_db)):
    ficha = db.query(Ficha).filter(Ficha.id_ficha == id_ficha).first()
    if not ficha:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Ficha no encontrada.",
        )

    db.delete(ficha)
    db.commit()
    return {"mensaje": "Ficha eliminada correctamente."}


