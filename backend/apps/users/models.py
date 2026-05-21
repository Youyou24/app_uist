"""
Modèles Users - Utilisateur multi-rôles avec matricule unique
Source: architecture-v2.md Section 4.1 + stories-completes.md Section E02

Hiérarchie des 10 rôles:
0. SUPER_ADMIN - Infrastructure technique
1. DG - Directeur Général (multi-campus lecture)
2. DIRECTEUR - Directeur d'Établissement (son campus complet)
3. SCOLARITE - Administration scolarité
4. COMPTABILITE - Administration comptabilité  
5. COMMUNICATION - Administration communication
6. RH - Ressources Humaines
7. ENSEIGNANT - Corps professoral
8. ETUDIANT - Étudiant
9. PARENT - Parent/Tuteur
"""

import uuid
import random
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.conf import settings
from django.core.validators import RegexValidator, MinLengthValidator
from django.utils.translation import gettext_lazy as _


class Utilisateur(AbstractUser):
    """
    Modèle utilisateur custom avec 10 rôles hiérarchiques
    Matricule: unique et immuable (même en cas de redoublement)
    """
    
    # ============================================
    # RÔLES HIÉRARCHIQUES
    # ============================================
    
    class Role(models.TextChoices):
        SUPER_ADMIN = 'SUPER_ADMIN', _('Super Admin Technique')
        DG = 'DG', _('Directeur Général')
        DIRECTEUR = 'DIRECTEUR', _('Directeur d\'Établissement')
        SCOLARITE = 'SCOLARITE', _('Scolarité')
        COMPTABILITE = 'COMPTABILITE', _('Comptabilité')
        COMMUNICATION = 'COMMUNICATION', _('Communication')
        RH = 'RH', _('Ressources Humaines')
        ENSEIGNANT = 'ENSEIGNANT', _('Enseignant')
        ETUDIANT = 'ETUDIANT', _('Étudiant')
        PARENT = 'PARENT', _('Parent/Tuteur')
    
    # ============================================
    # CHAMPS D'IDENTIFICATION
    # ============================================
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Matricule: IMMUABLE, unique, généré automatiquement
    # Format: XX-AAAA-FILI-NNNN (étudiants) ou ROLE-AAAA-NNN (admin)
    matricule = models.CharField(
        max_length=20,
        unique=True,
        validators=[RegexValidator(r'^[A-Z0-9-]+$', 'Format matricule invalide')],
        help_text="Ex: KB-2024-DAWM-0001 ou DG-2024-891",
        db_index=True
    )
    
    # Rôle dans la hiérarchie
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.ETUDIANT,
        db_index=True
    )
    
    # ============================================
    # PROFIL
    # ============================================
    
    # Photo de profil
    photo = models.ImageField(
        upload_to='users/photos/%Y/%m/',
        blank=True,
        null=True,
        help_text="Photo d'identité"
    )
    
    # Coordonnées
    telephone = models.CharField(
        max_length=20,
        blank=True,
        validators=[RegexValidator(r'^[0-9+\s-]+$', 'Format téléphone invalide')]
    )
    
    # Informations personnelles
    date_naissance = models.DateField(null=True, blank=True)
    lieu_naissance = models.CharField(max_length=150, blank=True)
    sexe = models.CharField(
        max_length=10,
        choices=[
            ('M', 'Masculin'),
            ('F', 'Féminin'),
            ('AUTRE', 'Autre')
        ],
        blank=True
    )
    nationalite = models.CharField(
        max_length=100,
        default='Ivoirienne',
        blank=True
    )
    adresse = models.TextField(blank=True)
    
    # ============================================
    # PERIMÈTRE (Campus pour rôles non globaux)
    # ============================================
    
    # NULL pour SUPER_ADMIN et DG (vision multi-campus)
    # Obligatoire pour autres rôles
    campus = models.ForeignKey(
        'core.Campus',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='utilisateurs',
        help_text="Campus d'affectation (NULL pour Super Admin et DG)"
    )
    
    # ============================================
    # ÉTAT
    # ============================================
    
    est_actif = models.BooleanField(
        default=True,
        help_text="Compte actif/inactif"
    )
    
    email_verifie = models.BooleanField(
        default=False,
        help_text="Email confirmé"
    )
    
    # ============================================
    # PRÉFÉRENCES
    # ============================================
    
    # Stockage flexible des préférences utilisateur
    # Ex: {"theme": "light", "langue": "fr", "notifications_email": true}
    preferences = models.JSONField(default=dict, blank=True)
    
    # ============================================
    # MÉTADONNÉES
    # ============================================
    
    date_creation = models.DateTimeField(auto_now_add=True)
    derniere_connexion = models.DateTimeField(null=True, blank=True)
    cree_par = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='utilisateurs_crees'
    )
    
    # ============================================
    # DJANGO CONFIG
    # ============================================
    
    # Utiliser email comme identifiant principal (optionnel, username reste)
    EMAIL_FIELD = 'email'
    USERNAME_FIELD = 'username'  # On garde username, mais email unique
    REQUIRED_FIELDS = ['email', 'first_name', 'last_name']

    # Override email pour forcer unique=True (compatible MySQL)
    email = models.EmailField(
        max_length=191,  # 191 × 4 octets utf8mb4 = 764 < 767 (limite MySQL InnoDB)
        unique=True,
        verbose_name='adresse email'
    )
    
    class Meta:
        verbose_name = 'Utilisateur'
        verbose_name_plural = 'Utilisateurs'
        ordering = ['last_name', 'first_name']
        indexes = [
            models.Index(fields=['role', 'campus']),
            models.Index(fields=['matricule']),
            models.Index(fields=['est_actif']),
        ]
        constraints = []  # unique email géré via unique=True sur le champ
    
    def __str__(self):
        return f"{self.matricule} - {self.get_full_name()} ({self.get_role_display()})"
    
    def save(self, *args, **kwargs):
        # Forcer majuscules
        if self.matricule:
            self.matricule = self.matricule.upper()
        
        # Valider que DG et SUPER_ADMIN n'ont pas de campus
        if self.role in [self.Role.DG, self.Role.SUPER_ADMIN]:
            self.campus = None
        
        super().save(*args, **kwargs)
    
    # ============================================
    # MÉTHODES DE VÉRIFICATION RÔLES
    # ============================================
    
    @property
    def is_super_admin(self):
        return self.role == self.Role.SUPER_ADMIN
    
    @property
    def is_dg(self):
        return self.role == self.Role.DG
    
    @property
    def is_directeur(self):
        return self.role == self.Role.DIRECTEUR
    
    @property
    def is_scolarite(self):
        return self.role == self.Role.SCOLARITE
    
    @property
    def is_comptabilite(self):
        return self.role == self.Role.COMPTABILITE
    
    @property
    def is_enseignant(self):
        return self.role == self.Role.ENSEIGNANT
    
    @property
    def is_etudiant(self):
        return self.role == self.Role.ETUDIANT
    
    @property
    def is_parent(self):
        return self.role == self.Role.PARENT
    
    @property
    def is_administratif(self):
        """Rôles administratifs (hors enseignant/étudiant/parent)"""
        return self.role in [
            self.Role.SUPER_ADMIN, self.Role.DG, self.Role.DIRECTEUR,
            self.Role.SCOLARITE, self.Role.COMPTABILITE,
            self.Role.COMMUNICATION, self.Role.RH
        ]
    
    # ============================================
    # GÉNÉRATION MATRICULE (Méthodes de classe)
    # ============================================
    
    @classmethod
    def generate_matricule_etudiant(cls, nom, prenom, annee, code_filiere):
        """
        Génère matricule étudiant: XX-AAAA-FILI-NNNN
        Ex: KB-2024-DAWM-0001
        """
        # Initiales
        init_nom = nom[0].upper() if nom else 'X'
        init_prenom = prenom[0].upper() if prenom else 'X'
        
        # Séquence: numéro suivant pour cette filière/année
        prefix = f"{init_nom}{init_prenom}-{annee}-{code_filiere.upper()}"
        
        # Compter existants avec ce prefix
        count = cls.objects.filter(matricule__startswith=prefix).count()
        sequence = count + 1
        
        return f"{prefix}-{sequence:04d}"
    
    @classmethod
    def generate_matricule_admin(cls, role, annee):
        """
        Génère matricule admin: ROLE-AAAA-NNNN
        Ex: DG-2024-891, SCO-2024-001, ENS-2024-0001
        """
        role_map = {
            'SUPER_ADMIN': 'SA',
            'DG': 'DG',
            'DIRECTEUR': 'DIR',
            'SCOLARITE': 'SCO',
            'COMPTABILITE': 'CPT',
            'COMMUNICATION': 'COM',
            'RH': 'RH',
            'ENSEIGNANT': 'ENS'
        }

        code_role = role_map.get(role, 'XXX')
        prefix = f"{code_role}-{annee}"

        # Compter existants avec ce prefix pour numéro séquentiel
        count = cls.objects.filter(matricule__startswith=prefix).count()
        sequence = count + 1

        return f"{prefix}-{sequence:04d}"


