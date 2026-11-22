from pydantic import BaseModel, EmailStr, Field


# [CONEXIÓN FUTURA / ELIMINAR localStorage]:
# Validará el correo enviado desde la vista de recuperación de contraseña del frontend.
class PasswordResetRequest(BaseModel):
    correo: EmailStr


# [CONEXIÓN FUTURA / ELIMINAR localStorage]:
# Validará el código/token generado y la nueva contraseña enviada desde el frontend.
class PasswordResetConfirm(BaseModel):
    token_o_codigo: str
    nueva_contrasena: str = Field(..., min_length=6, description="Nueva contraseña de al menos 6 caracteres")


    