from __future__ import annotations

from django.db.models import Count, Max, Q
from django.shortcuts import get_object_or_404
from rest_framework import decorators, permissions, response, status, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser

from .models import Hotspot, Scene, Tour
from .permissions import IsOwnerForUnsafeMethods
from .serializers import HotspotSerializer, SceneSerializer, TourSerializer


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

        if mine:
            if not user.is_authenticated:
                return qs.none()
            qs = qs.filter(owner=user)
        elif user.is_authenticated:
            qs = qs.filter(Q(status=Tour.Status.PUBLISHED, visibility=Tour.Visibility.PUBLIC) | Q(owner=user)).distinct()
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
        serializer.save(owner=self.request.user)

    @decorators.action(detail=True, methods=["post"])
    def publish(self, request, id=None):
        tour = self.get_object()
        self.check_object_permissions(request, tour)
        tour.publish()
        serializer = self.get_serializer(tour)
        return response.Response(serializer.data)

    @decorators.action(detail=True, methods=["post"])
    def unpublish(self, request, id=None):
        tour = self.get_object()
        self.check_object_permissions(request, tour)
        tour.unpublish()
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
        if user.is_authenticated:
            qs = qs.filter(Q(tour__status=Tour.Status.PUBLISHED, tour__visibility=Tour.Visibility.PUBLIC) | Q(tour__owner=user)).distinct()
        else:
            qs = qs.filter(tour__status=Tour.Status.PUBLISHED, tour__visibility=Tour.Visibility.PUBLIC)
        if tour_id:
            qs = qs.filter(tour_id=tour_id)
        return qs.order_by("order", "created_at")

    def perform_create(self, serializer):
        tour = serializer.validated_data["tour"]
        if tour.owner_id != self.request.user.id:
            self.permission_denied(self.request, "You can only add scenes to your own tours.")
        if "order" not in serializer.validated_data:
            next_order = (tour.scenes.aggregate(max_order=Max("order"))["max_order"] or -1) + 1
            serializer.save(order=next_order)
        else:
            serializer.save()

    def perform_update(self, serializer):
        old_file = self.get_object().panorama
        scene = serializer.save()
        new_file = scene.panorama
        if old_file and old_file != new_file:
            old_file.delete(save=False)

    def perform_destroy(self, instance):
        panorama = instance.panorama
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
        if user.is_authenticated:
            qs = qs.filter(Q(scene__tour__status=Tour.Status.PUBLISHED, scene__tour__visibility=Tour.Visibility.PUBLIC) | Q(scene__tour__owner=user)).distinct()
        else:
            qs = qs.filter(scene__tour__status=Tour.Status.PUBLISHED, scene__tour__visibility=Tour.Visibility.PUBLIC)
        if scene_id:
            qs = qs.filter(scene_id=scene_id)
        return qs.order_by("sort_order", "created_at")

    def perform_create(self, serializer):
        scene = serializer.validated_data["scene"]
        if scene.tour.owner_id != self.request.user.id:
            self.permission_denied(self.request, "You can only add hotspots to your own tours.")
        serializer.save()
