from __future__ import annotations

from collections.abc import Iterable

from django.contrib.auth import get_user_model

from .models import ActivityEvent, AuditLog, Notification


def _actor_or_none(actor):
    if actor and getattr(actor, "is_authenticated", False):
        return actor
    return None


def _request_context(request):
    if not request:
        return {"ip_address": None, "user_agent": "", "request_id": ""}
    forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR", "")
    ip_address = forwarded_for.split(",")[0].strip() if forwarded_for else request.META.get("REMOTE_ADDR")
    return {
        "ip_address": ip_address or None,
        "user_agent": request.META.get("HTTP_USER_AGENT", "")[:255],
        "request_id": getattr(request, "request_id", ""),
    }


def record_event(
    *,
    action: str,
    actor=None,
    target=None,
    organization=None,
    tour=None,
    message: str = "",
    metadata: dict | None = None,
    request=None,
    notify_users: Iterable | None = None,
    notification_title: str = "",
    notification_body: str = "",
    notification_kind: str = Notification.Kind.INFO,
):
    metadata = metadata or {}
    actor = _actor_or_none(actor)
    target_type = target._meta.label if target is not None else ""
    target_id = str(target.pk) if target is not None and target.pk is not None else ""
    context = _request_context(request)

    audit = AuditLog.objects.create(
        actor=actor,
        organization=organization,
        tour=tour,
        action=action,
        target_type=target_type,
        target_id=target_id,
        metadata=metadata,
        **context,
    )
    activity = ActivityEvent.objects.create(
        actor=actor,
        organization=organization,
        tour=tour,
        verb=action,
        message=message or action.replace(".", " ").title(),
        target_type=target_type,
        target_id=target_id,
        metadata=metadata,
    )

    User = get_user_model()
    recipients = []
    for user in notify_users or []:
        if isinstance(user, User) and user.is_active and (not actor or user.pk != actor.pk):
            recipients.append(user)

    if recipients:
        Notification.objects.bulk_create(
            [
                Notification(
                    user=user,
                    organization=organization,
                    kind=notification_kind,
                    title=notification_title or activity.message,
                    body=notification_body,
                    metadata={"audit_log_id": str(audit.id), **metadata},
                )
                for user in recipients
            ]
        )

    return audit, activity
