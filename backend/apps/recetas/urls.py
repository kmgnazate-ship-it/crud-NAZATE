from django.urls import path
from apps.recetas.controllers.receta_controller import (
    ControladorColeccionRecetas,
    ControladorFotoReceta,
    ControladorReceta,
)

urlpatterns = [
    path("", ControladorColeccionRecetas.as_view(), name="recetas-coleccion"),
    path("<uuid:receta_id>/", ControladorReceta.as_view(), name="recetas-detalle"),
    path("<uuid:receta_id>/foto/", ControladorFotoReceta.as_view(), name="recetas-foto"),
]
