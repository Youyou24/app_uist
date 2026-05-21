"""
Views Maquettes - Workflow DG crée, Directeur adapte et active
URLs: /api/v1/maquettes/
"""

from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import (
    MaquetteInstitutionnelle, UEMaquette, ECUEMaquette,
    MaquetteCampus, UE, ECUE
)
from .serializers import (
    MaquetteInstitutionnelleSerializer, MaquetteInstitutionnelleListSerializer,
    UEMaquetteSerializer, ECUEMaquetteSerializer,
    MaquetteCampusSerializer, MaquetteCampusListSerializer,
    UESerializer, ECUESerializer
)
from apps.users.permissions import IsDG, IsDirecteur, IsAdministratif


class MaquetteInstitutionnelleViewSet(viewsets.ModelViewSet):
    """
    CRUD Maquettes Institutionnelles (DG uniquement)
    - DG: CRUD complet
    - Directeur: Lecture des maquettes publiées
    - Actions: publier, archiver
    """
    queryset = MaquetteInstitutionnelle.objects.all().select_related('filiere', 'creee_par')
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['statut', 'filiere', 'niveau', 'grade']
    search_fields = ['code', 'nom', 'filiere__code']
    ordering = ['-date_creation']

    def get_serializer_class(self):
        if self.action == 'list':
            return MaquetteInstitutionnelleListSerializer
        return MaquetteInstitutionnelleSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'publier', 'archiver']:
            return [IsDG()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = MaquetteInstitutionnelle.objects.all().select_related('filiere', 'creee_par')

        # Directeur ne voit que les maquettes publiées
        if user.role == 'DIRECTEUR':
            queryset = queryset.filter(statut='PUBLIEE')

        return queryset

    def perform_create(self, serializer):
        serializer.save(creee_par=self.request.user)
    
    def perform_destroy(self, instance):
        """Permettre suppression BROUILLON, bloquer PUBLIEE et adaptée"""
        if instance.statut == 'PUBLIEE':
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Impossible de supprimer une maquette publiée. Archivez-la d'abord.")
        # BROUILLON: autoriser même si des adaptations campus existent (elles seront supprimées en cascade)
        instance.delete()

    @action(detail=True, methods=['post'])
    def publier(self, request, pk=None):
        """
        POST /api/v1/maquettes/institutionnelles/{id}/publier/
        DG publie la maquette → visible par les Directeurs + notification automatique
        """
        maquette = self.get_object()

        if maquette.statut != 'BROUILLON':
            return Response(
                {'error': 'Seules les maquettes en brouillon peuvent être publiées.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            maquette.valider_credits()
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

        maquette.statut = 'PUBLIEE'
        maquette.date_publication = timezone.now()
        maquette.save()

        return Response({
            'status': 'Maquette publiée',
            'total_credits_s1': maquette.total_credits_s1,
            'total_credits_s2': maquette.total_credits_s2
        })

    @action(detail=True, methods=['post'])
    def archiver(self, request, pk=None):
        """
        POST /api/v1/maquettes/institutionnelles/{id}/archiver/
        """
        maquette = self.get_object()
        maquette.statut = 'ARCHIVEE'
        maquette.save()
        return Response({'status': 'Maquette archivée'})


class UEMaquetteViewSet(viewsets.ModelViewSet):
    """
    CRUD UEs dans une maquette institutionnelle (DG)
    Modification permise en BROUILLON et PUBLIEE (avant activation campus)
    """
    serializer_class = UEMaquetteSerializer
    permission_classes = [IsDG]

    def get_queryset(self):
        return UEMaquette.objects.filter(
            maquette_id=self.kwargs['maquette_pk']
        ).prefetch_related('ecues')

    def _check_maquette_modifiable(self):
        """Vérifie que la maquette n'est pas archivée et pas encore activée sur un campus"""
        maquette = MaquetteInstitutionnelle.objects.get(pk=self.kwargs['maquette_pk'])
        if maquette.statut == 'ARCHIVEE':
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Impossible de modifier une maquette archivée.")
        # Bloquer si au moins une maquette campus est ACTIVE (crédits figés)
        if maquette.adaptations_campus.filter(statut='ACTIVE').exists():
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied(
                "Cette maquette est déjà activée sur un campus. Les crédits sont figés."
            )
        return maquette

    def perform_create(self, serializer):
        maquette = self._check_maquette_modifiable()
        serializer.save(maquette=maquette)

    def perform_update(self, serializer):
        self._check_maquette_modifiable()
        serializer.save()

    def perform_destroy(self, instance):
        self._check_maquette_modifiable()
        instance.delete()


class ECUEMaquetteViewSet(viewsets.ModelViewSet):
    """
    CRUD ECUEs dans une UE de maquette (DG)
    Modification permise en BROUILLON et PUBLIEE (avant activation campus)
    """
    serializer_class = ECUEMaquetteSerializer
    permission_classes = [IsDG]

    def get_queryset(self):
        return ECUEMaquette.objects.filter(
            ue_maquette_id=self.kwargs['ue_pk']
        )

    def _check_modifiable(self):
        ue = UEMaquette.objects.select_related('maquette').get(pk=self.kwargs['ue_pk'])
        maquette = ue.maquette
        if maquette.statut == 'ARCHIVEE':
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Impossible de modifier une maquette archivée.")
        if maquette.adaptations_campus.filter(statut='ACTIVE').exists():
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied(
                "Cette maquette est déjà activée sur un campus. Les crédits sont figés."
            )
        return ue

    def perform_create(self, serializer):
        ue = self._check_modifiable()
        serializer.save(ue_maquette=ue)

    def perform_update(self, serializer):
        self._check_modifiable()
        serializer.save()

    def perform_destroy(self, instance):
        self._check_modifiable()
        instance.delete()


class MaquetteCampusViewSet(viewsets.ModelViewSet):
    """
    CRUD Maquettes Campus (Directeur adapte la maquette institutionnelle)
    - Directeur: CRUD sur son campus
    - Actions: activer (fige les crédits)
    """
    queryset = MaquetteCampus.objects.all()
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['statut', 'annee_academique', 'campus']
    ordering = ['-date_creation']

    def get_serializer_class(self):
        if self.action == 'list':
            return MaquetteCampusListSerializer
        return MaquetteCampusSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'activer']:
            return [IsDirecteur()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = MaquetteCampus.objects.all().select_related(
            'maquette_institutionnelle', 'campus', 'annee_academique'
        )

        if user.role == 'DIRECTEUR':
            if user.campus:
                queryset = queryset.filter(campus=user.campus)
            # Si pas de campus, retourner vide pour sécurité
            else:
                return queryset.none()

        return queryset

    @action(detail=False, methods=['get'])
    def ecues_disponibles(self, request):
        """
        GET /api/v1/maquettes/campus/ecues_disponibles/
        Retourne toutes les ECUEs campus disponibles pour l'EDT.
        Uniquement les ECUEs des maquettes campus (BROUILLON ou ACTIVE).
        """
        user = request.user
        ecues_data = []

        if not user.campus:
            return Response({
                'results': [],
                'count': 0,
                'message': "Aucun campus assigné à votre compte. Contactez l'administrateur."
            })

        # ECUEs depuis maquettes campus (BROUILLON ou ACTIVE)
        maquettes_campus = MaquetteCampus.objects.filter(
            campus=user.campus,
            statut__in=['BROUILLON', 'ACTIVE']
        ).prefetch_related('ues__ecues__ecue_maquette', 'ues__ecues__enseignant',
                           'ues__ue_maquette', 'maquette_institutionnelle__filiere')

        for mc in maquettes_campus:
            for ue in mc.ues.all():
                for ecue in ue.ecues.all():
                    # Si l'utilisateur est enseignant, ne retourner que ses ECUE
                    if user.role == 'ENSEIGNANT' and ecue.enseignant != user:
                        continue
                    ecues_data.append({
                        'id': str(ecue.id),
                        'code_ecue': ecue.ecue_maquette.code_ecue,
                        'intitule': ecue.ecue_maquette.intitule,
                        'credits': ecue.credits,
                        'semestre': ue.ue_maquette.semestre,
                        'ue_code': ue.ue_maquette.code_ue,
                        'filiere_code': mc.maquette_institutionnelle.filiere.code,
                        'maquette_campus_id': str(mc.id),
                        'maquette_statut': mc.statut,
                        'enseignant': str(ecue.enseignant.id) if ecue.enseignant else None,
                        'enseignant_nom': ecue.enseignant.get_full_name() if ecue.enseignant else None,
                        'heures_cm': ecue.ecue_maquette.heures_cm,
                        'heures_td': ecue.ecue_maquette.heures_td,
                        'heures_tp': ecue.ecue_maquette.heures_tp,
                        'source': 'campus',
                    })

        if not ecues_data:
            return Response({
                'results': [],
                'count': 0,
                'message': (
                    "Aucune ECUE campus disponible. "
                    "Le Directeur doit d'abord créer une maquette campus depuis une maquette institutionnelle publiée par le DG."
                )
            })

        return Response({'results': ecues_data, 'count': len(ecues_data)})

    def perform_create(self, serializer):
        user = self.request.user
        campus = user.campus

        if not campus:
            from rest_framework.exceptions import ValidationError
            raise ValidationError("Votre compte n'a pas de campus assigné. Contactez l'administrateur.")

        maquette_inst = serializer.validated_data['maquette_institutionnelle']

        if maquette_inst.statut != 'PUBLIEE':
            from rest_framework.exceptions import ValidationError
            raise ValidationError("La maquette institutionnelle doit être publiée.")

        maquette_campus = serializer.save(creee_par=user, campus=campus)
        # Copier les UE/ECUE depuis la maquette institutionnelle
        self._copier_structure(maquette_campus, maquette_inst)

    def _copier_structure(self, maquette_campus, maquette_inst):
        """Copie les UE/ECUE de la maquette institutionnelle vers le campus"""
        for ue_maquette in maquette_inst.ues.all():
            ue = UE.objects.create(
                maquette_campus=maquette_campus,
                ue_maquette=ue_maquette,
                credits=ue_maquette.credits,
                coefficient=ue_maquette.coefficient
            )
            for ecue_maquette in ue_maquette.ecues.all():
                ECUE.objects.create(
                    ue=ue,
                    ecue_maquette=ecue_maquette,
                    credits=ecue_maquette.credits
                )

    @action(detail=True, methods=['post'])
    def activer(self, request, pk=None):
        """
        POST /api/v1/maquettes/campus/{id}/activer/
        Directeur active la maquette → crédits FIGÉS définitivement
        """
        maquette = self.get_object()

        if maquette.statut != 'BROUILLON':
            return Response(
                {'error': 'Seules les maquettes en brouillon peuvent être activées.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        maquette.activer()

        return Response({
            'status': 'Maquette activée - Crédits figés',
            'date_activation': maquette.date_activation,
            'message': 'Les crédits sont maintenant immuables pour cette année académique.'
        })

    @action(detail=True, methods=['post'])
    def assigner_enseignant(self, request, pk=None):
        """
        POST /api/v1/maquettes/campus/{id}/assigner-enseignant/
        Assigner un enseignant à une ECUE
        Body: { ecue_id, enseignant_id }
        """
        maquette = self.get_object()

        if maquette.statut == 'CLOTUREE':
            return Response(
                {'error': 'Maquette clôturée.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        ecue_id = request.data.get('ecue_id')
        enseignant_id = request.data.get('enseignant_id')

        try:
            ecue = ECUE.objects.get(id=ecue_id, ue__maquette_campus=maquette)
            from apps.users.models import Utilisateur
            enseignant = Utilisateur.objects.get(id=enseignant_id, role='ENSEIGNANT')
            ecue.enseignant = enseignant
            ecue.save()
            return Response({'status': f'Enseignant {enseignant.get_full_name()} assigné à {ecue.ecue_maquette.code_ecue}'})
        except ECUE.DoesNotExist:
            return Response({'error': 'ECUE non trouvée'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
