from apps.recetas.repositories.repositorio_django import RepositorioRecetasDjango
from apps.recetas.services.servicio_recetas import ServicioRecetas

def construir_servicio_recetas():
    return ServicioRecetas(RepositorioRecetasDjango())
