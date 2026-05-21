"""
Modèles Notifications - Notifications temps réel et push
"""

import uuid
from django.db import models
from django.conf import settings


class Notification(models.Model):
    """
    Notification envoyée à un utilisateur
    """
    class TypeNotification(models.TextChoices):
        NOTE_PUBLIEE = 'NOTE_PUBLIEE', 'Note publiée'
        BULLETIN_DISPONIBLE = 'BULLETIN', 'Bulletin disponible'
        EDT_MODIFIE = 'EDT_MODIFIE', 'EDT modifié'
        PAIEMENT_RECU = 'PAIEMENT', 'Paiement reçu'
        IMPAYE_ALERTE = 'IMPAYE', 'Alerte impayé'
        ABSENCE_ALERTE = 'ABSENCE', 'Alerte absence'
        ANNONCE = 'ANNONCE', 'Annonce générale'
        SYSTEME = 'SYSTEME', 'Système'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    destinataire = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='notifications'
    )
    type_notification = models.CharField(max_length=20, choices=TypeNotification.choices)
    titre = models.CharField(max_length=200)
    message = models.TextField()

    # Lien vers l'objet concerné (optionnel)
    lien = models.CharField(max_length=300, blank=True)

    est_lue = models.BooleanField(default=False)
    date_lecture = models.DateTimeField(null=True, blank=True)
    date_creation = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Notification'
        verbose_name_plural = 'Notifications'
        ordering = ['-date_creation']
        indexes = [
            models.Index(fields=['destinataire', 'est_lue']),
            models.Index(fields=['destinataire', 'date_creation']),
        ]

    def __str__(self):
        return f"{self.destinataire.matricule} - {self.titre} ({'Lu' if self.est_lue else 'Non lu'})"

    @classmethod
    def envoyer(cls, destinataire, type_notif, titre, message, lien=''):
        """Créer et envoyer une notification"""
        notif = cls.objects.create(
            destinataire=destinataire,
            type_notification=type_notif,
            titre=titre,
            message=message,
            lien=lien
        )
        # Envoyer via WebSocket si connecté
        try:
            from channels.layers import get_channel_layer
            from asgiref.sync import async_to_sync
            channel_layer = get_channel_layer()
            async_to_sync(channel_layer.group_send)(
                f"user_{destinataire.id}",
                {
                    'type': 'notification_message',
                    'notification': {
                        'id': str(notif.id),
                        'type': type_notif,
                        'titre': titre,
                        'message': message,
                        'lien': lien,
                        'date': notif.date_creation.isoformat()
                    }
                }
            )
        except Exception:
            pass  # WebSocket non disponible, notification DB suffisante
        return notif
