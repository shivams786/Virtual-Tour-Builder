from __future__ import annotations

from django.db.models import Count, Q
from rest_framework import decorators, permissions, response, status, viewsets

from operations.services import record_event

from .models import Organization, OrganizationMember
from .permissions import (
    is_platform_admin,
    user_can_manage_organization,
    user_can_view_organization,
    visible_organization_ids_for,
)
from .serializers import OrganizationMemberSerializer, OrganizationSerializer


class OrganizationViewSet(viewsets.ModelViewSet):
    serializer_class = OrganizationSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = "id"
    http_method_names = ["get", "post", "put", "patch", "head", "options"]

    def get_queryset(self):
        user = self.request.user
        queryset = Organization.objects.select_related("owner").annotate(
            member_count=Count("memberships", distinct=True),
            tour_count=Count("tours", distinct=True),
        )
        if is_platform_admin(user):
            return queryset.order_by("name")
        return queryset.filter(Q(owner=user) | Q(id__in=visible_organization_ids_for(user))).distinct().order_by("name")

    def perform_create(self, serializer):
        organization = serializer.save()
        record_event(
            action="organization.created",
            actor=self.request.user,
            target=organization,
            organization=organization,
            message=f"Created workspace {organization.name}",
            request=self.request,
        )

    def perform_update(self, serializer):
        if not user_can_manage_organization(self.request.user, self.get_object()):
            self.permission_denied(self.request, "Only organization owners and admins can update workspace settings.")
        organization = serializer.save()
        record_event(
            action="organization.updated",
            actor=self.request.user,
            target=organization,
            organization=organization,
            message=f"Updated workspace {organization.name}",
            request=self.request,
        )

    @decorators.action(detail=True, methods=["get"])
    def members(self, request, id=None):
        organization = self.get_object()
        if not user_can_view_organization(request.user, organization):
            self.permission_denied(request, "You do not have access to this organization.")
        memberships = organization.memberships.select_related("user", "organization").order_by("role", "user__email")
        return response.Response(OrganizationMemberSerializer(memberships, many=True, context={"request": request}).data)


class OrganizationMemberViewSet(viewsets.ModelViewSet):
    serializer_class = OrganizationMemberSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = "id"

    def get_queryset(self):
        user = self.request.user
        queryset = OrganizationMember.objects.select_related("organization", "user")
        if is_platform_admin(user):
            return queryset
        return queryset.filter(organization_id__in=visible_organization_ids_for(user))

    def perform_create(self, serializer):
        organization = serializer.validated_data["organization"]
        if not user_can_manage_organization(self.request.user, organization):
            self.permission_denied(self.request, "Only organization owners and admins can add members.")
        membership = serializer.save()
        record_event(
            action="member.added",
            actor=self.request.user,
            target=membership,
            organization=membership.organization,
            message=f"Added {membership.user.email} to {membership.organization.name}",
            request=self.request,
        )

    def perform_update(self, serializer):
        if not user_can_manage_organization(self.request.user, self.get_object().organization):
            self.permission_denied(self.request, "Only organization owners and admins can update members.")
        membership = serializer.save()
        record_event(
            action="member.updated",
            actor=self.request.user,
            target=membership,
            organization=membership.organization,
            message=f"Updated {membership.user.email} in {membership.organization.name}",
            request=self.request,
        )

    def destroy(self, request, *args, **kwargs):
        membership = self.get_object()
        if not user_can_manage_organization(request.user, membership.organization):
            self.permission_denied(request, "Only organization owners and admins can remove members.")
        if membership.role == OrganizationMember.Role.OWNER and membership.organization.owner_id == membership.user_id:
            return response.Response(
                {"detail": "Transfer organization ownership before removing the owner membership."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        record_event(
            action="member.removed",
            actor=request.user,
            target=membership,
            organization=membership.organization,
            message=f"Removed {membership.user.email} from {membership.organization.name}",
            request=request,
        )
        return super().destroy(request, *args, **kwargs)
