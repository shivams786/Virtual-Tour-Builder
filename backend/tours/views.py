from __future__ import annotations

from django.db.models import Count, Max, Q
from django.shortcuts import get_object_or_404
from rest_framework import decorators, permissions, response, status, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser

from .models import Hotspot, Scene, Tour
from .permissions import IsOwnerForUnsafeMethods
from .serializers import HotspotSerializer, SceneSerializer, TourSerializer
from operations.models import Notification
from operations.services import record_event
from organizations.permissions import user_can_edit_tour, visible_organization_ids_for


class OwnerWriteMixin:
    permission_classes = [IsOwnerForUnsafeMethods]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def permission_denied(self, request, message=None, code=None):
        super().permission_denied(request, message=message or "You do not have access to this tour item.", code=code)


class TourViewSet(OwnerWriteMixin, viewsets.ModelViewSet):
    serializer_class = TourSerializer
    lookup_field = "id"
    search_fields = ("title", "description", "category", "formatted_address", "scenes__title")
    ordering_fields = ("updated_at", "published_at", "title")

    def get_permissions(self):
        if self.action in {"create", "publish", "unpublish", "reorder_scenes"}:
            return [permissions.IsAuthenticated()]
        return super().get_permissions()

    def get_queryset(self):
        qs = (
            Tour.objects.select_related("owner")
            .prefetch_related("scenes__hotspots")
            .annotate(scene_count=Count("scenes", distinct=True))
        )
        user = self.request.user
        mine = self.request.query_params.get("mine") == "true"
        visible_org_ids = visible_organization_ids_for(user) if user.is_authenticated else []
        workspace_filter = Q(owner=user) | Q(organization_id__in=visible_org_ids) if user.is_authenticated else Q(pk__in=[])

        if mine:
            if not user.is_authenticated:
                return qs.none()
            qs = qs.filter(workspace_filter)
        elif user.is_authenticated:
            qs = qs.filter(Q(status=Tour.Status.PUBLISHED, visibility=Tour.Visibility.PUBLIC) | workspace_filter).distinct()
        else:
            qs = qs.filter(status=Tour.Status.PUBLISHED, visibility=Tour.Visibility.PUBLIC)

        status_filter = self.request.query_params.get("status")
        if status_filter and (mine or user.is_authenticated):
            qs = qs.filter(status=status_filter)

        category = self.request.query_params.get("category")
        if category:
            qs = qs.filter(category__iexact=category)

        query = self.request.query_params.get("search")
        if query:
            qs = qs.filter(
                Q(title__icontains=query)
                | Q(description__icontains=query)
                | Q(category__icontains=query)
                | Q(formatted_address__icontains=query)
                | Q(scenes__title__icontains=query)
            ).distinct()

        return qs.order_by("-updated_at")

    def perform_create(self, serializer):
        tour = serializer.save(owner=self.request.user)
        record_event(
            action="tour.created",
            actor=self.request.user,
            target=tour,
            organization=tour.organization,
            tour=tour,
            message=f"Created tour {tour.title}",
            request=self.request,
        )

    def perform_update(self, serializer):
        tour = serializer.save()
        record_event(
            action="tour.updated",
            actor=self.request.user,
            target=tour,
            organization=tour.organization,
            tour=tour,
            message=f"Updated tour {tour.title}",
            request=self.request,
        )

    def perform_destroy(self, instance):
        record_event(
            action="tour.deleted",
            actor=self.request.user,
            target=instance,
            organization=instance.organization,
            tour=instance,
            message=f"Deleted tour {instance.title}",
            request=self.request,
        )
        instance.delete()

    @decorators.action(detail=True, methods=["post"])
    def publish(self, request, id=None):
        tour = self.get_object()
        self.check_object_permissions(request, tour)
        tour.publish()
        record_event(
            action="tour.published",
            actor=request.user,
            target=tour,
            organization=tour.organization,
            tour=tour,
            message=f"Published tour {tour.title}",
            request=request,
            notify_users=[tour.owner],
            notification_title="Tour published",
            notification_body=f"{tour.title} is now live.",
            notification_kind=Notification.Kind.SUCCESS,
        )
        serializer = self.get_serializer(tour)
        return response.Response(serializer.data)

    @decorators.action(detail=True, methods=["post"])
    def unpublish(self, request, id=None):
        tour = self.get_object()
        self.check_object_permissions(request, tour)
        tour.unpublish()
        record_event(
            action="tour.unpublished",
            actor=request.user,
            target=tour,
            organization=tour.organization,
            tour=tour,
            message=f"Unpublished tour {tour.title}",
            request=request,
            notify_users=[tour.owner],
            notification_title="Tour returned to draft",
            notification_body=f"{tour.title} is no longer public.",
            notification_kind=Notification.Kind.WARNING,
        )
        serializer = self.get_serializer(tour)
        return response.Response(serializer.data)

    @decorators.action(detail=True, methods=["post"])
    def reorder_scenes(self, request, id=None):
        tour = self.get_object()
        self.check_object_permissions(request, tour)
        ordered_ids = request.data.get("scene_ids", [])
        scenes = {str(scene.id): scene for scene in tour.scenes.all()}
        if set(ordered_ids) != set(scenes.keys()):
            return response.Response(
                {"scene_ids": "Send every scene id for this tour exactly once."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        for index, scene_id in enumerate(ordered_ids):
            Scene.objects.filter(id=scene_id, tour=tour).update(order=index)
        record_event(
            action="tour.scenes_reordered",
            actor=request.user,
            target=tour,
            organization=tour.organization,
            tour=tour,
            message=f"Reordered scenes for {tour.title}",
            metadata={"scene_ids": ordered_ids},
            request=request,
        )
        serializer = self.get_serializer(tour)
        return response.Response(serializer.data)


class SceneViewSet(OwnerWriteMixin, viewsets.ModelViewSet):
    serializer_class = SceneSerializer
    lookup_field = "id"

    def get_permissions(self):
        if self.action in {"create", "upload_panorama"}:
            return [permissions.IsAuthenticated()]
        return super().get_permissions()

    def get_queryset(self):
        qs = Scene.objects.select_related("tour", "tour__owner").prefetch_related("hotspots")
        user = self.request.user
        tour_id = self.request.query_params.get("tour")
        visible_org_ids = visible_organization_ids_for(user) if user.is_authenticated else []
        workspace_filter = Q(tour__owner=user) | Q(tour__organization_id__in=visible_org_ids) if user.is_authenticated else Q(pk__in=[])
        if user.is_authenticated:
            qs = qs.filter(Q(tour__status=Tour.Status.PUBLISHED, tour__visibility=Tour.Visibility.PUBLIC) | workspace_filter).distinct()
        else:
            qs = qs.filter(tour__status=Tour.Status.PUBLISHED, tour__visibility=Tour.Visibility.PUBLIC)
        if tour_id:
            qs = qs.filter(tour_id=tour_id)
        return qs.order_by("order", "created_at")

    def perform_create(self, serializer):
        tour = serializer.validated_data["tour"]
        if not user_can_edit_tour(self.request.user, tour):
            self.permission_denied(self.request, "You can only add scenes to tours you can edit.")
        if "order" not in serializer.validated_data:
            next_order = (tour.scenes.aggregate(max_order=Max("order"))["max_order"] or -1) + 1
            scene = serializer.save(order=next_order)
        else:
            scene = serializer.save()
        record_event(
            action="scene.created",
            actor=self.request.user,
            target=scene,
            organization=tour.organization,
            tour=tour,
            message=f"Created scene {scene.title}",
            request=self.request,
        )

    def perform_update(self, serializer):
        old_file = self.get_object().panorama
        scene = serializer.save()
        new_file = scene.panorama
        if old_file and old_file != new_file:
            old_file.delete(save=False)
        record_event(
            action="scene.updated",
            actor=self.request.user,
            target=scene,
            organization=scene.tour.organization,
            tour=scene.tour,
            message=f"Updated scene {scene.title}",
            request=self.request,
        )

    def perform_destroy(self, instance):
        panorama = instance.panorama
        record_event(
            action="scene.deleted",
            actor=self.request.user,
            target=instance,
            organization=instance.tour.organization,
            tour=instance.tour,
            message=f"Deleted scene {instance.title}",
            request=self.request,
        )
        instance.delete()
        if panorama:
            panorama.delete(save=False)

    @decorators.action(detail=True, methods=["post"])
    def upload_panorama(self, request, id=None):
        scene = self.get_object()
        self.check_object_permissions(request, scene)
        serializer = self.get_serializer(scene, data={"panorama": request.data.get("panorama")}, partial=True)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        record_event(
            action="scene.panorama_uploaded",
            actor=request.user,
            target=scene,
            organization=scene.tour.organization,
            tour=scene.tour,
            message=f"Uploaded panorama for {scene.title}",
            request=request,
        )
        return response.Response(self.get_serializer(scene).data)


class HotspotViewSet(OwnerWriteMixin, viewsets.ModelViewSet):
    serializer_class = HotspotSerializer
    lookup_field = "id"

    def get_permissions(self):
        if self.action == "create":
            return [permissions.IsAuthenticated()]
        return super().get_permissions()

    def get_queryset(self):
        qs = Hotspot.objects.select_related("scene", "scene__tour", "target_scene")
        user = self.request.user
        scene_id = self.request.query_params.get("scene")
        visible_org_ids = visible_organization_ids_for(user) if user.is_authenticated else []
        workspace_filter = Q(scene__tour__owner=user) | Q(scene__tour__organization_id__in=visible_org_ids) if user.is_authenticated else Q(pk__in=[])
        if user.is_authenticated:
            qs = qs.filter(Q(scene__tour__status=Tour.Status.PUBLISHED, scene__tour__visibility=Tour.Visibility.PUBLIC) | workspace_filter).distinct()
        else:
            qs = qs.filter(scene__tour__status=Tour.Status.PUBLISHED, scene__tour__visibility=Tour.Visibility.PUBLIC)
        if scene_id:
            qs = qs.filter(scene_id=scene_id)
        return qs.order_by("sort_order", "created_at")

    def perform_create(self, serializer):
        scene = serializer.validated_data["scene"]
        if not user_can_edit_tour(self.request.user, scene.tour):
            self.permission_denied(self.request, "You can only add hotspots to tours you can edit.")
        hotspot = serializer.save()
        record_event(
            action="hotspot.created",
            actor=self.request.user,
            target=hotspot,
            organization=scene.tour.organization,
            tour=scene.tour,
            message=f"Created hotspot {hotspot.label}",
            request=self.request,
        )

    def perform_update(self, serializer):
        hotspot = serializer.save()
        record_event(
            action="hotspot.updated",
            actor=self.request.user,
            target=hotspot,
            organization=hotspot.scene.tour.organization,
            tour=hotspot.scene.tour,
            message=f"Updated hotspot {hotspot.label}",
            request=self.request,
        )

    def perform_destroy(self, instance):
        record_event(
            action="hotspot.deleted",
            actor=self.request.user,
            target=instance,
            organization=instance.scene.tour.organization,
            tour=instance.scene.tour,
            message=f"Deleted hotspot {instance.label}",
            request=self.request,
        )
        instance.delete()
