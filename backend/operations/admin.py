from django.contrib import admin

from .models import ActivityEvent, AuditLog, Notification


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ("action", "actor", "organization", "target_type", "created_at")
    list_filter = ("action", "target_type", "created_at")
    search_fields = ("action", "actor__email", "organization__name", "target_id", "request_id")
    readonly_fields = ("created_at",)


@admin.register(ActivityEvent)
class ActivityEventAdmin(admin.ModelAdmin):
    list_display = ("verb", "actor", "organization", "tour", "created_at")
    list_filter = ("verb", "created_at")
    search_fields = ("message", "actor__email", "organization__name", "tour__title")
    readonly_fields = ("created_at",)


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "organization", "kind", "is_read", "created_at")
    list_filter = ("kind", "is_read", "created_at")
    search_fields = ("title", "body", "user__email", "organization__name")
    readonly_fields = ("created_at", "read_at")
