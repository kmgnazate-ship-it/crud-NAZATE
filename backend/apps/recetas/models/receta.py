import os
import uuid
from django.conf import settings
from django.db import models

def ruta_foto(instancia, nombre_archivo):
    extension = os.path.splitext(nombre_archivo)[1].lower() or ".jpg"
    return f"recetas/{instancia.id}-{uuid.uuid4().hex[:8]}{extension}"

class Receta(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=True)
    propietario = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="recetas"
    )
    nombre = models.CharField(max_length=120)
    ingredientes = models.TextField()
    categoria = models.CharField(max_length=40)
    tiempo = models.CharField(max_length=40)
    latitud = models.FloatField(default=0.0)
    longitud = models.FloatField(default=0.0)
    foto = models.ImageField(upload_to=ruta_foto, null=True, blank=True)
    creado_en = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["nombre"]

    def __str__(self):
        return self.nombre
