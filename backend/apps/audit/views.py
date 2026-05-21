"""
Views Audit - Logs traçabilité (lecture seule)
URLs: /api/v1/audit/
"""

from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import AuditLog
from .serializers import AuditLogSerializer
from apps.users.permissions import IsSuperAdmin, IsDG, IsDirecteur


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Logs d'audit - Lecture seule
    - Super Admin / DG: Tous les logs
    - Directeur: Logs de son campus
    """
    queryset = AuditLog.objects.all()
    serializer_class = AuditLogSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['action', 'modele', 'utilisateur']
    search_fields = ['modele', 'objet_id', 'description', 'utilisateur__matricule']
    ordering = ['-timestamp']

    def get_permissions(self):
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        qs = AuditLog.objects.all().select_related('utilisateur')

        if user.role in ['SUPER_ADMIN', 'DG']:
            return qs

        if user.role == 'DIRECTEUR' and user.campus:
            return qs.filter(utilisateur__campus=user.campus)

        # Autres: leurs propres logs uniquement
        return qs.filter(utilisateur=user)
