"""
Modèles Notes - Workflow complet avec calculs crédits
"""

import uuid
from decimal import Decimal
from django.db import models
from django.conf import settings


class Note(models.Model):
    """Note saisie pour une ECUE"""
    
    class Statut(models.TextChoices):
        BROUILLON = 'BROUILLON', 'Brouillon'
        SOUMISE = 'SOUMISE', 'Soumise'
        VALIDEE = 'VALIDEE', 'Validée'
        PUBLIEE = 'PUBLIEE', 'Publiée (visible étudiant)'
        REJETEE = 'REJETEE', 'Rejetée'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Liens
    etudiant = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notes',
        limit_choices_to={'role': 'ETUDIANT'}
    )
    ecue = models.ForeignKey('maquettes.ECUE', on_delete=models.CASCADE, related_name='notes')
    dossier_academique = models.ForeignKey(
        'credits.DossierAcademique',
        on_delete=models.CASCADE,
        related_name='notes'
    )
    
    # Valeur
    valeur = models.DecimalField(max_digits=5, decimal_places=2)  # 0.00 - 20.00
    type_evaluation = models.CharField(max_length=50)  # DS1, DS2, Examen, TP...
    coefficient = models.DecimalField(max_digits=3, decimal_places=2, default=1.00)
    
    # Workflow
    statut = models.CharField(max_length=20, choices=Statut.choices, default=Statut.BROUILLON)
    saisie_par = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='notes_saisies')
    validee_par = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='notes_validees')
    
    # Dates
    date_saisie = models.DateTimeField(auto_now_add=True)
    date_soumission = models.DateTimeField(null=True, blank=True)
    date_validation = models.DateTimeField(null=True, blank=True)
    
    # Commentaire
    commentaire = models.TextField(blank=True)
    
    class Meta:
        verbose_name = 'Note'
        verbose_name_plural = 'Notes'
        ordering = ['-date_saisie']
        unique_together = ['etudiant', 'ecue', 'type_evaluation']
    
    def __str__(self):
        return f"{self.etudiant.matricule} - {self.ecue} - {self.valeur}/20"
