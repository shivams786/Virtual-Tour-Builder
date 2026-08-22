from __future__ import annotations

from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import decorators, permissions, response, views, viewsets

from organizations.models import Organization, OrganizationMember
from organizations.permissions import is_platform_admin, managed_organization_ids_for, visible_organization_ids_for
from tours.models import Hotspot, Scene, Tour

from .models import ActivityEvent, AuditLog, Notification
from .serializers import ActivityEventSerializer, AuditLogSerializer, NotificationSerializer


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AuditLogSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = "id"

    def get_queryset(self):
        user = self.request.user
        queryset = AuditLog.objects.select_related("actor", "organization", "tour")
        if is_platform_admin(user):
            return queryset
        return queryset.filter(Q(actor=user) | Q(organization_id__in=managed_organization_ids_for(user))).distinct()


class ActivityEventViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ActivityEventSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = "id"

    def get_queryset(self):
        user = self.request.user
        queryset = ActivityEvent.objects.select_related("actor", "organization", "tour")
        if is_platform_admin(user):
            return queryset
        return queryset.filter(Q(actor=user) | Q(organization_id__in=visible_organization_ids_for(user))).distinct()


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = "id"

    def get_queryset(self):
        return Notification.objects.select_related("organization").filter(user=self.request.user)

    @decorators.action(detail=True, methods=["post"])
    def mark_read(self, request, id=None):
        notification = self.get_object()
        notification.is_read = True
        notification.read_at = timezone.now()
        notification.save(update_fields=["is_read", "read_at"])
        return response.Response(self.get_serializer(notification).data)

    @decorators.action(detail=False, methods=["post"])
    def mark_all_read(self, request):
        now = timezone.now()
        count = self.get_queryset().filter(is_read=False).update(is_read=True, read_at=now)
        return response.Response({"updated": count})


class AnalyticsSummaryView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        if is_platform_admin(user):
            tours = Tour.objects.all()
            organizations = Organization.objects.all()
        else:
            visible_org_ids = visible_organization_ids_for(user)
            tours = Tour.objects.filter(Q(owner=user) | Q(organization_id__in=visible_org_ids)).distinct()
            organizations = Organization.objects.filter(id__in=visible_org_ids).distinct()

        tour_ids = tours.values("id")
        status_counts = {item["status"]: item["total"] for item in tours.values("status").annotate(total=Count("id"))}
        top_categories = [
            {"category": item["category"] or "Uncategorized", "total": item["total"]}
            for item in tours.values("category").annotate(total=Count("id")).order_by("-total", "category")[:5]
        ]
        recent_activity = ActivityEvent.objects.filter(
            Q(actor=user) | Q(organization_id__in=visible_organization_ids_for(user))
        ).select_related("actor", "organization", "tour")[:8]
        role_counts = {
            item["role"]: item["total"]
            for item in OrganizationMember.objects.filter(organization_id__in=organizations.values("id"), status=OrganizationMember.Status.ACTIVE)
            .values("role")
            .annotate(total=Count("id"))
        }

        return response.Response(
            {
                "tour_count": tours.count(),
                "published_tour_count": status_counts.get(Tour.Status.PUBLISHED, 0),
                "draft_tour_count": status_counts.get(Tour.Status.DRAFT, 0),
                "scene_count": Scene.objects.filter(tour_id__in=tour_ids).count(),
                "hotspot_count": Hotspot.objects.filter(scene__tour_id__in=tour_ids).count(),
                "organization_count": organizations.count(),
                "unread_notification_count": Notification.objects.filter(user=user, is_read=False).count(),
                "top_categories": top_categories,
                "member_role_counts": role_counts,
                "recent_activity": ActivityEventSerializer(recent_activity, many=True).data,
            }
        )
