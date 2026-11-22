from typing import Optional
from pydantic import BaseModel, Field


class FichaBase(BaseModel):
    numero_ficha: str = Field(..., min_length=2, max_length=50)
    programa_formacion: str = Field(..., min_length=2, max_length=150)
    jornada: str = Field(..., min_length=2, max_length=50)
    nombre_instructor: str = Field(..., min_length=2, max_length=150)
    estado_ficha: str = Field(default="Activa", max_length=50)


class FichaCrear(FichaBase):
    pass


class FichaActualizar(BaseModel):
    numero_ficha: Optional[str] = Field(None, min_length=2, max_length=50)
    programa_formacion: Optional[str] = Field(None, min_length=2, max_length=150)
    jornada: Optional[str] = Field(None, min_length=2, max_length=50)
    nombre_instructor: Optional[str] = Field(None, min_length=2, max_length=150)
    estado_ficha: Optional[str] = Field(None, max_length=50)


class FichaRespuesta(FichaBase):
    id_ficha: int

    class Config:
        from_attributes = True