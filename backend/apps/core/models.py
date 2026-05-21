"""
Modèles Core - Campus, AnneeAcademique, Salle
Source: architecture-v2.md Section 4.1
"""

import uuid
from django.db import models
from django.core.validators import RegexValidator


class Campus(models.Model):
    """
    Campus UIST (Abidjan, Bouaké, Yamoussoukro...)
    Créé par Super Admin, visible par DG en lecture, géré par Directeur
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Identification
    code = models.CharField(
        max_length=10, 
        unique=True,
        validators=[RegexValidator(r'^[A-Z0-9-]+$', 'Code en majuscules uniquement')],
        help_text="Ex: UIST-ABJ, UIST-BKE"
    )
    nom = models.CharField(max_length=150)
    ville = models.CharField(max_length=100)
    adresse = models.TextField(blank=True)
    
    # Contact
    telephone = models.CharField(max_length=20, blank=True)
    email_contact = models.EmailField(blank=True)
    
    # Direction
    directeur = models.ForeignKey(
        'users.Utilisateur',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='campus_dirige',
        limit_choices_to={'role': 'DIRECTEUR', 'est_actif': True}
    )
    
    # Média
    logo = models.ImageField(upload_to='campus/logos/', blank=True, null=True)
    
    # État
    est_actif = models.BooleanField(default=True)
    
    # Configuration spécifique campus (JSONB flexible)
    # Ex: {"jours_feries": [...], "seuils_alertes": {"impayes": 35}}
    config_locale = models.JSONField(default=dict, blank=True)
    
    # Métadonnées
    date_creation = models.DateTimeField(auto_now_add=True)
    date_modification = models.DateTimeField(auto_now=True)
    cree_par = models.ForeignKey(
        'users.Utilisateur',
        on_delete=models.SET_NULL,
        null=True,
        related_name='campus_crees'
    )
    
    class Meta:
        verbose_name = 'Campus'
        verbose_name_plural = 'Campus'
        ordering = ['nom']
        indexes = [
            models.Index(fields=['code']),
            models.Index(fields=['est_actif']),
        ]
    
    def __str__(self):
        return f"{self.code} - {self.nom}"
    
    def save(self, *args, **kwargs):
        self.code = self.code.upper()
        super().save(*args, **kwargs)


class AnneeAcademique(models.Model):
    """
    Année académique par campus
    Une seule année active par campus à la fois
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    campus = models.ForeignKey(
        Campus,
        on_delete=models.CASCADE,
        related_name='annees_academiques'
    )
    
    # Format: "2024-2025"
    libelle = models.CharField(
        max_length=9,
        validators=[RegexValidator(r'^\d{4}-\d{4}$', 'Format: AAAA-AAAA')],
        help_text="Ex: 2024-2025"
    )
    
    # Période
    date_debut = models.DateField()
    date_fin = models.DateField()
    
    # Semestre actuellement en cours
    SEMESTRE_CHOICES = [(1, 'Semestre 1'), (2, 'Semestre 2')]
    semestre_actuel = models.IntegerField(choices=SEMESTRE_CHOICES, default=1)
    
    # État
    est_active = models.BooleanField(
        default=False,
        help_text="Une seule année active par campus"
    )
    est_cloturee = models.BooleanField(
        default=False,
        help_text="Année clôturée, données archivées"
    )
    
    # Métadonnées
    date_creation = models.DateTimeField(auto_now_add=True)
    cree_par = models.ForeignKey(
        'users.Utilisateur',
        on_delete=models.SET_NULL,
        null=True,
        related_name='annees_crees'
    )
    
    class Meta:
        verbose_name = 'Année académique'
        verbose_name_plural = 'Années académiques'
        unique_together = ['campus', 'libelle']
        ordering = ['-libelle']
        indexes = [
            models.Index(fields=['campus', 'est_active']),
        ]
    
    def __str__(self):
        return f"{self.libelle} - {self.campus.code}"
    
    def save(self, *args, **kwargs):
        # Une seule année active par campus
        if self.est_active and not self.est_cloturee:
            AnneeAcademique.objects.filter(
                campus=self.campus,
                est_active=True
            ).exclude(pk=self.pk).update(est_active=False)
        
        super().save(*args, **kwargs)


class Salle(models.Model):
    """
    Salles de cours par campus
    """
    TYPE_SALLE_CHOICES = [
        ('AMPHI', 'Amphithéâtre'),
        ('TD', 'Salle de TD'),
        ('LABO_INFO', 'Laboratoire Informatique'),
        ('LABO_SCIENCES', 'Laboratoire Sciences'),
        ('EXAMEN', 'Salle d\'examen'),
        ('CONFERENCE', 'Salle de conférence'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    campus = models.ForeignKey(
        Campus,
        on_delete=models.CASCADE,
        related_name='salles'
    )
    
    # Identification
    code_salle = models.CharField(
        max_length=20,
        help_text="Ex: A101, LABO-INFO-2"
    )
    nom_salle = models.CharField(max_length=100, blank=True)
    batiment = models.CharField(max_length=50, blank=True)
    
    # Caractéristiques
    capacite = models.PositiveIntegerField(
        help_text="Nombre de places"
    )
    type_salle = models.CharField(
        max_length=20,
        choices=TYPE_SALLE_CHOICES,
        default='TD'
    )
    
    # Équipements (JSONB flexible)
    # Ex: {"videoprojecteur": true, "climatisation": true, "ordinateurs": 20}
    equipements = models.JSONField(default=dict, blank=True)
    
    # État
    est_active = models.BooleanField(default=True)
    
    # Métadonnées
    date_creation = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = 'Salle'
        verbose_name_plural = 'Salles'
        unique_together = ['campus', 'code_salle']
        ordering = ['code_salle']
        indexes = [
            models.Index(fields=['campus', 'type_salle']),
            models.Index(fields=['campus', 'est_active']),
        ]
    
    def __str__(self):
        return f"{self.code_salle} ({self.campus.code})"
