from rest_framework.permissions import BasePermission

class EsPropietario(BasePermission):
    def has_object_permission(self, request, view, obj):
        return obj.propietario_id == request.user.id
