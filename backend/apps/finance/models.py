"""
Modèles Finance - Frais scolarité, paiements, reçus
"""

import uuid
from django.db import models
from django.conf import settings


class FraisScolarite(models.Model):
    """
    Grille tarifaire par filière/niveau/année
    Validée par le Directeur (RG-06)
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    campus = models.ForeignKey('core.Campus', on_delete=models.CASCADE, related_name='grilles_frais')
    filiere = models.ForeignKey('academic.Filiere', on_delete=models.CASCADE, related_name='grilles_frais')
    annee_academique = models.ForeignKey('core.AnneeAcademique', on_delete=models.CASCADE, related_name='grilles_frais')
    niveau = models.CharField(max_length=10)  # L1, L2, BTS1...

    montant_total = models.DecimalField(max_digits=12, decimal_places=2)
    montant_inscription = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    # Tranches de paiement
    nb_tranches = models.PositiveIntegerField(default=1)

    est_active = models.BooleanField(default=True)
    validee_par = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True,
        related_name='grilles_validees', limit_choices_to={'role': 'DIRECTEUR'}
    )
    date_creation = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Grille Frais Scolarité'
        verbose_name_plural = 'Grilles Frais Scolarité'
        unique_together = ['campus', 'filiere', 'annee_academique', 'niveau']
        ordering = ['-date_creation']

    def __str__(self):
        return f"{self.filiere.code} {self.niveau} - {self.annee_academique.libelle} ({self.montant_total} FCFA)"


class DossierFinancier(models.Model):
    """
    Dossier financier d'un étudiant pour une année
    """
    class Statut(models.TextChoices):
        EN_REGLE = 'EN_REGLE', 'En règle'
        PARTIEL = 'PARTIEL', 'Paiement partiel'
        IMPAYE = 'IMPAYE', 'Impayé'
        EXONERE = 'EXONERE', 'Exonéré'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    etudiant = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='dossiers_financiers', limit_choices_to={'role': 'ETUDIANT'}
    )
    frais_scolarite = models.ForeignKey(FraisScolarite, on_delete=models.CASCADE, related_name='dossiers')
    annee_academique = models.ForeignKey('core.AnneeAcademique', on_delete=models.CASCADE, related_name='dossiers_financiers')

    montant_du = models.DecimalField(max_digits=12, decimal_places=2)
    montant_paye = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    statut = models.CharField(max_length=15, choices=Statut.choices, default=Statut.IMPAYE)

    # Exonération
    est_exonere = models.BooleanField(default=False)
    motif_exoneration = models.TextField(blank=True)
    exonere_par = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='exonerations_accordees'
    )

    date_creation = models.DateTimeField(auto_now_add=True)
    date_modification = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Dossier Financier'
        verbose_name_plural = 'Dossiers Financiers'
        unique_together = ['etudiant', 'annee_academique']
        ordering = ['-date_creation']
        indexes = [
            models.Index(fields=['statut', 'annee_academique']),
        ]

    def __str__(self):
        return f"{self.etudiant.matricule} - {self.annee_academique.libelle} ({self.statut})"

    @property
    def solde_restant(self):
        return self.montant_du - self.montant_paye

    @property
    def taux_paiement(self):
        if self.montant_du == 0:
            return 100
        return round((float(self.montant_paye) / float(self.montant_du)) * 100, 1)

    def mettre_a_jour_statut(self):
        if self.est_exonere:
            self.statut = self.Statut.EXONERE
        elif self.montant_paye >= self.montant_du:
            self.statut = self.Statut.EN_REGLE
        elif self.montant_paye > 0:
            self.statut = self.Statut.PARTIEL
        else:
            self.statut = self.Statut.IMPAYE
        self.save(update_fields=['statut'])


class Paiement(models.Model):
    """
    Enregistrement d'un paiement - IMMUABLE après création
    """
    class ModePaiement(models.TextChoices):
        ESPECES = 'ESPECES', 'Espèces'
        WAVE = 'WAVE', 'Wave'
        ORANGE_MONEY = 'OM', 'Orange Money'
        MTN_MONEY = 'MTN', 'MTN Money'
        VIREMENT = 'VIREMENT', 'Virement bancaire'
        CHEQUE = 'CHEQUE', 'Chèque'

    class ObjetVersement(models.TextChoices):
        SCOLARITE = 'SCOLARITE', 'Scolarité'
        INSCRIPTION = 'INSCRIPTION', 'Frais d\'inscription'
        DEROGATION = 'DEROGATION', 'Dérogation'
        SOUTENANCE = 'SOUTENANCE', 'Soutenance'
        FRAIS_ANNEXES = 'FRAIS_ANNEXES', 'Frais annexes'
        EXAMEN = 'EXAMEN', 'Frais d\'examen'
        RATTRAPAGE = 'RATTRAPAGE', 'Session de rattrapage'
        DIPLOME = 'DIPLOME', 'Diplôme / Attestation'
        AUTRE = 'AUTRE', 'Autre'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    dossier_financier = models.ForeignKey(DossierFinancier, on_delete=models.CASCADE, related_name='paiements')

    # Numéro de reçu séquentiel (immuable)
    numero_recu = models.CharField(max_length=30, unique=True)

    montant = models.DecimalField(max_digits=12, decimal_places=2)
    mode_paiement = models.CharField(max_length=10, choices=ModePaiement.choices)
    objet_versement = models.CharField(
        max_length=20, choices=ObjetVersement.choices,
        default=ObjetVersement.SCOLARITE,
        help_text="Nature du versement (scolarité, dérogation, frais annexes…)"
    )
    reference_transaction = models.CharField(max_length=100, blank=True)

    # Qui a encaissé
    encaisse_par = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True,
        related_name='paiements_encaisses'
    )

    date_paiement = models.DateTimeField(auto_now_add=True)
    commentaire = models.TextField(blank=True)

    # PDF reçu généré
    recu_pdf = models.FileField(upload_to='reçus/%Y/%m/', null=True, blank=True)

    class Meta:
        verbose_name = 'Paiement'
        verbose_name_plural = 'Paiements'
        ordering = ['-date_paiement']
        indexes = [
            models.Index(fields=['dossier_financier', 'date_paiement']),
        ]

    def __str__(self):
        return f"Reçu {self.numero_recu} - {self.montant} FCFA ({self.get_mode_paiement_display()})"

    def save(self, *args, **kwargs):
        if not self.numero_recu:
            # Générer numéro séquentiel atomique: REC-AAAA-NNNNNN
            # Utilise SELECT MAX pour éviter les race conditions sur unique_together
            from django.utils import timezone
            from django.db import transaction
            annee = timezone.now().year
            with transaction.atomic():
                # Verrouiller la table pour éviter les doublons concurrents
                last = Paiement.objects.filter(
                    numero_recu__startswith=f"REC-{annee}-"
                ).order_by('-numero_recu').select_for_update().first()
                if last:
                    try:
                        last_num = int(last.numero_recu.split('-')[-1])
                    except (ValueError, IndexError):
                        last_num = 0
                    sequence = last_num + 1
                else:
                    sequence = 1
                self.numero_recu = f"REC-{annee}-{sequence:06d}"
                super().save(*args, **kwargs)
        else:
            super().save(*args, **kwargs)
        # Mettre à jour le dossier financier après sauvegarde
        dossier = self.dossier_financier
        from decimal import Decimal
        total_paye = dossier.paiements.aggregate(
            total=models.Sum('montant')
        )['total'] or Decimal('0')
        dossier.montant_paye = total_paye
        dossier.mettre_a_jour_statut()


class Depense(models.Model):
    """
    Dépense (sortie) enregistrée par la Comptabilité du campus.
    Utilisée pour le suivi entrées/sorties dans le dashboard Comptabilité.
    """
    class Categorie(models.TextChoices):
        SALAIRE = 'SALAIRE', 'Salaires & vacations'
        FONCTIONNEMENT = 'FONCTIONNEMENT', 'Fonctionnement'
        EQUIPEMENT = 'EQUIPEMENT', 'Équipement / Achat'
        MAINTENANCE = 'MAINTENANCE', 'Maintenance & entretien'
        EVENEMENT = 'EVENEMENT', 'Événement académique'
        AUTRE = 'AUTRE', 'Autre'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    libelle = models.CharField(max_length=200)
    montant = models.DecimalField(max_digits=12, decimal_places=2)
    categorie = models.CharField(max_length=20, choices=Categorie.choices, default=Categorie.AUTRE)
    date_depense = models.DateField()

    campus = models.ForeignKey(
        'core.Campus', on_delete=models.CASCADE, related_name='depenses'
    )
    annee_academique = models.ForeignKey(
        'core.AnneeAcademique', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='depenses'
    )
    enregistre_par = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='depenses_enregistrees'
    )
    note = models.TextField(blank=True)

    date_creation = models.DateTimeField(auto_now_add=True)
    date_modification = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Dépense'
        verbose_name_plural = 'Dépenses'
        ordering = ['-date_depense', '-date_creation']
        indexes = [
            models.Index(fields=['campus', 'date_depense']),
            models.Index(fields=['annee_academique']),
        ]

    def __str__(self):
        return f"{self.libelle} — {self.montant} FCFA ({self.campus.code})"