class EtudiantProfile(models.Model):
    """
    Profil spécifique étudiant (extension Utilisateur)
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Lien vers utilisateur (OneToOne)
    utilisateur = models.OneToOneField(
        Utilisateur,
        on_delete=models.CASCADE,
        related_name='profile_etudiant',
        limit_choices_to={'role': Utilisateur.Role.ETUDIANT}
    )
    
    # Filière et niveau actuels
    filiere = models.ForeignKey(
        'academic.Filiere',
        on_delete=models.CASCADE,
        related_name='etudiants'
    )
    niveau_actuel = models.ForeignKey(
        'academic.NiveauEtude',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='etudiants_actifs',
        help_text="Niveau actuel (L1, L2, L3, M1, M2, BTS1, BTS2)"
    )
    
    # Situation académique
    class Situation(models.TextChoices):
        ACTIF = 'ACTIF', 'Actif'
        REDOUBLANT = 'REDOUBLANT', 'Redoublant'
        EXCLU = 'EXCLU', 'Exclu'
        DIPLOME = 'DIPLOME', 'Diplômé'
        TRANSFERE = 'TRANSFERE', 'Transféré'
    
    situation = models.CharField(
        max_length=20,
        choices=Situation.choices,
        default=Situation.ACTIF
    )
    
    # Informations Bac
    mention_bac = models.CharField(max_length=50, blank=True)
    serie_bac = models.CharField(
        max_length=20,
        blank=True,
        help_text="A, C, D, G, TI..."
    )
    annee_bac = models.PositiveIntegerField(null=True, blank=True)
    etablissement_bac = models.CharField(max_length=200, blank=True)
    numero_table = models.CharField(max_length=20, blank=True)
    
    # Métadonnées
    date_creation = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = 'Profil Étudiant'
        verbose_name_plural = 'Profils Étudiants'
    
    def __str__(self):
        niveau = self.niveau_actuel.code if self.niveau_actuel else 'N/A'
        return f"{self.utilisateur.matricule} - {self.filiere.code} {niveau}"


class EnseignantProfile(models.Model):
    """
    Profil spécifique enseignant (extension Utilisateur)
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    utilisateur = models.OneToOneField(
        Utilisateur,
        on_delete=models.CASCADE,
        related_name='profile_enseignant',
        limit_choices_to={'role': Utilisateur.Role.ENSEIGNANT}
    )
    
    # Grade académique
    class Grade(models.TextChoices):
        ASSISTANT = 'ASSISTANT', 'Assistant'
        CHARGE_COURS = 'CHARGE', 'Chargé de Cours'
        MAITRE_CONF = 'MC', 'Maître de Conférences'
        PROFESSEUR = 'PROFESSEUR', 'Professeur'
        VACATAIRE = 'VACATAIRE', 'Vacataire'
        PROFESSIONNEL = 'PRO', 'Professionnel'
    
    grade = models.CharField(
        max_length=20,
        choices=Grade.choices,
        default=Grade.ASSISTANT
    )
    
    # Spécialité
    specialite = models.CharField(max_length=200, blank=True)
    diplome_max = models.CharField(
        max_length=150,
        blank=True,
        help_text="Ex: Doctorat en Informatique"
    )
    
    # Contrat
    class TypeContrat(models.TextChoices):
        PERMANENT = 'PERMANENT', 'Permanent'
        CDD = 'CDD', 'CDD'
        VACATAIRE = 'VACATAIRE', 'Vacataire'
    
    type_contrat = models.CharField(
        max_length=20,
        choices=TypeContrat.choices,
        default=TypeContrat.PERMANENT
    )
    
    # Service (pour vacataires)
    etablissement_origine = models.CharField(
        max_length=200,
        blank=True,
        help_text="Pour vacataires extérieurs"
    )
    
    # Quota horaire
    heures_service_annuel = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        default=192.0,
        help_text="Quota horaire annuel (heures)"
    )
    
    heures_effectuees = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        default=0.0
    )
    
    salaire_horaire = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Pour calcul paie vacataires (FCFA)"
    )
    
    # Métadonnées
    date_prise_poste = models.DateField(null=True, blank=True)
    date_creation = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = 'Profil Enseignant'
        verbose_name_plural = 'Profils Enseignants'
    
    def __str__(self):
        return f"{self.utilisateur.get_full_name()} - {self.get_grade_display()}"
    
    @property
    def heures_restantes(self):
        return self.heures_service_annuel - self.heures_effectuees
    
    @property
    def est_vacataire(self):
        return self.type_contrat == self.TypeContrat.VACATAIRE


