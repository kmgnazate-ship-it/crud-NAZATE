from django.contrib.auth import get_user_model
from apps.cuentas.interfaces.repositorio_usuarios import RepositorioUsuarios
from apps.nucleo.persistencia import traducir_errores

Usuario = get_user_model()

class RepositorioUsuariosDjango(RepositorioUsuarios):
    def existe_username(self, username: str) -> bool:
        with traducir_errores():
            return Usuario.objects.filter(username__iexact=username).exists()

    def existe_email(self, email: str) -> bool:
        with traducir_errores():
            return Usuario.objects.filter(email__iexact=email).exists()

    def crear(self, username: str, email: str, password: str):
        with traducir_errores():
            return Usuario.objects.create_user(username=username, email=email, password=password)
