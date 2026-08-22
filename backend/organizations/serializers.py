from __future__ import annotations

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Count
from rest_framework import serializers

from .models import Organization, OrganizationMember


class OrganizationSerializer(serializers.ModelSerializer):
    owner_email = serializers.EmailField(source="owner.email", read_only=True)
    member_count = serializers.IntegerField(read_only=True)
    tour_count = serializers.IntegerField(read_only=True)
    my_role = serializers.SerializerMethodField()

    class Meta:
        model = Organization
        fields = (
            "id",
            "name",
            "slug",
            "owner_email",
            "plan",
            "status",
            "billing_email",
            "member_count",
            "tour_count",
            "my_role",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "slug", "owner_email", "member_count", "tour_count", "my_role", "created_at", "updated_at")

    def get_my_role(self, obj):
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return None
        membership = obj.memberships.filter(user=user, status=OrganizationMember.Status.ACTIVE).first()
        if membership:
            return membership.role
        if getattr(user, "role", "") == "admin" or user.is_staff or user.is_superuser:
            return "admin"
        return None

    @transaction.atomic
    def create(self, validated_data):
        request = self.context["request"]
        organization = Organization.objects.create(owner=request.user, **validated_data)
        OrganizationMember.objects.create(
            organization=organization,
            user=request.user,
            role=OrganizationMember.Role.OWNER,
            status=OrganizationMember.Status.ACTIVE,
        )
        return Organization.objects.annotate(
            member_count=Count("memberships", distinct=True),
            tour_count=Count("tours", distinct=True),
        ).get(pk=organization.pk)


class OrganizationMemberSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(queryset=get_user_model().objects.all())
    user_email = serializers.EmailField(source="user.email", read_only=True)
    user_full_name = serializers.CharField(source="user.full_name", read_only=True)
    organization_name = serializers.CharField(source="organization.name", read_only=True)

    class Meta:
        model = OrganizationMember
        fields = (
            "id",
            "organization",
            "organization_name",
            "user",
            "user_email",
            "user_full_name",
            "invited_email",
            "role",
            "status",
            "joined_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "organization_name", "user_email", "user_full_name", "joined_at", "created_at", "updated_at")

    def validate(self, attrs):
        organization = attrs.get("organization") or getattr(self.instance, "organization", None)
        user = attrs.get("user") or getattr(self.instance, "user", None)
        if organization and user:
            duplicate = OrganizationMember.objects.filter(organization=organization, user=user)
            if self.instance:
                duplicate = duplicate.exclude(pk=self.instance.pk)
            if duplicate.exists():
                raise serializers.ValidationError({"user": "This user is already a member of the organization."})
        return attrs