class LienParentEtudiant(models.Model):
    """
    Liaison entre un compte parent et un ou plusieurs étudiants
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    parent = models.ForeignKey(
        Utilisateur,
        on_delete=models.CASCADE,
        related_name='liens_enfants',
        limit_choices_to={'role': Utilisateur.Role.PARENT}
    )
    
    etudiant = models.ForeignKey(
        EtudiantProfile,
        on_delete=models.CASCADE,
        related_name='liens_parents'
    )
    
    RELATION_CHOICES = [
        ('PERE', 'Père'),
        ('MERE', 'Mère'),
        ('TUTEUR', 'Tuteur'),
        ('AUTRE', 'Autre'),
    ]
    
    relation = models.CharField(max_length=20, choices=RELATION_CHOICES)
    contact = models.CharField(
        max_length=30,
        blank=True,
        help_text="Numéro de téléphone / contact direct du parent pour cet étudiant"
    )
    est_actif = models.BooleanField(default=True)
    date_creation = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = 'Lien Parent-Étudiant'
        verbose_name_plural = 'Liens Parents-Étudiants'
        unique_together = ['parent', 'etudiant']

    def __str__(self):
        return f"{self.parent.get_full_name()} - {self.etudiant.utilisateur.get_full_name()} ({self.get_relation_display()})"


class Parrainage(models.Model):
    """
    Système de parrainage entre étudiants (tutorat par les anciens)
    Objectif: Aider les nouveaux étudiants (L1/M1) à s'intégrer

    Règles métier:
    - Parrain: niveau >= L2 (a déjà validé une année)
    - Filleul: nouveau étudiant (L1/M1/BTS1) ou étudiant redoublant
    - Relation unique par année académique
    - Un parrain peut avoir plusieurs filleuls (max 5)
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # Relation académique
    annee_academique = models.ForeignKey(
        'core.AnneeAcademique',
        on_delete=models.CASCADE,
        related_name='parrainages'
    )

    # Parrain (mentor) - étudiant niveau >= L2
    parrain = models.ForeignKey(
        EtudiantProfile,
        on_delete=models.CASCADE,
        related_name='filleuls',
        limit_choices_to={
            'niveau_actuel__in': ['L2', 'L3', 'M1', 'M2', 'BTS2'],
            'situation': 'ACTIF'
        }
    )

    # Filleul (mentoré) - nouveau étudiant ou redoublant
    filleul = models.OneToOneField(
        EtudiantProfile,
        on_delete=models.CASCADE,
        related_name='parrain',
        limit_choices_to={
            'niveau_actuel__in': ['L1', 'M1', 'BTS1', 'L2', 'L3', 'M2', 'BTS2']
        }
    )

    # Statut du parrainage
    class Statut(models.TextChoices):
        ACTIF = 'ACTIF', 'Actif'
        EN_ATTENTE = 'EN_ATTENTE', 'En attente de confirmation'
        TERMINE = 'TERMINE', 'Terminé (année terminée)'
        ABANDON = 'ABANDON', 'Abandonné'

    statut = models.CharField(
        max_length=20,
        choices=Statut.choices,
        default=Statut.EN_ATTENTE
    )

    # Affinité/matching
    class TypeParrainage(models.TextChoices):
        AUTOMATIQUE = 'AUTO', 'Attribution automatique (même filière)'
        MANUEL = 'MANUEL', 'Attribution manuelle (scolarité)'
        CHOIX = 'CHOIX', 'Choix du filleul'

    type_parrainage = models.CharField(
        max_length=20,
        choices=TypeParrainage.choices,
        default=TypeParrainage.AUTOMATIQUE
    )

    # Points de contact
    nb_rencontres = models.PositiveIntegerField(default=0)
    derniere_rencontre = models.DateTimeField(null=True, blank=True)
    notes_rencontres = models.TextField(blank=True, help_text="Compte-rendu des échanges")

    # Évaluation du parrainage
    note_parrain = models.PositiveSmallIntegerField(
        null=True, blank=True,
        help_text="Note 1-5 donnée par le filleul"
    )
    commentaire_filleul = models.TextField(blank=True)

    # Attribution par
    attribue_par = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='parrainages_attribues',
        limit_choices_to={'role__in': ['DIRECTEUR', 'SCOLARITE']}
    )

    # Métadonnées
    date_creation = models.DateTimeField(auto_now_add=True)
    date_activation = models.DateTimeField(null=True, blank=True)
    date_fin = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = 'Parrainage'
        verbose_name_plural = 'Parrainages'
        unique_together = ['filleul', 'annee_academique']  # Un seul parrain par an
        ordering = ['-annee_academique__libelle', 'parrain__utilisateur__last_name']
        constraints = [
            models.CheckConstraint(
                check=~models.Q(parrain=models.F('filleul')),
                name='parrain_different_filleul'
            ),
        ]

    def __str__(self):
        return f"{self.parrain.utilisateur.get_full_name()} → {self.filleul.utilisateur.get_full_name()} ({self.annee_academique})"

    def clean(self):
        from django.core.exceptions import ValidationError

        # Vérifier que parrain et filleul ne sont pas la même personne
        if self.parrain == self.filleul:
            raise ValidationError("Un étudiant ne peut pas être son propre parrain.")

        # Vérifier que le parrain est bien plus avancé que le filleul
        niveau_ordre = {'L1': 1, 'BTS1': 1, 'L2': 2, 'BTS2': 2, 'L3': 3, 'M1': 4, 'M2': 5}
        niveau_parrain = niveau_ordre.get(self.parrain.niveau_actuel, 0)
        niveau_filleul = niveau_ordre.get(self.filleul.niveau_actuel, 0)

        if niveau_parrain <= niveau_filleul and self.type_parrainage != 'MANUEL':
            raise ValidationError(
                f"Le parrain ({self.parrain.niveau_actuel}) doit être d'un niveau supérieur au filleul ({self.filleul.niveau_actuel})."
            )

        # Vérifier que les étudiants sont dans la même filière (sauf si attribution manuelle)
        if self.type_parrainage == 'AUTOMATIQUE' and self.parrain.filiere != self.filleul.filiere:
            raise ValidationError(
                "En mode automatique, le parrainage doit être dans la même filière."
            )

        # Vérifier le nombre max de filleuls (5 par parrain)
        if self._state.adding and self.statut == 'ACTIF':
            nb_actuels = Parrainage.objects.filter(
                parrain=self.parrain,
                annee_academique=self.annee_academique,
                statut='ACTIF'
            ).count()
            if nb_actuels >= 5:
                raise ValidationError(f"Ce parrain a déjà atteint la limite de 5 filleuls pour cette année.")
