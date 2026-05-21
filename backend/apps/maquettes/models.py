"""
Modèles Maquettes - Structure académique et crédits
Source: architecture-v2.md Section 4.1

Hiérarchie:
MaquetteInstitutionnelle (DG) > MaquetteCampus (Directeur) > UE/ECUE
"""

import uuid
from django.db import models
from django.core.exceptions import ValidationError
from django.conf import settings


class MaquetteInstitutionnelle(models.Model):
    """
    Maquette définie par le DG - SOURCE PREMIÈRE des crédits
    """
    class Statut(models.TextChoices):
        BROUILLON = 'BROUILLON', 'Brouillon'
        PUBLIEE = 'PUBLIEE', 'Publiée'
        ARCHIVEE = 'ARCHIVEE', 'Archivée'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Identification
    code = models.CharField(max_length=30, unique=True)
    nom = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    
    # Structure académique
    filiere = models.ForeignKey(
        'academic.Filiere',
        on_delete=models.CASCADE,
        related_name='maquettes_institutionnelles'
    )
    niveau = models.ForeignKey(
        'academic.NiveauEtude',
        on_delete=models.CASCADE,
        related_name='maquettes'
    )
    grade = models.CharField(max_length=20)  # LICENCE, BTS, MASTER
    
    # Version
    version = models.PositiveIntegerField(default=1)
    
    # Statut
    statut = models.CharField(
        max_length=20,
        choices=Statut.choices,
        default=Statut.BROUILLON
    )
    
    # Métadonnées
    creee_par = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='maquettes_creees',
        limit_choices_to={'role': 'DG'}
    )
    date_creation = models.DateTimeField(auto_now_add=True)
    date_publication = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        verbose_name = 'Maquette Institutionnelle'
        verbose_name_plural = 'Maquettes Institutionnelles'
        ordering = ['-date_creation']
        unique_together = ['filiere', 'niveau', 'version']
        indexes = [
            models.Index(fields=['statut', 'filiere']),
        ]
    
    def __str__(self):
        return f"{self.code} - {self.filiere.code} {self.niveau.code}"
    
    def save(self, *args, **kwargs):
        if not self.code:
            self.code = f"M-DG-{self.filiere.code}-{self.niveau.code}-V{self.version}"
        super().save(*args, **kwargs)
    
    @property
    def total_credits_s1(self):
        """Total crédits semestre 1"""
        return sum(
            ue.credits for ue in self.ues.filter(semestre=1)
        )
    
    @property
    def total_credits_s2(self):
        """Total crédits semestre 2"""
        return sum(
            ue.credits for ue in self.ues.filter(semestre=2)
        )
    
    def valider_credits(self):
        """
        Vérifier que total = exactement 30 crédits par semestre (règle CAMES Côte d'Ivoire)
        Retourne True si valide, lève ValidationError sinon
        """
        errors = []
        if self.total_credits_s1 < 30:
            errors.append(f"S1: {self.total_credits_s1} crédits — minimum requis: 30 (CAMES Côte d'Ivoire)")
        elif self.total_credits_s1 > 30:
            errors.append(f"S1: {self.total_credits_s1} crédits — dépasse 30 (CAMES Côte d'Ivoire)")
        if self.total_credits_s2 < 30:
            errors.append(f"S2: {self.total_credits_s2} crédits — minimum requis: 30 (CAMES Côte d'Ivoire)")
        elif self.total_credits_s2 > 30:
            errors.append(f"S2: {self.total_credits_s2} crédits — dépasse 30 (CAMES Côte d'Ivoire)")
        if errors:
            raise ValidationError(" | ".join(errors))
        return True


class UEMaquette(models.Model):
    """
    UE définie dans une maquette institutionnelle avec ses crédits
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    maquette = models.ForeignKey(
        MaquetteInstitutionnelle,
        on_delete=models.CASCADE,
        related_name='ues'
    )
    
    # Identification
    code_ue = models.CharField(max_length=20)  # UE101
    intitule = models.CharField(max_length=200)
    semestre = models.IntegerField(choices=[(1, 'S1'), (2, 'S2')])
    
    # CRÉDITS (définis par le DG)
    credits = models.PositiveIntegerField(
        help_text="Crédits pour cette UE (généralement 4-6)"
    )
    coefficient = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        default=1.00
    )
    
    # Optionnel/Obliatoire
    est_obligatoire = models.BooleanField(default=True)
    
    # Ordre d'affichage sur bulletin
    ordre_affichage = models.PositiveIntegerField(default=0)
    
    class Meta:
        verbose_name = 'UE (Maquette)'
        verbose_name_plural = 'UEs (Maquettes)'
        ordering = ['semestre', 'ordre_affichage', 'code_ue']
        unique_together = ['maquette', 'code_ue']
    
    def __str__(self):
        return f"{self.code_ue} - {self.intitule} ({self.credits} crédits)"


class ECUEMaquette(models.Model):
    """
    ECUE définie dans une maquette - répartition des crédits UE
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    ue_maquette = models.ForeignKey(
        UEMaquette,
        on_delete=models.CASCADE,
        related_name='ecues'
    )
    
    # Identification
    code_ecue = models.CharField(max_length=20)  # ECUE101.1
    intitule = models.CharField(max_length=200)
    
    # Répartition des crédits UE
    credits = models.PositiveIntegerField(
        help_text="Part des crédits UE pour cette ECUE"
    )
    
    # Volume horaire (heures prévues par DG, ajustable par Directeur)
    heures_cm = models.PositiveIntegerField(default=0, verbose_name="Cours Magistral")
    heures_td = models.PositiveIntegerField(default=0, verbose_name="Travaux Dirigés")
    heures_tp = models.PositiveIntegerField(default=0, verbose_name="Travaux Pratiques")
    
    # Ordre d'affichage
    ordre_affichage = models.PositiveIntegerField(default=0)
    
    class Meta:
        verbose_name = 'ECUE (Maquette)'
        verbose_name_plural = 'ECUEs (Maquettes)'
        ordering = ['ordre_affichage', 'code_ecue']
    
    def __str__(self):
        return f"{self.code_ecue} - {self.intitule} ({self.credits} crédits)"
    
    def clean(self):
        """
        Vérification souple : avertissement si somme ECUE > crédits UE
        On ne bloque pas pour permettre la saisie progressive
        """
        super().clean()
        total_ecues = sum(
            ec.credits for ec in self.ue_maquette.ecues.exclude(id=self.id)
        ) + self.credits
        if total_ecues > self.ue_maquette.credits:
            from django.core.exceptions import ValidationError
            raise ValidationError(
                f"Total ECUEs ({total_ecues}) dépasse les crédits UE ({self.ue_maquette.credits}). "
                f"Réduisez les crédits de cette ECUE."
            )


