from django.contrib import admin

from .models import Hotspot, Scene, Tour


class SceneInline(admin.TabularInline):
    model = Scene
    extra = 0
    fields = ("title", "order", "panorama", "initial_yaw", "initial_pitch", "initial_fov")


@admin.register(Tour)
class TourAdmin(admin.ModelAdmin):
    list_display = ("title", "organization", "owner", "status", "visibility", "category", "updated_at")
    list_filter = ("status", "visibility", "category")
    search_fields = ("title", "description", "formatted_address", "owner__email", "organization__name")
    prepopulated_fields = {"slug": ("title",)}
    inlines = [SceneInline]


@admin.register(Scene)
class SceneAdmin(admin.ModelAdmin):
    list_display = ("title", "tour", "order", "updated_at")
    list_filter = ("tour__status",)
    search_fields = ("title", "description", "tour__title")


@admin.register(Hotspot)
class HotspotAdmin(admin.ModelAdmin):
    list_display = ("label", "kind", "scene", "target_scene", "yaw", "pitch")
    list_filter = ("kind",)
    search_fields = ("label", "body", "scene__title", "scene__tour__title")
