from contextlib import contextmanager
from django.db import Error as ErrorBaseDatos
from apps.nucleo.excepciones import ErrorPersistencia

@contextmanager
def traducir_errores():
    try:
        yield
    except (ErrorBaseDatos, OSError) as error:
        raise ErrorPersistencia() from error
