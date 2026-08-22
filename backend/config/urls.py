from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework.schemas import get_schema_view

from operations.views import ActivityEventViewSet, AnalyticsSummaryView, AuditLogViewSet, NotificationViewSet
from organizations.views import OrganizationMemberViewSet, OrganizationViewSet
from tours.views import HotspotViewSet, SceneViewSet, TourViewSet

router = DefaultRouter()
router.register("tours", TourViewSet, basename="tour")
router.register("scenes", SceneViewSet, basename="scene")
router.register("hotspots", HotspotViewSet, basename="hotspot")
router.register("organizations", OrganizationViewSet, basename="organization")
router.register("memberships", OrganizationMemberViewSet, basename="membership")
router.register("audit-logs", AuditLogViewSet, basename="audit-log")
router.register("activity", ActivityEventViewSet, basename="activity")
router.register("notifications", NotificationViewSet, basename="notification")

schema_view = get_schema_view(
    title="Virtual Tour Builder API",
    description="REST endpoints for creators to build and publish 360-degree tours.",
    version="1.1.0",
)

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/v1/auth/", include("accounts.urls")),
    path("api/analytics/summary/", AnalyticsSummaryView.as_view(), name="analytics-summary"),
    path("api/v1/analytics/summary/", AnalyticsSummaryView.as_view(), name="analytics-summary-v1"),
    path("api/", include(router.urls)),
    path("api/v1/", include(router.urls)),
    path("api/schema/", schema_view, name="api-schema"),
    path("api/v1/schema/", schema_view, name="api-schema-v1"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
