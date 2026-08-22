from __future__ import annotations

from io import BytesIO
from typing import Any

from django.conf import settings
from django.core.files.uploadedfile import UploadedFile
from django.db import transaction
from PIL import Image, UnidentifiedImageError
from rest_framework import serializers

from .models import Hotspot, Scene, Tour
from organizations.models import Organization, OrganizationMember
from organizations.permissions import user_can_edit_tour
from organizations.services import ensure_personal_organization


def absolute_media_url(request, field) -> str | None:
    if not field:
        return None
    try:
        url = field.url
    except ValueError:
        return None
    return request.build_absolute_uri(url) if request else url


def validate_panorama_image(file: UploadedFile):
    max_bytes = settings.PANORAMA_MAX_UPLOAD_MB * 1024 * 1024
    if file.size > max_bytes:
        raise serializers.ValidationError(f"Panorama uploads are limited to {settings.PANORAMA_MAX_UPLOAD_MB} MB.")

    header = file.read()
    file.seek(0)

    try:
        image = Image.open(BytesIO(header))
        image.verify()
    except (UnidentifiedImageError, OSError):
        raise serializers.ValidationError("Upload a readable JPEG or WebP panorama.")

    file.seek(0)
    image = Image.open(file)
    width, height = image.size
    file.seek(0)

    if image.format not in {"JPEG", "WEBP"}:
        raise serializers.ValidationError("Only JPEG and WebP panoramas are supported.")
    if width < settings.PANORAMA_MIN_WIDTH or height < settings.PANORAMA_MIN_HEIGHT:
        raise serializers.ValidationError(
            f"Panoramas should be at least {settings.PANORAMA_MIN_WIDTH}x{settings.PANORAMA_MIN_HEIGHT} pixels."
        )
    ratio = width / height
    if not 1.85 <= ratio <= 2.15:
        raise serializers.ValidationError("Use an equirectangular panorama close to a 2:1 aspect ratio.")


class HotspotSerializer(serializers.ModelSerializer):
    target_scene_title = serializers.CharField(source="target_scene.title", read_only=True)

    class Meta:
        model = Hotspot
        fields = (
            "id",
            "scene",
            "kind",
            "label",
            "yaw",
            "pitch",
            "target_scene",
            "target_scene_title",
            "body",
            "sort_order",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at", "target_scene_title")

    def validate(self, attrs: dict[str, Any]):
        scene = attrs.get("scene") or getattr(self.instance, "scene", None)
        kind = attrs.get("kind") or getattr(self.instance, "kind", None)
        target_scene = attrs.get("target_scene", getattr(self.instance, "target_scene", None))

        if scene is None:
            raise serializers.ValidationError({"scene": "Choose the scene that will show this hotspot."})
        if kind == Hotspot.Kind.NAVIGATION and target_scene is None:
            raise serializers.ValidationError({"target_scene": "Choose where this navigation hotspot should lead."})
        if kind == Hotspot.Kind.INFORMATION and target_scene is not None:
            raise serializers.ValidationError({"target_scene": "Information hotspots do not use a target scene."})
        if target_scene is not None and target_scene.tour_id != scene.tour_id:
            raise serializers.ValidationError({"target_scene": "Target scene must belong to the same tour."})
        return attrs

    def create(self, validated_data):
        hotspot = super().create(validated_data)
        hotspot.full_clean()
        return hotspot

    def update(self, instance, validated_data):
        hotspot = super().update(instance, validated_data)
        hotspot.full_clean()
        return hotspot


class SceneSerializer(serializers.ModelSerializer):
    hotspots = HotspotSerializer(many=True, read_only=True)
    panorama_url = serializers.SerializerMethodField()

    class Meta:
        model = Scene
        fields = (
            "id",
            "tour",
            "title",
            "description",
            "panorama",
            "panorama_url",
            "order",
            "initial_yaw",
            "initial_pitch",
            "initial_fov",
            "location_lat",
            "location_lng",
            "formatted_address",
            "hotspots",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "panorama_url", "hotspots", "created_at", "updated_at")
        extra_kwargs = {"panorama": {"write_only": True, "required": False, "allow_null": True}}

    def get_panorama_url(self, obj):
        return absolute_media_url(self.context.get("request"), obj.panorama)

    def validate_panorama(self, value):
        if value:
            validate_panorama_image(value)
        return value

    def validate(self, attrs):
        tour = attrs.get("tour") or getattr(self.instance, "tour", None)
        request = self.context.get("request")
        if request and request.user.is_authenticated and tour and not user_can_edit_tour(request.user, tour):
            raise serializers.ValidationError({"tour": "You can only manage scenes for your own tours."})
        return attrs


class TourSerializer(serializers.ModelSerializer):
    organization = serializers.PrimaryKeyRelatedField(queryset=Organization.objects.none(), required=False, allow_null=True)
    organization_name = serializers.CharField(source="organization.name", read_only=True)
    owner_email = serializers.EmailField(source="owner.email", read_only=True)
    scenes = SceneSerializer(many=True, read_only=True)
    cover_image_url = serializers.SerializerMethodField()
    scene_count = serializers.IntegerField(read_only=True)
    can_edit = serializers.SerializerMethodField()

    class Meta:
        model = Tour
        fields = (
            "id",
            "organization",
            "organization_name",
            "owner_email",
            "title",
            "slug",
            "description",
            "category",
            "status",
            "visibility",
            "cover_image",
            "cover_image_url",
            "location_lat",
            "location_lng",
            "formatted_address",
            "published_at",
            "scene_count",
            "can_edit",
            "scenes",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "organization_name",
            "owner_email",
            "slug",
            "published_at",
            "scene_count",
            "can_edit",
            "scenes",
            "created_at",
            "updated_at",
        )
        extra_kwargs = {"cover_image": {"write_only": True, "required": False, "allow_null": True}}

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user and user.is_authenticated:
            fields["organization"].queryset = Organization.objects.filter(
                memberships__user=user,
                memberships__status=OrganizationMember.Status.ACTIVE,
                memberships__role__in=[
                    OrganizationMember.Role.OWNER,
                    OrganizationMember.Role.ADMIN,
                    OrganizationMember.Role.EDITOR,
                ],
            ).distinct()
        return fields

    def get_cover_image_url(self, obj):
        return absolute_media_url(self.context.get("request"), obj.cover_image)

    def get_can_edit(self, obj):
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and user_can_edit_tour(request.user, obj))

    def validate_status(self, value):
        if self.instance and value == Tour.Status.PUBLISHED:
            self.instance.publish()
            return self.instance.status
        return value

    @transaction.atomic
    def create(self, validated_data):
        request = self.context["request"]
        validated_data.pop("owner", None)
        if not validated_data.get("organization"):
            validated_data["organization"] = ensure_personal_organization(request.user)
        return Tour.objects.create(owner=request.user, **validated_data)
