class ErrorAplicacion(Exception):
    mensaje = "Ocurrió un error."
    def __init__(self, mensaje=None):
        super().__init__(mensaje or self.mensaje)

class ErrorValidacion(ErrorAplicacion):
    def __init__(self, campos):
        super().__init__("Datos no válidos.")
        self.campos = campos

class NoEncontrado(ErrorAplicacion):
    mensaje = "El recurso solicitado no existe."

class Conflicto(ErrorAplicacion):
    mensaje = "La operación entra en conflicto con un dato existente."

class ErrorPersistencia(ErrorAplicacion):
    mensaje = "No fue posible acceder a la base de datos."
