from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework.schemas import get_schema_view

from tours.views import HotspotViewSet, SceneViewSet, TourViewSet

router = DefaultRouter()
router.register("tours", TourViewSet, basename="tour")
router.register("scenes", SceneViewSet, basename="scene")
router.register("hotspots", HotspotViewSet, basename="hotspot")

schema_view = get_schema_view(
    title="Virtual Tour Builder API",
    description="REST endpoints for creators to build and publish 360-degree tours.",
    version="1.0.0",
)

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/", include(router.urls)),
    path("api/schema/", schema_view, name="api-schema"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
