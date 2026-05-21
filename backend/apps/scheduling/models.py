"""
Modèles Scheduling - Emploi du temps et disponibilités enseignants
RG-01: Anti-conflit (enseignant, salle, filière)
"""

import uuid
from django.db import models
from django.conf import settings


JOURS = [
    ('LUNDI', 'Lundi'), ('MARDI', 'Mardi'), ('MERCREDI', 'Mercredi'),
    ('JEUDI', 'Jeudi'), ('VENDREDI', 'Vendredi'), ('SAMEDI', 'Samedi'),
]


class EmploiDuTemps(models.Model):
    class TypeCours(models.TextChoices):
        CM = 'CM', 'Cours Magistral'
        TD = 'TD', 'Travaux Dirigés'
        TP = 'TP', 'Travaux Pratiques'
        EXAMEN = 'EXAMEN', 'Examen'
        RATTRAPAGE = 'RATTRAPAGE', 'Rattrapage'

    class Statut(models.TextChoices):
        BROUILLON = 'BROUILLON', 'Brouillon'
        SOUMIS = 'SOUMIS', 'Soumis pour validation'
        VALIDE_DG = 'VALIDE_DG', 'Validé par le DG'
        PUBLIE = 'PUBLIE', 'Publié (accessible)'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    ecue = models.ForeignKey(
        'maquettes.ECUE', on_delete=models.CASCADE, related_name='creneaux'
    )
    annee_academique = models.ForeignKey(
        'core.AnneeAcademique', on_delete=models.CASCADE, related_name='emploi_du_temps'
    )

    jour = models.CharField(max_length=10, choices=JOURS)
    heure_debut = models.TimeField()
    heure_fin = models.TimeField()
    type_cours = models.CharField(max_length=15, choices=TypeCours.choices, default=TypeCours.CM)

    salle = models.ForeignKey(
        'core.Salle', on_delete=models.SET_NULL, null=True, blank=True, related_name='creneaux'
    )
    enseignant = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='creneaux_enseignement', limit_choices_to={'role': 'ENSEIGNANT'}
    )

    semaine_debut = models.DateField(null=True, blank=True)
    semaine_fin = models.DateField(null=True, blank=True)
    est_recurrent = models.BooleanField(default=True)

    statut = models.CharField(
        max_length=15,
        choices=Statut.choices,
        default=Statut.BROUILLON,
        db_index=True
    )
    soumis_le = models.DateTimeField(null=True, blank=True)
    valide_par_dg = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='edt_valides'
    )
    valide_le = models.DateTimeField(null=True, blank=True)
    publie_le = models.DateTimeField(null=True, blank=True)

    cree_par = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='creneaux_crees'
    )
    date_creation = models.DateTimeField(auto_now_add=True)
    date_modification = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Créneau EDT'
        verbose_name_plural = 'Créneaux EDT'
        ordering = ['jour', 'heure_debut']
        indexes = [
            models.Index(fields=['annee_academique', 'jour']),
            models.Index(fields=['enseignant', 'jour']),
            models.Index(fields=['salle', 'jour']),
        ]

    def __str__(self):
        return f"{self.ecue.ecue_maquette.code_ecue} - {self.get_jour_display()} {self.heure_debut}"

    def detecter_conflits(self):
        conflits = []
        qs = EmploiDuTemps.objects.filter(
            annee_academique=self.annee_academique,
            jour=self.jour,
        ).exclude(id=self.id).filter(
            heure_debut__lt=self.heure_fin,
            heure_fin__gt=self.heure_debut
        )
        if self.enseignant and qs.filter(enseignant=self.enseignant).exists():
            conflits.append({'type': 'ENSEIGNANT', 'message': "L'enseignant est déjà occupé sur ce créneau"})
        if self.salle and qs.filter(salle=self.salle).exists():
            conflits.append({'type': 'SALLE', 'message': f"La salle {self.salle.code_salle} est déjà occupée"})
        try:
            maquette = self.ecue.ue.maquette_campus
            if qs.filter(ecue__ue__maquette_campus=maquette).exists():
                conflits.append({'type': 'FILIERE', 'message': "La filière a déjà un cours sur ce créneau"})
        except Exception:
            pass
        return conflits


class DisponibiliteEnseignant(models.Model):
    class TypeDisponibilite(models.TextChoices):
        DISPONIBLE = 'DISPONIBLE', 'Disponible'
        INDISPONIBLE = 'INDISPONIBLE', 'Indisponible'
        PREFERE = 'PREFERE', 'Préféré'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    enseignant = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='disponibilites', limit_choices_to={'role': 'ENSEIGNANT'}
    )
    annee_academique = models.ForeignKey(
        'core.AnneeAcademique', on_delete=models.CASCADE, related_name='disponibilites'
    )

    jour = models.CharField(max_length=10, choices=JOURS)
    heure_debut = models.TimeField()
    heure_fin = models.TimeField()
    type_disponibilite = models.CharField(
        max_length=15, choices=TypeDisponibilite.choices, default=TypeDisponibilite.DISPONIBLE
    )
    motif = models.CharField(max_length=200, blank=True)
    date_creation = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Disponibilité Enseignant'
        verbose_name_plural = 'Disponibilités Enseignants'
        ordering = ['jour', 'heure_debut']
        indexes = [models.Index(fields=['enseignant', 'annee_academique'])]

    def __str__(self):
        return f"{self.enseignant.get_full_name()} - {self.get_jour_display()} {self.heure_debut}"
