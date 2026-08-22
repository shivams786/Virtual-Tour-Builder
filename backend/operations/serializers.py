from rest_framework import serializers

from .models import ActivityEvent, AuditLog, Notification


class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.EmailField(source="actor.email", read_only=True)
    organization_name = serializers.CharField(source="organization.name", read_only=True)
    tour_title = serializers.CharField(source="tour.title", read_only=True)

    class Meta:
        model = AuditLog
        fields = (
            "id",
            "actor",
            "actor_email",
            "organization",
            "organization_name",
            "tour",
            "tour_title",
            "action",
            "target_type",
            "target_id",
            "metadata",
            "ip_address",
            "user_agent",
            "request_id",
            "created_at",
        )
        read_only_fields = fields


class ActivityEventSerializer(serializers.ModelSerializer):
    actor_email = serializers.EmailField(source="actor.email", read_only=True)
    organization_name = serializers.CharField(source="organization.name", read_only=True)
    tour_title = serializers.CharField(source="tour.title", read_only=True)

    class Meta:
        model = ActivityEvent
        fields = (
            "id",
            "actor",
            "actor_email",
            "organization",
            "organization_name",
            "tour",
            "tour_title",
            "verb",
            "message",
            "target_type",
            "target_id",
            "metadata",
            "created_at",
        )
        read_only_fields = fields


class NotificationSerializer(serializers.ModelSerializer):
    organization_name = serializers.CharField(source="organization.name", read_only=True)

    class Meta:
        model = Notification
        fields = (
            "id",
            "organization",
            "organization_name",
            "kind",
            "title",
            "body",
            "metadata",
            "is_read",
            "read_at",
            "created_at",
        )
        read_only_fields = fields
