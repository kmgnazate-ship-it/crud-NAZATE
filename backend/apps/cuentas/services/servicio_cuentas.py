from types import SimpleNamespace
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from apps.cuentas.interfaces.repositorio_usuarios import RepositorioUsuarios
from apps.nucleo.excepciones import ErrorValidacion

class ServicioCuentas:
    def __init__(self, repositorio: RepositorioUsuarios, validar_contrasena=validate_password):
        self._repositorio = repositorio
        self._validar_contrasena = validar_contrasena

    def registrar(self, username, email, password):
        errores = {}
        if self._repositorio.existe_username(username):
            errores["username"] = ["Ya existe un usuario con ese nombre."]
        if self._repositorio.existe_email(email):
            errores["email"] = ["Ya existe un usuario con ese correo."]

        usuario_en_construccion = SimpleNamespace(
            username=username, email=email, first_name="", last_name=""
        )
        try:
            self._validar_contrasena(password, usuario_en_construccion)
        except ValidationError as error:
            errores["password"] = list(error.messages)

        if errores:
            raise ErrorValidacion(errores)

        return self._repositorio.crear(username, email, password)
