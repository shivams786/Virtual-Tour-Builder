from rest_framework import permissions

from .models import Tour
from organizations.permissions import user_can_edit_tour, user_can_view_tour


class IsOwnerForUnsafeMethods(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            if hasattr(obj, "owner"):
                return user_can_view_tour(request.user, obj)
            tour = getattr(obj, "tour", None) or getattr(getattr(obj, "scene", None), "tour", None)
            return bool(tour and user_can_view_tour(request.user, tour))

        if not request.user or not request.user.is_authenticated:
            return False

        if hasattr(obj, "owner"):
            return user_can_edit_tour(request.user, obj)
        if hasattr(obj, "tour"):
            return user_can_edit_tour(request.user, obj.tour)
        if hasattr(obj, "scene"):
            return user_can_edit_tour(request.user, obj.scene.tour)
        return False


def visible_tour_filter(user):
    public_filter = {
        "status": Tour.Status.PUBLISHED,
        "visibility": Tour.Visibility.PUBLIC,
    }
    if user and user.is_authenticated:
        return public_filter, user.id
    return public_filter, None
