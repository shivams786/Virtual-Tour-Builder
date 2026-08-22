from __future__ import annotations

from .models import Organization, OrganizationMember


def is_platform_admin(user) -> bool:
    return bool(
        user
        and user.is_authenticated
        and (getattr(user, "is_staff", False) or getattr(user, "is_superuser", False) or getattr(user, "role", "") == "admin")
    )


def active_membership(user, organization: Organization | None) -> OrganizationMember | None:
    if not user or not user.is_authenticated or not organization:
        return None
    return OrganizationMember.objects.filter(
        organization=organization,
        user=user,
        status=OrganizationMember.Status.ACTIVE,
    ).first()


def editable_organization_ids_for(user):
    if is_platform_admin(user):
        return Organization.objects.values("id")
    return OrganizationMember.objects.filter(
        user=user,
        status=OrganizationMember.Status.ACTIVE,
        role__in=[
            OrganizationMember.Role.OWNER,
            OrganizationMember.Role.ADMIN,
            OrganizationMember.Role.EDITOR,
        ],
    ).values("organization_id")


def visible_organization_ids_for(user):
    if is_platform_admin(user):
        return Organization.objects.values("id")
    return OrganizationMember.objects.filter(
        user=user,
        status=OrganizationMember.Status.ACTIVE,
    ).values("organization_id")


def managed_organization_ids_for(user):
    if is_platform_admin(user):
        return Organization.objects.values("id")
    return OrganizationMember.objects.filter(
        user=user,
        status=OrganizationMember.Status.ACTIVE,
        role__in=[OrganizationMember.Role.OWNER, OrganizationMember.Role.ADMIN],
    ).values("organization_id")


def user_can_view_organization(user, organization: Organization | None) -> bool:
    if is_platform_admin(user):
        return True
    return active_membership(user, organization) is not None


def user_can_manage_organization(user, organization: Organization | None) -> bool:
    if is_platform_admin(user):
        return True
    membership = active_membership(user, organization)
    return bool(membership and membership.can_manage)


def user_can_edit_tour(user, tour) -> bool:
    if is_platform_admin(user):
        return True
    if not user or not user.is_authenticated:
        return False
    if getattr(tour, "owner_id", None) == user.id:
        return True
    membership = active_membership(user, getattr(tour, "organization", None))
    return bool(membership and membership.can_edit)


def user_can_view_tour(user, tour) -> bool:
    if getattr(tour, "is_public", False):
        return True
    if is_platform_admin(user):
        return True
    if not user or not user.is_authenticated:
        return False
    if getattr(tour, "owner_id", None) == user.id:
        return True
    return active_membership(user, getattr(tour, "organization", None)) is not None
