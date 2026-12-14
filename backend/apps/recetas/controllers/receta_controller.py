from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.generics import GenericAPIView
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from apps.recetas.contenedor import construir_servicio_recetas
from apps.recetas.permisos import EsPropietario
from apps.recetas.serializers.receta_serializer import FotoSerializer, RecetaSerializer

class ControladorBaseRecetas(GenericAPIView):
    permission_classes = [IsAuthenticated, EsPropietario]
    serializer_class = RecetaSerializer
    fabrica_servicio = staticmethod(construir_servicio_recetas)

    @property
    def servicio(self):
        return self.fabrica_servicio()

    def validar(self, parcial=False):
        serializador = self.get_serializer(data=self.request.data, partial=parcial)
        serializador.is_valid(raise_exception=True)
        return serializador.validated_data

    def obtener_receta(self, receta_id):
        receta = self.servicio.obtener(self.request.user, receta_id)
        self.check_object_permissions(self.request, receta)
        return receta

class ControladorColeccionRecetas(ControladorBaseRecetas):
    @extend_schema(
        parameters=[
            OpenApiParameter("search", OpenApiTypes.STR, description="Busca en nombre e ingredientes."),
            OpenApiParameter("categoria", OpenApiTypes.STR, description="Filtra por categoría."),
            OpenApiParameter("page", OpenApiTypes.INT, description="Número de página."),
        ],
        operation_id="recetas_listar",
        tags=["Recetas"],
    )
    def get(self, request):
        recetas = self.servicio.listar(
            request.user,
            texto=request.query_params.get("search"),
            categoria=request.query_params.get("categoria"),
        )
        pagina = self.paginate_queryset(recetas)
        datos = self.get_serializer(pagina, many=True).data
        return self.get_paginated_response(datos)

    @extend_schema(tags=["Recetas"])
    def post(self, request):
        receta = self.servicio.crear(request.user, self.validar())
        return Response(self.get_serializer(receta).data, status=status.HTTP_201_CREATED)

@extend_schema(tags=["Recetas"])
class ControladorReceta(ControladorBaseRecetas):
    def get(self, request, receta_id):
        return Response(self.get_serializer(self.obtener_receta(receta_id)).data)

    def put(self, request, receta_id):
        return self._actualizar(receta_id, parcial=False)

    def patch(self, request, receta_id):
        return self._actualizar(receta_id, parcial=True)

    def delete(self, request, receta_id):
        self.obtener_receta(receta_id)
        self.servicio.eliminar(request.user, receta_id)
        return Response(status=status.HTTP_204_NO_CONTENT)

    def _actualizar(self, receta_id, parcial):
        self.obtener_receta(receta_id)
        receta = self.servicio.actualizar(self.request.user, receta_id, self.validar(parcial))
        return Response(self.get_serializer(receta).data)

@extend_schema(request={"multipart/form-data": FotoSerializer}, responses=RecetaSerializer, tags=["Recetas"])
class ControladorFotoReceta(ControladorBaseRecetas):
    serializer_class = FotoSerializer
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, receta_id):
        self.obtener_receta(receta_id)
        archivo = self.validar()["foto"]
        receta = self.servicio.subir_foto(request.user, receta_id, archivo)
        return Response(RecetaSerializer(receta, context=self.get_serializer_context()).data)
