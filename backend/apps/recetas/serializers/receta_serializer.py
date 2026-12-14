from django.conf import settings
from rest_framework import serializers
from apps.recetas.models import Receta

TIPOS_FOTO_PERMITIDOS = ("image/jpeg", "image/png")

class CoordenadaSerializer(serializers.Serializer):
    latitud = serializers.FloatField(min_value=-90, max_value=90, default=0.0)
    longitud = serializers.FloatField(min_value=-180, max_value=180, default=0.0)

class RecetaSerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(required=False)
    coordenada = CoordenadaSerializer(source="*", required=False)
    foto = serializers.ImageField(read_only=True)

    class Meta:
        model = Receta
        fields = [
            "id",
            "nombre",
            "ingredientes",
            "categoria",
            "tiempo",
            "coordenada",
            "foto",
            "actualizado_en",
        ]
        read_only_fields = ["actualizado_en"]

class FotoSerializer(serializers.Serializer):
    foto = serializers.ImageField()

    def validate_foto(self, archivo):
        if archivo.size > settings.FOTO_MAX_BYTES:
            limite_mb = settings.FOTO_MAX_BYTES // (1024 * 1024)
            raise serializers.ValidationError(f"La foto no puede superar {limite_mb} MB.")
        if getattr(archivo, "content_type", None) not in TIPOS_FOTO_PERMITIDOS:
            raise serializers.ValidationError("Solo se aceptan fotos JPG o PNG.")
        return archivo
