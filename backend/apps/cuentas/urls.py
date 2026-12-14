from django.urls import path
from apps.cuentas.controllers.cuentas_controller import (
    ControladorLogin,
    ControladorRefrescar,
    ControladorRegistro,
)

urlpatterns = [
    path("registro/", ControladorRegistro.as_view(), name="registro"),
    path("token/", ControladorLogin.as_view(), name="login"),
    path("token/refrescar/", ControladorRefrescar.as_view(), name="token-refrescar"),
]
