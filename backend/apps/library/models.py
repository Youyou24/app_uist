"""
Modèles Library - Mini-bibliothèque documentaire
"""

import uuid
from django.db import models
from django.conf import settings


class Document(models.Model):
    """
    Document pédagogique uploadé par un enseignant
    """
    class TypeDocument(models.TextChoices):
        COURS = 'COURS', 'Cours / Polycopié'
        TD = 'TD', 'Travaux Dirigés'
        TP = 'TP', 'Travaux Pratiques'
        SUJET_EXAMEN = 'SUJET', 'Sujet d\'examen'
        CORRIGE = 'CORRIGE', 'Corrigé'
        THESE = 'THESE', 'Thèse / Mémoire'
        AUTRE = 'AUTRE', 'Autre'

    class Acces(models.TextChoices):
        GRATUIT = 'GRATUIT', 'Gratuit'
        PAYANT = 'PAYANT', 'Payant'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    titre = models.CharField(max_length=300)
    description = models.TextField(blank=True)
    type_document = models.CharField(max_length=10, choices=TypeDocument.choices)

    # Contexte académique
    filiere = models.ForeignKey(
        'academic.Filiere', on_delete=models.CASCADE, related_name='documents'
    )
    niveau = models.CharField(max_length=10, blank=True)  # L1, L2... (vide = tous niveaux)
    ecue = models.ForeignKey(
        'maquettes.ECUE', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='documents'
    )
    annee_academique = models.ForeignKey(
        'core.AnneeAcademique', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='documents'
    )

    # Fichier
    fichier = models.FileField(upload_to='bibliotheque/%Y/%m/')
    taille_fichier = models.PositiveIntegerField(default=0, help_text="Taille en octets")
    format_fichier = models.CharField(max_length=10, blank=True)  # PDF, DOCX...

    # Version PDF générée automatiquement (LibreOffice headless)
    class ConversionStatus(models.TextChoices):
        PENDING = 'PENDING', 'En attente'
        DONE = 'DONE', 'Convertie'
        SKIPPED = 'SKIPPED', 'Non requise (déjà PDF)'
        FAILED = 'FAILED', 'Échec'

    fichier_pdf = models.FileField(upload_to='bibliotheque/pdf/%Y/%m/', blank=True, null=True)
    conversion_status = models.CharField(
        max_length=10, choices=ConversionStatus.choices, default=ConversionStatus.PENDING
    )

    # Accès
    acces = models.CharField(max_length=10, choices=Acces.choices, default=Acces.GRATUIT)
    prix = models.DecimalField(max_digits=8, decimal_places=2, default=0)

    # Auteur
    uploade_par = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True,
        related_name='documents_uploades'
    )

    # Stats
    nb_telechargements = models.PositiveIntegerField(default=0)

    est_publie = models.BooleanField(default=True)
    date_upload = models.DateTimeField(auto_now_add=True)
    date_modification = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Document'
        verbose_name_plural = 'Documents'
        ordering = ['-date_upload']
        indexes = [
            models.Index(fields=['filiere', 'niveau', 'type_document']),
            models.Index(fields=['est_publie']),
        ]

    def __str__(self):
        return f"{self.titre} ({self.get_type_document_display()})"


class Telechargement(models.Model):
    """
    Historique des téléchargements
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    document = models.ForeignKey(Document, on_delete=models.CASCADE, related_name='telechargements')
    utilisateur = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='telechargements'
    )
    date_telechargement = models.DateTimeField(auto_now_add=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)

    class Meta:
        verbose_name = 'Téléchargement'
        verbose_name_plural = 'Téléchargements'
        ordering = ['-date_telechargement']

    def __str__(self):
        return f"{self.utilisateur.matricule} - {self.document.titre}"
