from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.generics import GenericAPIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from apps.cuentas.contenedor import construir_servicio_cuentas
from apps.cuentas.serializers.cuentas_serializer import RegistroSerializer, UsuarioSerializer

class ControladorRegistro(GenericAPIView):
    serializer_class = RegistroSerializer
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "registro"
    fabrica_servicio = staticmethod(construir_servicio_cuentas)

    @extend_schema(responses={201: UsuarioSerializer}, tags=["Cuentas"])
    def post(self, request):
        serializador = self.get_serializer(data=request.data)
        serializador.is_valid(raise_exception=True)
        usuario = self.fabrica_servicio().registrar(**serializador.validated_data)
        return Response(UsuarioSerializer(usuario).data, status=status.HTTP_201_CREATED)

@extend_schema(tags=["Cuentas"])
class ControladorLogin(TokenObtainPairView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

@extend_schema(tags=["Cuentas"])
class ControladorRefrescar(TokenRefreshView):
    permission_classes = [AllowAny]
