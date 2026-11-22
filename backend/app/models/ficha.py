from sqlalchemy import Column, Enum, Integer, String
from app.db.database import Base


class Ficha(Base):
    __tablename__ = "fichas"

    id_ficha = Column(Integer, primary_key=True, autoincrement=True)
    numero_ficha = Column(String(50), nullable=False, unique=True)
    estado_ficha = Column(
        Enum("Activa", "Inactiva", "activa", "inactiva", name="estado_ficha_enum"),
        nullable=False,
        default="Activa",
    )
    jornada = Column(String(50), nullable=False)
    programa_formacion = Column(String(150), nullable=False)
    nombre_instructor = Column(String(150), nullable=False)




