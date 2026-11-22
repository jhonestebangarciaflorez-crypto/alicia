import bcrypt

# 1. Convierte una contraseña en texto plano a un Hash seguro e irreversible
# [CONEXIÓN FUTURA / ELIMINAR localStorage]:
# Se invocará en el endpoint de registro (y restablecimiento de contraseña)
# cuando el frontend envíe la clave vía fetch(), para que nunca se guarde en
# texto plano ni dependa de datos en localStorage.
def generar_hash_contrasena(contrasena_plana: str) -> str:
    # Genera una sal (salt) aleatoria y calcula el hash
    sal = bcrypt.gensalt()
    contrasena_bytes = contrasena_plana.encode("utf-8")
    hash_bytes = bcrypt.hashpw(contrasena_bytes, sal)
    return hash_bytes.decode("utf-8")


# 2. Compara la contraseña que ingresa el usuario con el hash guardado en la BD
# [CONEXIÓN FUTURA / ELIMINAR localStorage]:
# Se invocará en el endpoint de inicio de sesión al validar las credenciales
# enviadas desde el formulario JS, en lugar de comparar claves en localStorage.
def verificar_contrasena(contrasena_plana: str, hash_almacenado: str) -> bool:
    contrasena_bytes = contrasena_plana.encode("utf-8")
    hash_bytes = hash_almacenado.encode("utf-8")
    return bcrypt.checkpw(contrasena_bytes, hash_bytes)