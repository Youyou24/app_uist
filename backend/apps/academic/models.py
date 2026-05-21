"""
Modèles Academic - Filières, Niveaux et structure académique
"""

import uuid
from django.db import models


class NiveauEtude(models.Model):
    """
    Niveau structuré par diplôme (L1, L2, L3, M1, M2, BTS1, BTS2)
    """
    CODE_CHOICES = [
        ('L1', 'Licence 1'),
        ('L2', 'Licence 2'),
        ('L3', 'Licence 3'),
        ('M1', 'Master 1'),
        ('M2', 'Master 2'),
        ('BTS1', 'BTS 1'),
        ('BTS2', 'BTS 2'),
    ]

    DIPLOME_CHOICES = [
        ('LICENCE', 'Licence'),
        ('MASTER', 'Master'),
        ('BTS', 'BTS'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=10, choices=CODE_CHOICES, unique=True)
    diplome = models.CharField(max_length=10, choices=DIPLOME_CHOICES)
    ordre = models.PositiveIntegerField(help_text="Ordre d'affichage L1=1, L2=2...")

    class Meta:
        ordering = ['ordre']

    def __str__(self):
        return self.get_code_display()


class Filiere(models.Model):
    """Filière (DAWM, DROIT, GEC, etc.)"""

    GRADE_CHOICES = [
        ('LICENCE', 'Licence'),
        ('MASTER', 'Master'),
        ('BTS', 'BTS'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=20, unique=True)  # DAWM, DRT, GEC
    nom = models.CharField(max_length=200)
    grade = models.CharField(max_length=20, choices=GRADE_CHOICES)
    frais_scolarite_annuel = models.DecimalField(default=0, max_digits=10, decimal_places=2)

    # Niveaux disponibles pour cette filière (ex: L1, L2, L3)
    niveaux = models.ManyToManyField(
        NiveauEtude,
        related_name='filieres',
        blank=True,
        help_text="Niveaux offerts par cette filière"
    )

    # Description
    description = models.TextField(blank=True)
    objectifs = models.TextField(blank=True)
    debouches = models.TextField(blank=True)

    # Multi-campus
    campus = models.ManyToManyField(
        'core.Campus',
        related_name='filieres',
        blank=True
    )

    # Statut
    est_active = models.BooleanField(default=True)

    # Métadonnées
    date_creation = models.DateTimeField(auto_now_add=True)
    cree_par = models.ForeignKey(
        'users.Utilisateur',
        on_delete=models.SET_NULL,
        null=True,
        related_name='filieres_creees',
        limit_choices_to={'role': 'DG'}
    )

    def __str__(self):
        return f"{self.code} - {self.nom}"
