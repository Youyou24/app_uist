"""
Modèles Audit - Traçabilité complète des actions (RG-07)
"""

import uuid
from django.db import models
from django.conf import settings


class AuditLog(models.Model):
    """
    Trace toute action modifiant des données métier
    RG-07: action, auteur, IP, timestamp, avant/après
    """
    class Action(models.TextChoices):
        CREATE = 'CREATE', 'Création'
        UPDATE = 'UPDATE', 'Modification'
        DELETE = 'DELETE', 'Suppression'
        LOGIN = 'LOGIN', 'Connexion'
        LOGOUT = 'LOGOUT', 'Déconnexion'
        VALIDATE = 'VALIDATE', 'Validation'
        REJECT = 'REJECT', 'Rejet'
        EXPORT = 'EXPORT', 'Export'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # Qui
    utilisateur = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, related_name='audit_logs'
    )
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=300, blank=True)

    # Quoi
    action = models.CharField(max_length=15, choices=Action.choices)
    modele = models.CharField(max_length=100)  # ex: "Note", "DossierAcademique"
    objet_id = models.CharField(max_length=100, blank=True)  # UUID ou ID de l'objet

    # Données avant/après
    donnees_avant = models.JSONField(null=True, blank=True)
    donnees_apres = models.JSONField(null=True, blank=True)

    # Contexte
    description = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Log Audit'
        verbose_name_plural = 'Logs Audit'
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['utilisateur', 'timestamp']),
            models.Index(fields=['modele', 'objet_id']),
            models.Index(fields=['action', 'timestamp']),
        ]

    def __str__(self):
        user = self.utilisateur.matricule if self.utilisateur else 'Système'
        return f"{user} - {self.action} {self.modele} ({self.timestamp})"

    @classmethod
    def log(cls, utilisateur, action, modele, objet_id='', avant=None, apres=None, description='', ip=None):
        return cls.objects.create(
            utilisateur=utilisateur,
            action=action,
            modele=modele,
            objet_id=str(objet_id),
            donnees_avant=avant,
            donnees_apres=apres,
            description=description,
            ip_address=ip
        )