class MaquetteCampus(models.Model):
    """
    Maquette adaptée au campus par le Directeur
    Copie de la maquette institutionnelle avec crédits FIGÉS
    """
    class Statut(models.TextChoices):
        BROUILLON = 'BROUILLON', 'Brouillon'
        ACTIVE = 'ACTIVE', 'Active (crédits figés)'
        CLOTUREE = 'CLOTUREE', 'Clôturée'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Liens
    maquette_institutionnelle = models.ForeignKey(
        MaquetteInstitutionnelle,
        on_delete=models.PROTECT,
        related_name='adaptations_campus'
    )
    campus = models.ForeignKey(
        'core.Campus',
        on_delete=models.CASCADE,
        related_name='maquettes'
    )
    annee_academique = models.ForeignKey(
        'core.AnneeAcademique',
        on_delete=models.CASCADE,
        related_name='maquettes'
    )
    
    # Statut
    statut = models.CharField(
        max_length=20,
        choices=Statut.choices,
        default=Statut.BROUILLON
    )
    
    # Activation = crédits figés
    date_activation = models.DateTimeField(null=True, blank=True)
    
    # Métadonnées
    creee_par = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        limit_choices_to={'role': 'DIRECTEUR'}
    )
    date_creation = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = 'Maquette Campus'
        verbose_name_plural = 'Maquettes Campus'
        unique_together = ['campus', 'annee_academique', 'maquette_institutionnelle']
        ordering = ['-date_creation']
    
    def __str__(self):
        return f"{self.campus.code} - {self.maquette_institutionnelle.code} ({self.annee_academique.libelle})"
    
    def activer(self):
        """Activer la maquette = figer les crédits"""
        from django.utils import timezone
        self.statut = self.Statut.ACTIVE
        self.date_activation = timezone.now()
        self.save()
        # Copier les crédits vers UE/ECUE (appelé dans signal)


class UE(models.Model):
    """
    UE effective pour un campus/année - CRÉDITS FIGÉS
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    maquette_campus = models.ForeignKey(
        MaquetteCampus,
        on_delete=models.CASCADE,
        related_name='ues'
    )
    
    # Lien vers maquette source
    ue_maquette = models.ForeignKey(
        UEMaquette,
        on_delete=models.PROTECT
    )
    
    # CRÉDITS FIGÉS (copiés de UEMaquette à l'activation)
    credits = models.PositiveIntegerField(
        help_text="CRÉDITS FIGÉS - Ne pas modifier"
    )
    coefficient = models.DecimalField(max_digits=4, decimal_places=2)
    
    # Assignation campus (adaptation Directeur)
    enseignant_responsable = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='ues_responsable',
        limit_choices_to={'role': 'ENSEIGNANT'}
    )
    
    class Meta:
        verbose_name = 'UE (Effective)'
        verbose_name_plural = 'UEs (Effectives)'
        ordering = ['ue_maquette__semestre', 'ue_maquette__ordre_affichage']
    
    def __str__(self):
        return f"{self.ue_maquette.code_ue} - {self.maquette_campus.campus.code} ({self.credits} crédits)"


class ECUE(models.Model):
    """
    ECUE effective pour un campus/année - CRÉDITS FIGÉS
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    ue = models.ForeignKey(
        UE,
        on_delete=models.CASCADE,
        related_name='ecues'
    )
    
    # Lien vers maquette source
    ecue_maquette = models.ForeignKey(
        ECUEMaquette,
        on_delete=models.PROTECT
    )
    
    # CRÉDITS FIGÉS
    credits = models.PositiveIntegerField(
        help_text="CRÉDITS FIGÉS - Ne pas modifier"
    )
    
    # Assignation campus (adaptation Directeur)
    enseignant = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='ecues',
        limit_choices_to={'role': 'ENSEIGNANT'}
    )
    
    # Volume horaire effectif (peut différer de la maquette)
    heures_cm_effectif = models.PositiveIntegerField(null=True, blank=True)
    heures_td_effectif = models.PositiveIntegerField(null=True, blank=True)
    heures_tp_effectif = models.PositiveIntegerField(null=True, blank=True)
    
    class Meta:
        verbose_name = 'ECUE (Effective)'
        verbose_name_plural = 'ECUEs (Effectives)'
    
    def __str__(self):
        return f"{self.ecue_maquette.code_ecue} - {self.enseignant}"
