from rest_framework import permissions

from .models import Tour


class IsOwnerForUnsafeMethods(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            if hasattr(obj, "owner"):
                return obj.owner_id == getattr(request.user, "id", None) or obj.is_public
            tour = getattr(obj, "tour", None) or getattr(getattr(obj, "scene", None), "tour", None)
            return tour and (tour.owner_id == getattr(request.user, "id", None) or tour.is_public)

        if not request.user or not request.user.is_authenticated:
            return False

        if hasattr(obj, "owner"):
            return obj.owner_id == request.user.id
        if hasattr(obj, "tour"):
            return obj.tour.owner_id == request.user.id
        if hasattr(obj, "scene"):
            return obj.scene.tour.owner_id == request.user.id
        return False


def visible_tour_filter(user):
    public_filter = {
        "status": Tour.Status.PUBLISHED,
        "visibility": Tour.Visibility.PUBLIC,
    }
    if user and user.is_authenticated:
        return public_filter, user.id
    return public_filter, None
