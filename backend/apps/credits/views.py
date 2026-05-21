"""
Views Credits - DossierAcademique, CreditCapitalise, DettePedagogique
URLs: /api/v1/credits/
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import DossierAcademique, CreditCapitalise, DettePedagogique, Inscription, FicheInscription
from .serializers import (
    DossierAcademiqueSerializer, DossierAcademiqueListSerializer,
    CreditCapitaliseSerializer, DettePedagogiqueSerializer,
    InscriptionSerializer, FicheInscriptionSerializer, FicheInscriptionListSerializer
)
from .services import CreditCalculator, ArchivageService, CREDITS_MIN_SEMESTRE
from apps.users.permissions import IsDirecteur, IsAdministratif


class DossierAcademiqueViewSet(viewsets.ModelViewSet):
    """
    CRUD DossierAcademique
    - Directeur/Scolarité: CRUD sur leur campus
    - Étudiant: Lecture de son dossier
    - Actions: bilan (calcul temps réel), cloturer
    Règle CAMES CI: 30 crédits/semestre, 60/an, 80% pour passage avec dettes
    """
    queryset = DossierAcademique.objects.all()
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['annee_academique', 'decision', 'statut', 'maquette_campus', 'etudiant']
    search_fields = ['etudiant__matricule', 'etudiant__last_name']
    ordering = ['-annee_academique__libelle']

    def get_serializer_class(self):
        if self.action == 'list':
            return DossierAcademiqueListSerializer
        return DossierAcademiqueSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'cloturer']:
            return [IsAdministratif()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = DossierAcademique.objects.all().select_related(
            'etudiant', 'annee_academique', 'maquette_campus'
        )

        if user.role == 'ETUDIANT':
            return queryset.filter(etudiant=user)

        if user.role in ['DIRECTEUR', 'SCOLARITE'] and user.campus:
            return queryset.filter(etudiant__campus=user.campus)

        return queryset

    @action(detail=True, methods=['get'])
    def bilan(self, request, pk=None):
        """
        GET /api/v1/credits/dossiers/{id}/bilan/
        Calcul temps réel des crédits et décision provisoire
        """
        dossier = self.get_object()
        resultat = CreditCalculator.determiner_decision_annuelle(dossier)

        return Response({
            'dossier_id': str(dossier.id),
            'etudiant': dossier.etudiant.matricule,
            'annee': dossier.annee_academique.libelle,
            'bilan_s1': {
                **resultat['bilan_s1'],
                'seuil_validation': CREDITS_MIN_SEMESTRE,
                'valide': resultat['bilan_s1']['semestre_valide']
            },
            'bilan_s2': {
                **resultat['bilan_s2'],
                'seuil_validation': CREDITS_MIN_SEMESTRE,
                'valide': resultat['bilan_s2']['semestre_valide']
            },
            'total_credits_valides': resultat['total_credits_valides'],
            'total_credits_requis': resultat['total_credits_requis'],
            'taux_reussite': resultat['taux_reussite'],
            'decision_provisoire': resultat['decision']
        })

    @action(detail=True, methods=['post'])
    def cloturer(self, request, pk=None):
        """
        POST /api/v1/credits/dossiers/{id}/cloturer/
        Clôture le dossier: capitalise crédits, crée dettes, décision finale
        """
        dossier = self.get_object()

        if dossier.statut == 'CLOTURE':
            return Response(
                {'error': 'Ce dossier est déjà clôturé.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        resultat = ArchivageService.cloturer_dossier(dossier)

        return Response({
            'status': 'Dossier clôturé',
            'decision': resultat['decision'],
            'total_credits_valides': resultat['total_credits_valides'],
            'total_credits_requis': resultat['total_credits_requis'],
            'taux_reussite': resultat['taux_reussite']
        })

    @action(detail=False, methods=['get'])
    def mon_dossier(self, request):
        """
        GET /api/v1/credits/dossiers/mon-dossier/
        Dossier de l'étudiant connecté (année active)
        """
        if not request.user.is_etudiant:
            return Response(
                {'error': 'Réservé aux étudiants.'},
                status=status.HTTP_403_FORBIDDEN
            )

        dossier = DossierAcademique.objects.filter(
            etudiant=request.user,
            statut='ACTIF'
        ).select_related('annee_academique', 'maquette_campus').first()

        if not dossier:
            return Response(
                {'error': 'Aucun dossier actif trouvé.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = DossierAcademiqueSerializer(dossier)
        return Response(serializer.data)


class CreditCapitaliseViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Lecture seule des crédits capitalisés
    - Étudiant: ses propres crédits
    - Scolarité/Directeur: crédits de leur campus
    """
    serializer_class = CreditCapitaliseSerializer
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['annee_acquisition', 'etudiant']
    ordering = ['-date_acquisition']

    def get_queryset(self):
        user = self.request.user
        queryset = CreditCapitalise.objects.all().select_related(
            'ecue__ecue_maquette', 'annee_acquisition'
        )

        if user.role == 'ETUDIANT':
            return queryset.filter(etudiant=user)

        if user.role in ['DIRECTEUR', 'SCOLARITE'] and user.campus:
            return queryset.filter(etudiant__campus=user.campus)

        return queryset


class DettePedagogiqueViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Lecture des dettes pédagogiques
    """
    serializer_class = DettePedagogiqueSerializer
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['statut', 'annee_echec', 'etudiant']
    ordering = ['-date_creation']

    def get_queryset(self):
        user = self.request.user
        queryset = DettePedagogique.objects.all().select_related(
            'ecue__ecue_maquette', 'annee_echec'
        )

        if user.role == 'ETUDIANT':
            return queryset.filter(etudiant=user)

        if user.role in ['DIRECTEUR', 'SCOLARITE'] and user.campus:
            return queryset.filter(etudiant__campus=user.campus)

        return queryset


class InscriptionViewSet(viewsets.ModelViewSet):
    """
    CRUD Inscriptions
    - Directeur/Scolarité: CRUD inscriptions de leur campus
    - Action: inscrire_etudiant - Crée automatiquement le DossierAcademique
    """
    queryset = Inscription.objects.all()
    serializer_class = InscriptionSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['type_inscription', 'etudiant', 'dossier_academique__annee_academique']
    search_fields = ['etudiant__matricule', 'etudiant__last_name']
    ordering = ['-date_inscription']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'inscrire_etudiant']:
            return [IsAdministratif()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = Inscription.objects.all().select_related(
            'etudiant', 'dossier_academique', 'dossier_academique__annee_academique'
        )

        if user.role in ['DIRECTEUR', 'SCOLARITE'] and user.campus:
            return queryset.filter(etudiant__campus=user.campus)

        if user.role == 'ETUDIANT':
            return queryset.filter(etudiant=user)

        return queryset

    @action(detail=False, methods=['post'])
    def inscrire_etudiant(self, request):
        """
        POST /api/v1/credits/inscriptions/inscrire-etudiant/
        Inscrit un étudiant et crée automatiquement son DossierAcademique
        Body: {
            etudiant_id: UUID,
            maquette_campus_id: UUID,
            annee_academique_id: UUID,
            type_inscription: 'NOUVEAU' | 'REINSCRIPTION' | 'REINSCRIPTION_DETTES' | 'TRANSFERT',
            montant_scolarite: number
        }
        """
        from apps.maquettes.models import MaquetteCampus
        from apps.core.models import AnneeAcademique
        from apps.users.models import Utilisateur

        etudiant_id = request.data.get('etudiant_id')
        maquette_campus_id = request.data.get('maquette_campus_id')
        annee_academique_id = request.data.get('annee_academique_id')
        type_inscription = request.data.get('type_inscription', 'NOUVEAU')
        montant_scolarite = request.data.get('montant_scolarite', 0)

        # Validation des champs requis
        if not all([etudiant_id, maquette_campus_id, annee_academique_id]):
            return Response(
                {'error': 'etudiant_id, maquette_campus_id et annee_academique_id sont requis'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            etudiant = Utilisateur.objects.get(id=etudiant_id, role='ETUDIANT')
            maquette = MaquetteCampus.objects.get(id=maquette_campus_id)
            annee = AnneeAcademique.objects.get(id=annee_academique_id)
        except (Utilisateur.DoesNotExist, MaquetteCampus.DoesNotExist, AnneeAcademique.DoesNotExist) as e:
            return Response(
                {'error': f'Ressource non trouvée: {str(e)}'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Vérifier que la maquette est active
        if maquette.statut != 'ACTIVE':
            return Response(
                {'error': f'La maquette doit être ACTIVE pour l\'inscription. Statut actuel: {maquette.statut}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Vérifier qu'un dossier n'existe pas déjà
        existing = DossierAcademique.objects.filter(
            etudiant=etudiant,
            annee_academique=annee
        ).first()

        if existing:
            return Response(
                {'error': f'L\'étudiant a déjà un dossier pour cette année: {existing.id}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Créer le DossierAcademique
        dossier = DossierAcademique.objects.create(
            etudiant=etudiant,
            annee_academique=annee,
            maquette_campus=maquette,
            statut='ACTIF'
        )

        # Créer l'Inscription
        inscription = Inscription.objects.create(
            etudiant=etudiant,
            type_inscription=type_inscription,
            dossier_academique=dossier,
            montant_scolarite=montant_scolarite,
            inscrit_par=request.user
        )

        return Response({
            'status': 'Inscription créée avec succès',
            'inscription_id': str(inscription.id),
            'dossier_id': str(dossier.id),
            'etudiant': etudiant.matricule,
            'maquette': str(maquette),
            'annee': annee.libelle
        }, status=status.HTTP_201_CREATED)


class FicheInscriptionViewSet(viewsets.ModelViewSet):
    """
    CRUD Fiches d'Inscription
    - Scolarité/Directeur: CRUD + validation
    - Étudiant: Lecture seule de sa fiche
    - Parent: Lecture des fiches de ses enfants
    Règles:
    - Une fiche par inscription
    - Immuable après validation (sauf commentaires scolarité)
    """
    queryset = FicheInscription.objects.all()
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['statut', 'filiere', 'campus', 'niveau_entree']
    search_fields = ['nom', 'prenom', 'numero_cni', 'telephone']
    ordering = ['-date_creation']

    def get_serializer_class(self):
        if self.action == 'list':
            return FicheInscriptionListSerializer
        return FicheInscriptionSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'valider', 'refuser']:
            return [IsAdministratif()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = FicheInscription.objects.all()

        # Étudiant: sa fiche uniquement
        if user.is_etudiant:
            queryset = queryset.filter(inscription__etudiant=user)

        # Parent: fiches de ses enfants
        elif user.is_parent:
            from apps.users.models import LienParentEtudiant
            enfants_ids = LienParentEtudiant.objects.filter(
                parent=user, est_actif=True
            ).values_list('etudiant__utilisateur_id', flat=True)
            queryset = queryset.filter(inscription__etudiant_id__in=enfants_ids)

        # Directeur: son campus uniquement
        elif user.is_directeur:
            queryset = queryset.filter(campus=user.campus)

        return queryset.select_related(
            'inscription__etudiant', 'filiere', 'campus', 'validee_par'
        )

    @action(detail=True, methods=['post'])
    def valider(self, request, pk=None):
        """POST /api/v1/credits/fiches/{id}/valider/ - Valider une fiche d'inscription"""
        from django.utils import timezone

        fiche = self.get_object()

        if fiche.statut != FicheInscription.Statut.COMPLETE:
            return Response(
                {'error': f"La fiche doit être complète pour être validée. Statut actuel: {fiche.statut}"},
                status=status.HTTP_400_BAD_REQUEST
            )

        fiche.statut = FicheInscription.Statut.VALIDEE
        fiche.validee_par = request.user
        fiche.date_validation = timezone.now()
        fiche.save()

        return Response({
            'status': 'Fiche validée avec succès',
            'fiche_id': str(fiche.id),
            'date_validation': fiche.date_validation
        })

    @action(detail=True, methods=['post'])
    def refuser(self, request, pk=None):
        """POST /api/v1/credits/fiches/{id}/refuser/ - Refuser une fiche d'inscription"""
        fiche = self.get_object()
        commentaire = request.data.get('commentaire', '')

        fiche.statut = FicheInscription.Statut.REFUSEE
        fiche.commentaire_scolarite = commentaire
        fiche.save()

        return Response({
            'status': 'Fiche refusée',
            'fiche_id': str(fiche.id),
            'commentaire': commentaire
        })
