"""
Views Notifications - REST API pour notifications
URLs: /api/v1/notifications/
"""

from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import OrderingFilter

from .models import Notification
from .serializers import NotificationSerializer


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Notifications de l'utilisateur connecté
    - Lecture seule (les notifications sont créées par le système)
    - Actions: marquer_lu, marquer_tout_lu
    """
    serializer_class = NotificationSerializer
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['est_lue', 'type_notification']
    ordering = ['-date_creation']

    def get_queryset(self):
        return Notification.objects.filter(destinataire=self.request.user)

    @action(detail=True, methods=['post'])
    def marquer_lu(self, request, pk=None):
        """POST /api/v1/notifications/{id}/marquer-lu/"""
        notif = self.get_object()
        notif.est_lue = True
        notif.date_lecture = timezone.now()
        notif.save()
        return Response({'status': 'Notification marquée comme lue'})

    @action(detail=False, methods=['post'])
    def marquer_tout_lu(self, request):
        """POST /api/v1/notifications/marquer-tout-lu/"""
        count = Notification.objects.filter(
            destinataire=request.user, est_lue=False
        ).update(est_lue=True, date_lecture=timezone.now())
        return Response({'status': f'{count} notifications marquées comme lues'})

    @action(detail=False, methods=['get'])
    def non_lues(self, request):
        """GET /api/v1/notifications/non-lues/ - Compteur non lues"""
        count = Notification.objects.filter(destinataire=request.user, est_lue=False).count()
        return Response({'count': count})
