from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from django.views.generic import RedirectView
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.cuentas.urls")),
    path("api/recetas/", include("apps.recetas.urls")),
    path("api/api/auth/", include("apps.cuentas.urls")),
    path("api/api/recetas/", include("apps.recetas.urls")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
    path("", RedirectView.as_view(url="/api/docs/")),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)