"""
Modèles Credits - Suivi capitalisation et dettes pédagogiques
Source: architecture-v2.md Section 4.2

Concepts:
- Crédits Capitalisés: ECUE ≥ 10, acquis à vie
- Dettes Pédagogiques: ECUE < 10, à reprendre
- DossierAcademique: Bilan annuel complet
"""

import uuid
from decimal import Decimal
from django.db import models
from django.conf import settings


class DossierAcademique(models.Model):
    """
    Un dossier par étudiant/année académique
    Contient tous les calculs de crédits et décisions
    """
    class Decision(models.TextChoices):
        EN_COURS = 'EN_COURS', 'En cours'
        PASSAGE_DEFINITIF = 'PASSAGE_DEFINITIF', 'Passage définitif'
        PASSAGE_DETTES = 'PASSAGE_AVEC_DETTES', 'Passage avec dettes'
        REDOUBLEMENT = 'REDOUBLEMENT', 'Redoublement'
        EXCLUSION = 'EXCLUSION', 'Exclusion'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Étudiant et année
    etudiant = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='dossiers_academiques',
        limit_choices_to={'role': 'ETUDIANT'}
    )
    annee_academique = models.ForeignKey(
        'core.AnneeAcademique',
        on_delete=models.CASCADE,
        related_name='dossiers'
    )
    
    # Maquette suivie
    maquette_campus = models.ForeignKey(
        'maquettes.MaquetteCampus',
        on_delete=models.CASCADE,
        related_name='dossiers'
    )
    
    # ============================================
    # BILAN SEMESTRE 1
    # ============================================
    credits_total_s1 = models.PositiveIntegerField(default=0)
    credits_acquis_s1 = models.PositiveIntegerField(default=0)
    moyenne_s1 = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    s1_valide = models.BooleanField(default=False)
    
    # ============================================
    # BILAN SEMESTRE 2
    # ============================================
    credits_total_s2 = models.PositiveIntegerField(default=0)
    credits_acquis_s2 = models.PositiveIntegerField(default=0)
    moyenne_s2 = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    s2_valide = models.BooleanField(default=False)
    
    # ============================================
    # BILAN ANNUEL
    # ============================================
    moyenne_annuelle = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    total_credits_valides = models.PositiveIntegerField(default=0)
    total_credits_requis = models.PositiveIntegerField(default=60)  # 30+30 (CAMES: 30 crédits/semestre)
    
    # Décision du jury
    decision = models.CharField(
        max_length=30,
        choices=Decision.choices,
        default=Decision.EN_COURS
    )
    
    # Mention CAMES
    mention = models.CharField(max_length=20, blank=True)
    
    # Rang dans la promotion
    rang = models.PositiveIntegerField(null=True, blank=True)
    effectif_promotion = models.PositiveIntegerField(null=True, blank=True)
    
    # ============================================
    # ÉTAT
    # ============================================
    statut = models.CharField(
        max_length=20,
        default='ACTIF',
        choices=[
            ('ACTIF', 'Actif'),
            ('CLOTURE', 'Clôturé'),
        ]
    )
    
    # ============================================
    # ARCHIVAGE
    # ============================================
    date_cloture = models.DateTimeField(null=True, blank=True)
    date_creation = models.DateTimeField(auto_now_add=True)
    
    # Lien vers dossier suivant (pour tracabilité)
    dossier_suivant = models.OneToOneField(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='dossier_precedent'
    )
    
    class Meta:
        verbose_name = 'Dossier Académique'
        verbose_name_plural = 'Dossiers Académiques'
        unique_together = ['etudiant', 'annee_academique']
        ordering = ['-annee_academique__libelle']
        indexes = [
            models.Index(fields=['etudiant', 'statut']),
            models.Index(fields=['decision']),
        ]
    
    def __str__(self):
        return f"{self.etudiant.matricule} - {self.annee_academique.libelle}"
    
    @property
    def taux_reussite(self):
        """Pourcentage de crédits validés"""
        if self.total_credits_requis == 0:
            return 0
        return (self.total_credits_valides / self.total_credits_requis) * 100
    
    @property
    def passage_definitif(self):
        """S1 ≥ 30 ET S2 ≥ 30 (règle CAMES Côte d'Ivoire : 30 crédits/semestre)"""
        return self.s1_valide and self.s2_valide
    
    @property
    def passage_avec_dettes(self):
        """Total ≥ 80% des crédits"""
        return self.taux_reussite >= 80


