from apps.cuentas.repositories.repositorio_django import RepositorioUsuariosDjango
from apps.cuentas.services.servicio_cuentas import ServicioCuentas

def construir_servicio_cuentas():
    return ServicioCuentas(RepositorioUsuariosDjango())
