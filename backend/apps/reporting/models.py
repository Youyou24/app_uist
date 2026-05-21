"""
Modèles Reporting - Bulletins, PV Jury
"""

import uuid
from django.db import models
from django.conf import settings


class Bulletin(models.Model):
    """
    Bulletin semestriel d'un étudiant - IMMUABLE après génération
    """
    class Statut(models.TextChoices):
        BROUILLON = 'BROUILLON', 'Brouillon'
        GENERE = 'GENERE', 'Généré'
        VALIDEE_DIR = 'VALIDEE_DIR', 'Validée par le Directeur'
        PUBLIE = 'PUBLIE', 'Publié (visible étudiant)'
        ARCHIVE = 'ARCHIVE', 'Archivé'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    etudiant = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='bulletins', limit_choices_to={'role': 'ETUDIANT'}
    )
    dossier_academique = models.ForeignKey(
        'credits.DossierAcademique', on_delete=models.CASCADE, related_name='bulletins'
    )
    semestre = models.IntegerField(choices=[(1, 'Semestre 1'), (2, 'Semestre 2')])

    # Résultats figés au moment de la génération
    moyenne = models.DecimalField(max_digits=5, decimal_places=2, null=True)
    credits_acquis = models.PositiveIntegerField(default=0)
    credits_total = models.PositiveIntegerField(default=0)
    mention = models.CharField(max_length=20, blank=True)
    rang = models.PositiveIntegerField(null=True, blank=True)
    effectif = models.PositiveIntegerField(null=True, blank=True)

    # Fichier PDF
    fichier_pdf = models.FileField(upload_to='bulletins/%Y/%m/', null=True, blank=True)

    statut = models.CharField(max_length=15, choices=Statut.choices, default=Statut.BROUILLON)
    genere_par = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True,
        related_name='bulletins_generes'
    )
    date_generation = models.DateTimeField(null=True, blank=True)
    validee_par = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='bulletins_valides'
    )
    date_validation = models.DateTimeField(null=True, blank=True)
    date_publication = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = 'Bulletin'
        verbose_name_plural = 'Bulletins'
        unique_together = ['etudiant', 'dossier_academique', 'semestre']
        ordering = ['-date_generation']

    def __str__(self):
        return f"Bulletin {self.etudiant.matricule} - S{self.semestre} ({self.get_statut_display()})"


class PVJury(models.Model):
    """
    Procès-verbal de jury - IMMUABLE après génération
    """
    class Statut(models.TextChoices):
        BROUILLON = 'BROUILLON', 'Brouillon'
        SIGNE = 'SIGNE', 'Signé'
        ARCHIVE = 'ARCHIVE', 'Archivé'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    campus = models.ForeignKey('core.Campus', on_delete=models.CASCADE, related_name='pv_jury')
    annee_academique = models.ForeignKey('core.AnneeAcademique', on_delete=models.CASCADE, related_name='pv_jury')
    maquette_campus = models.ForeignKey('maquettes.MaquetteCampus', on_delete=models.CASCADE, related_name='pv_jury')
    semestre = models.IntegerField(choices=[(1, 'Semestre 1'), (2, 'Semestre 2')])

    # Statistiques figées
    nb_etudiants = models.PositiveIntegerField(default=0)
    nb_admis = models.PositiveIntegerField(default=0)
    nb_ajournes = models.PositiveIntegerField(default=0)
    moyenne_generale = models.DecimalField(max_digits=5, decimal_places=2, null=True)

    fichier_pdf = models.FileField(upload_to='pv_jury/%Y/%m/', null=True, blank=True)
    statut = models.CharField(max_length=15, choices=Statut.choices, default=Statut.BROUILLON)

    genere_par = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True,
        related_name='pv_generes'
    )
    date_generation = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'PV Jury'
        verbose_name_plural = 'PV Jury'
        unique_together = ['maquette_campus', 'semestre']
        ordering = ['-date_generation']

    def __str__(self):
        return f"PV {self.maquette_campus} S{self.semestre} ({self.get_statut_display()})"