class CreditCapitalise(models.Model):
    """
    ECUE réussie (note ≥ 10) - CRÉDITS ACQUIS À VIE
    Conservés même en cas de redoublement ou changement filière
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Étudiant et ECUE
    etudiant = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='credits_capitalises',
        limit_choices_to={'role': 'ETUDIANT'}
    )
    
    # Référence à l'ECUE originale (peut être dans maquette différente)
    ecue = models.ForeignKey(
        'maquettes.ECUE',
        on_delete=models.CASCADE,
        related_name='capitalisations'
    )
    
    # Informations conservées (immuable)
    annee_acquisition = models.ForeignKey(
        'core.AnneeAcademique',
        on_delete=models.CASCADE,
        related_name='credits_acquis'
    )
    note_acquisition = models.DecimalField(max_digits=5, decimal_places=2)
    credits = models.PositiveIntegerField()
    
    # UE parente (pour affichage)
    code_ue = models.CharField(max_length=20)
    intitule_ue = models.CharField(max_length=200)
    
    # Métadonnées
    date_acquisition = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = 'Crédit Capitalisé'
        verbose_name_plural = 'Crédits Capitalisés'
        unique_together = ['etudiant', 'ecue']  # Une seule fois par ECUE
        ordering = ['-date_acquisition']
    
    def __str__(self):
        return f"{self.etudiant.matricule} - {self.code_ue} ({self.credits} crédits)"


class DettePedagogique(models.Model):
    """
    ECUE non réussie (note < 10) - À REPRENDRE
    """
    class Statut(models.TextChoices):
        ACTIVE = 'ACTIVE', 'Active (à reprendre)'
        EN_COURS = 'EN_COURS', 'En cours de reprise'
        REGLEE = 'REGLEE', 'Réglée (crédit capitalisé)'
        ABANDONNEE = 'ABANDONNEE', 'Abandonnée'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Étudiant et ECUE échouée
    etudiant = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='dettes_pedagogiques',
        limit_choices_to={'role': 'ETUDIANT'}
    )
    ecue = models.ForeignKey(
        'maquettes.ECUE',
        on_delete=models.CASCADE,
        related_name='dettes'
    )
    
    # Informations de l'échec
    annee_echec = models.ForeignKey(
        'core.AnneeAcademique',
        on_delete=models.CASCADE,
        related_name='dettes_generees'
    )
    note_echec = models.DecimalField(max_digits=5, decimal_places=2)
    
    # Statut
    statut = models.CharField(
        max_length=20,
        choices=Statut.choices,
        default=Statut.ACTIVE
    )
    
    # Lien vers réglement (si applicable)
    credit_capitalise_reglement = models.ForeignKey(
        CreditCapitalise,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='dette_reglee',
        help_text="Crédit qui a réglé cette dette"
    )
    
    # Suivi
    date_creation = models.DateTimeField(auto_now_add=True)
    date_reglement = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        verbose_name = 'Dette Pédagogique'
        verbose_name_plural = 'Dettes Pédagogiques'
        ordering = ['-date_creation']
        indexes = [
            models.Index(fields=['etudiant', 'statut']),
        ]
    
    def __str__(self):
        return f"{self.etudiant.matricule} - {self.ecue} - {self.get_statut_display()}"


class Inscription(models.Model):
    """
    Inscription d'un étudiant pour une année (nouveau ou ré-inscription)
    """
    class TypeInscription(models.TextChoices):
        NOUVEAU = 'NOUVEAU', 'Nouveau bachelier'
        REINSCRIPTION = 'REINSCRIPTION', 'Ré-inscription'
        REINSCRIPTION_DETTES = 'REINSCRIPTION_DETTES', 'Ré-inscription avec dettes'
        TRANSFERT = 'TRANSFERT', 'Transfert externe'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Étudiant
    etudiant = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='inscriptions',
        limit_choices_to={'role': 'ETUDIANT'}
    )
    
    # Type et dossier
    type_inscription = models.CharField(
        max_length=30,
        choices=TypeInscription.choices
    )
    dossier_academique = models.OneToOneField(
        DossierAcademique,
        on_delete=models.CASCADE,
        related_name='inscription'
    )
    
    # Héritage crédits (pour ré-inscription)
    credits_capitalises_apportes = models.ManyToManyField(
        CreditCapitalise,
        blank=True,
        related_name='inscriptions_utilisees'
    )
    dettes_a_reprendre = models.ManyToManyField(
        DettePedagogique,
        blank=True,
        related_name='inscriptions_concernees'
    )
    
    # Dossier précédent (tracabilité)
    dossier_precedent = models.ForeignKey(
        DossierAcademique,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='inscription_suivante'
    )
    
    # Frais
    montant_scolarite = models.DecimalField(max_digits=10, decimal_places=2)
    montant_paye = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    
    # Métadonnées
    date_inscription = models.DateTimeField(auto_now_add=True)
    inscrit_par = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='inscriptions_effectuees'
    )
    
    class Meta:
        verbose_name = 'Inscription'
        verbose_name_plural = 'Inscriptions'
        ordering = ['-date_inscription']
    
    def __str__(self):
        return f"{self.etudiant.matricule} - {self.dossier_academique.annee_academique} ({self.get_type_inscription_display()})"

    @property
    def solde_restant(self):
        return self.montant_scolarite - self.montant_paye


class FicheInscription(models.Model):
    """
    Fiche d'inscription détaillée - Données complètes de l'étudiant
    Immuable après validation (CRU D pour admin uniquement)
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # Lien vers inscription
    inscription = models.OneToOneField(
        Inscription,
        on_delete=models.CASCADE,
        related_name='fiche'
    )

    # ============================================
    # SECTION 1: IDENTITÉ (héritée de Utilisateur)
    # ============================================
    # Ces champs sont copiés au moment de la création pour historisation
    nom = models.CharField(max_length=150)
    prenom = models.CharField(max_length=150)
    date_naissance = models.DateField()
    lieu_naissance = models.CharField(max_length=150)
    sexe = models.CharField(max_length=10, choices=[('M', 'Masculin'), ('F', 'Féminin')])
    nationalite = models.CharField(max_length=100, default='Ivoirienne')
    numero_cni = models.CharField(max_length=50, blank=True, verbose_name="Numéro CNI/Passeport")

    # ============================================
    # SECTION 2: CONTACT
    # ============================================
    telephone = models.CharField(max_length=20)
    email = models.EmailField()
    adresse = models.TextField()
    ville = models.CharField(max_length=100)
    quartier = models.CharField(max_length=100, blank=True)

    # ============================================
    # SECTION 3: TUTEUR/RESPONSABLE (obligatoire)
    # ============================================
    tuteur_nom = models.CharField(max_length=150)
    tuteur_prenom = models.CharField(max_length=150)
    tuteur_telephone = models.CharField(max_length=20)
    tuteur_email = models.EmailField(blank=True)
    tuteur_profession = models.CharField(max_length=100, blank=True)
    tuteur_adresse = models.TextField(blank=True)
    tuteur_lien = models.CharField(max_length=50, choices=[
        ('PERE', 'Père'),
        ('MERE', 'Mère'),
        ('FRERE', 'Frère'),
        ('SOEUR', 'Sœur'),
        ('ONCLE', 'Oncle'),
        ('TANTE', 'Tante'),
        ('TUTEUR', 'Tuteur légal'),
        ('AUTRE', 'Autre'),
    ])

    # ============================================
    # SECTION 4: PARCOURS ACADÉMIQUE
    # ============================================
    # Bac
    serie_bac = models.CharField(max_length=20, verbose_name="Série Bac")
    mention_bac = models.CharField(max_length=50)
    annee_bac = models.PositiveIntegerField()
    etablissement_bac = models.CharField(max_length=200)
    pays_bac = models.CharField(max_length=100, default='Côte d\'Ivoire')
    numero_table = models.CharField(max_length=20, blank=True)

    # Études supérieures antérieures (si transfert ou redoublement)
    etablissement_precedent = models.CharField(max_length=200, blank=True)
    filiere_precedente = models.CharField(max_length=100, blank=True)
    niveau_precedent = models.CharField(max_length=10, blank=True)
    annee_precedente = models.CharField(max_length=9, blank=True, help_text="Ex: 2023-2024")
    motif_transfert = models.TextField(blank=True)

    # ============================================
    # SECTION 5: INSCRIPTION UIST-2ITS
    # ============================================
    filiere = models.ForeignKey('academic.Filiere', on_delete=models.CASCADE)
    niveau_entree = models.CharField(max_length=10, choices=[
        ('L1', 'Licence 1'),
        ('L2', 'Licence 2'),
        ('L3', 'Licence 3'),
        ('M1', 'Master 1'),
        ('M2', 'Master 2'),
        ('BTS1', 'BTS 1ère année'),
        ('BTS2', 'BTS 2ème année'),
    ])
    campus = models.ForeignKey('core.Campus', on_delete=models.CASCADE)

    # ============================================
    # SECTION 6: INFORMATIONS MÉDICALES
    # ============================================
    groupe_sanguin = models.CharField(max_length=5, blank=True, choices=[
        ('A+', 'A+'), ('A-', 'A-'),
        ('B+', 'B+'), ('B-', 'B-'),
        ('AB+', 'AB+'), ('AB-', 'AB-'),
        ('O+', 'O+'), ('O-', 'O-'),
    ])
    allergies = models.TextField(blank=True, help_text="Allergies connues")
    maladies_chroniques = models.TextField(blank=True)
    traitement_en_cours = models.TextField(blank=True)
    contact_urgence_nom = models.CharField(max_length=150, blank=True)
    contact_urgence_tel = models.CharField(max_length=20, blank=True)

    # ============================================
    # SECTION 7: DOCUMENTS (fichiers joints)
    # ============================================
    photo_identite = models.FileField(upload_to='inscriptions/photos/%Y/')
    copie_bac = models.FileField(upload_to='inscriptions/documents/%Y/', verbose_name="Copie diplôme Bac")
    copie_naissance = models.FileField(upload_to='inscriptions/documents/%Y/', verbose_name="Extrait naissance")
    copie_nationalite = models.FileField(upload_to='inscriptions/documents/%Y/', blank=True, verbose_name="Certificat nationalité")
    bulletin_precedent = models.FileField(upload_to='inscriptions/documents/%Y/', blank=True)

    # ============================================
    # SECTION 8: INFORMATIONS COMPLÉMENTAIRES
    # ============================================
    situation_matrimoniale = models.CharField(max_length=20, blank=True, choices=[
        ('CELIBATAIRE', 'Célibataire'),
        ('MARIE', 'Marié(e)'),
        ('VEUF', 'Veuf/Veuve'),
        ('DIVORCE', 'Divorcé(e)'),
    ])
    nb_enfants = models.PositiveIntegerField(default=0)
    profession_actuelle = models.CharField(max_length=100, blank=True)
    employeur = models.CharField(max_length=150, blank=True)
    bourse_demande = models.BooleanField(default=False, help_text="Demande de bourse")
    sport_pratique = models.CharField(max_length=100, blank=True)
    loisirs = models.TextField(blank=True)

    # ============================================
    # STATUT & VALIDATION
    # ============================================
    class Statut(models.TextChoices):
        BROUILLON = 'BROUILLON', 'Brouillon (en cours de saisie)'
        COMPLETE = 'COMPLETE', 'Complète (en attente validation)'
        VALIDEE = 'VALIDEE', 'Validée (inscription confirmée)'
        REFUSEE = 'REFUSEE', 'Refusée'

    statut = models.CharField(max_length=20, choices=Statut.choices, default=Statut.BROUILLON)
    validee_par = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='fiches_validees',
        limit_choices_to={'role__in': ['DIRECTEUR', 'SCOLARITE']}
    )
    date_validation = models.DateTimeField(null=True, blank=True)

    # Commentaires scolarité
    commentaire_scolarite = models.TextField(blank=True)

    # Métadonnées
    date_creation = models.DateTimeField(auto_now_add=True)
    date_modification = models.DateTimeField(auto_now=True)
    cree_par = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='fiches_crees'
    )

    class Meta:
        verbose_name = 'Fiche d\'Inscription'
        verbose_name_plural = 'Fiches d\'Inscription'
        ordering = ['-date_creation']
        permissions = [
            ('valider_fiche', 'Peut valider une fiche d\'inscription'),
        ]

    def __str__(self):
        return f"Fiche {self.prenom} {self.nom} - {self.filiere.code} {self.niveau_entree}"
