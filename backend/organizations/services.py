from __future__ import annotations

from django.db import transaction

from .models import Organization, OrganizationMember


def ensure_personal_organization(user) -> Organization | None:
    if not user or not user.is_authenticated:
        return None

    existing = (
        OrganizationMember.objects.select_related("organization")
        .filter(user=user, status=OrganizationMember.Status.ACTIVE)
        .order_by("created_at")
        .first()
    )
    if existing:
        return existing.organization

    prefix = user.full_name.strip() if getattr(user, "full_name", "") else user.email.split("@")[0]
    name = f"{prefix}'s Workspace"
    with transaction.atomic():
        organization = Organization.objects.create(name=name, owner=user, billing_email=user.email)
        OrganizationMember.objects.create(
            organization=organization,
            user=user,
            role=OrganizationMember.Role.OWNER,
            status=OrganizationMember.Status.ACTIVE,
        )
    return organization
