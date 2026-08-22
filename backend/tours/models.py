from __future__ import annotations

from pathlib import Path
import uuid

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q
from django.utils import timezone
from django.utils.text import slugify


def panorama_upload_path(instance: "Scene", filename: str) -> str:
    extension = Path(filename).suffix.lower() or ".jpg"
    owner_id = instance.tour.owner_id if instance.tour_id else "unassigned"
    return f"panoramas/{owner_id}/{uuid.uuid4()}{extension}"


class Tour(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"

    class Visibility(models.TextChoices):
        PUBLIC = "public", "Public"
        UNLISTED = "unlisted", "Unlisted"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="tours")
    organization = models.ForeignKey("organizations.Organization", on_delete=models.CASCADE, related_name="tours", blank=True, null=True)
    title = models.CharField(max_length=140)
    slug = models.SlugField(max_length=160, unique=True, blank=True)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=80, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    visibility = models.CharField(max_length=20, choices=Visibility.choices, default=Visibility.PUBLIC)
    cover_image = models.ImageField(upload_to="tour-covers/", blank=True, null=True)
    location_lat = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    location_lng = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    formatted_address = models.CharField(max_length=255, blank=True)
    published_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=["status", "visibility"]),
            models.Index(fields=["organization", "status", "-updated_at"]),
            models.Index(fields=["owner", "-updated_at"]),
            models.Index(fields=["category"]),
            models.Index(fields=["slug"]),
        ]
        ordering = ["-updated_at"]

    def __str__(self) -> str:
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.title)[:140] or "tour"
            slug = base_slug
            suffix = 1
            while Tour.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                suffix += 1
                slug = f"{base_slug}-{suffix}"
            self.slug = slug
        super().save(*args, **kwargs)

    @property
    def is_public(self) -> bool:
        return self.status == self.Status.PUBLISHED and self.visibility == self.Visibility.PUBLIC

    def publish(self):
        if not self.scenes.filter(panorama__isnull=False).exclude(panorama="").exists():
            raise ValidationError("Add at least one scene with a validated panorama before publishing.")
        self.status = self.Status.PUBLISHED
        self.published_at = timezone.now()
        self.save(update_fields=["status", "published_at", "updated_at"])

    def unpublish(self):
        self.status = self.Status.DRAFT
        self.published_at = None
        self.save(update_fields=["status", "published_at", "updated_at"])


class Scene(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tour = models.ForeignKey(Tour, on_delete=models.CASCADE, related_name="scenes")
    title = models.CharField(max_length=140)
    description = models.TextField(blank=True)
    panorama = models.ImageField(upload_to=panorama_upload_path, blank=True, null=True)
    order = models.PositiveIntegerField(default=0)
    initial_yaw = models.FloatField(default=0)
    initial_pitch = models.FloatField(default=0)
    initial_fov = models.FloatField(default=90)
    location_lat = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    location_lng = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    formatted_address = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=["tour", "order"]),
            models.Index(fields=["tour", "title"]),
        ]
        ordering = ["order", "created_at"]
        constraints = [
            models.CheckConstraint(check=Q(initial_pitch__gte=-90) & Q(initial_pitch__lte=90), name="scene_initial_pitch_range"),
            models.CheckConstraint(check=Q(initial_fov__gte=30) & Q(initial_fov__lte=120), name="scene_initial_fov_range"),
        ]

    def __str__(self) -> str:
        return f"{self.tour.title}: {self.title}"


class Hotspot(models.Model):
    class Kind(models.TextChoices):
        NAVIGATION = "navigation", "Navigation"
        INFORMATION = "information", "Information"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    scene = models.ForeignKey(Scene, on_delete=models.CASCADE, related_name="hotspots")
    kind = models.CharField(max_length=20, choices=Kind.choices)
    label = models.CharField(max_length=120)
    yaw = models.FloatField()
    pitch = models.FloatField()
    target_scene = models.ForeignKey(Scene, on_delete=models.CASCADE, related_name="incoming_hotspots", blank=True, null=True)
    body = models.TextField(blank=True)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=["scene", "sort_order"]),
            models.Index(fields=["target_scene"]),
        ]
        ordering = ["sort_order", "created_at"]
        constraints = [
            models.CheckConstraint(check=Q(yaw__gte=-180) & Q(yaw__lte=180), name="hotspot_yaw_range"),
            models.CheckConstraint(check=Q(pitch__gte=-90) & Q(pitch__lte=90), name="hotspot_pitch_range"),
        ]

    def __str__(self) -> str:
        return f"{self.label} ({self.kind})"

    def clean(self):
        if self.kind == self.Kind.NAVIGATION and not self.target_scene_id:
            raise ValidationError("Navigation hotspots need a target scene.")
        if self.target_scene_id and self.scene_id and self.target_scene.tour_id != self.scene.tour_id:
            raise ValidationError("Hotspots cannot link scenes from different tours.")
        if self.kind == self.Kind.INFORMATION and self.target_scene_id:
            raise ValidationError("Information hotspots should not have a target scene.")
