"""
Views Notes - Workflow: Enseignant saisit → Directeur valide
URLs: /api/v1/notes/
"""

from decimal import Decimal
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import Note
from .serializers import NoteSerializer, NoteListSerializer, SaisieNotesBulkSerializer
from apps.users.permissions import IsDirecteur, IsAdministratif


class NoteViewSet(viewsets.ModelViewSet):
    """
    CRUD Notes avec workflow Brouillon → Soumise → Validée

    Permissions:
    - Enseignant: Saisie/modification de ses ECUE (statut BROUILLON)
    - Scolarité: Saisie pour toutes les ECUE du campus
    - Directeur: Validation (SOUMISE → VALIDEE) ou rejet
    - Étudiant/Parent: Lecture des notes VALIDEES uniquement
    """
    queryset = Note.objects.all()
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['statut', 'ecue', 'etudiant', 'dossier_academique', 'type_evaluation']
    search_fields = ['etudiant__matricule', 'etudiant__last_name', 'ecue__ecue_maquette__code_ecue']
    ordering = ['-date_saisie']

    def get_serializer_class(self):
        if self.action == 'list':
            return NoteListSerializer
        return NoteSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'soumettre_ecue']:
            return [IsAuthenticated()]  # Enseignant ou Scolarité
        if self.action in ['valider', 'rejeter', 'publier', 'valider_ecue']:
            return [IsDirecteur()]
        if self.action in ['publier_ecue']:
            return [IsAdministratif()]  # Directeur ou Scolarité
        if self.action in ['destroy']:
            return [IsDirecteur()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = Note.objects.all().select_related(
            'etudiant', 'ecue__ecue_maquette', 'saisie_par', 'validee_par'
        )

        # Étudiant: ses notes PUBLIÉES uniquement (jamais VALIDEE)
        if user.role == 'ETUDIANT':
            return queryset.filter(etudiant=user, statut='PUBLIEE')

        # Parent: notes PUBLIÉES de ses enfants
        if user.role == 'PARENT':
            from apps.users.models import LienParentEtudiant
            enfants_ids = LienParentEtudiant.objects.filter(
                parent=user, est_actif=True
            ).values_list('etudiant__utilisateur_id', flat=True)
            return queryset.filter(etudiant_id__in=enfants_ids, statut='PUBLIEE')

        # Enseignant: ses ECUE uniquement (tous statuts)
        if user.role == 'ENSEIGNANT':
            return queryset.filter(ecue__enseignant=user)

        # Directeur/Scolarité: leur campus (tous statuts sauf PUBLIEE si scolarité... tous)
        if user.role in ['DIRECTEUR', 'SCOLARITE'] and user.campus:
            return queryset.filter(etudiant__campus=user.campus)

        # DG: toutes les notes
        if user.role == 'DG':
            return queryset

        return queryset.none()

    def perform_create(self, serializer):
        user = self.request.user

        # Vérifier que l'enseignant saisit pour ses propres ECUE
        if user.role == 'ENSEIGNANT':
            ecue = serializer.validated_data.get('ecue')
            if ecue and ecue.enseignant != user:
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied("Vous ne pouvez saisir que pour vos propres ECUE.")

        serializer.save(saisie_par=user, statut='BROUILLON')

    def perform_update(self, serializer):
        note = self.get_object()
        # Impossible de modifier une note validée ou publiée
        if note.statut in ['VALIDEE', 'PUBLIEE']:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Une note validée ou publiée ne peut pas être modifiée.")
        serializer.save()

    @action(detail=False, methods=['post'])
    def saisie_bulk(self, request):
        """
        POST /api/v1/notes/saisie-bulk/
        Saisie en masse pour une ECUE (Enseignant ou Scolarité)
        """
        serializer = SaisieNotesBulkSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data
        ecue_id = data['ecue_id']
        type_eval = data['type_evaluation']
        coefficient = data['coefficient']
        notes_data = data['notes']

        from apps.maquettes.models import ECUE
        from apps.credits.models import DossierAcademique
        from apps.users.models import Utilisateur

        try:
            ecue = ECUE.objects.get(id=ecue_id)
        except ECUE.DoesNotExist:
            return Response({'error': 'ECUE non trouvée'}, status=status.HTTP_404_NOT_FOUND)

        # Vérifier permission enseignant
        if request.user.role == 'ENSEIGNANT' and ecue.enseignant != request.user:
            return Response(
                {'error': 'Vous ne pouvez saisir que pour vos propres ECUE.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Scolarité ne saisit que les notes d'examen et de rattrapage (session).
        # Les contrôles continus (DS1, DS2, TP, Projet, etc.) sont saisis par l'enseignant.
        if request.user.role == 'SCOLARITE' and type_eval not in ('Examen', 'Rattrapage'):
            return Response(
                {'error': "La Scolarité ne peut saisir que les notes d'examen et de session de rattrapage."},
                status=status.HTTP_403_FORBIDDEN,
            )

        created = []
        errors = []

        for item in notes_data:
            try:
                etudiant = Utilisateur.objects.get(id=item['etudiant_id'], role='ETUDIANT')

                # Trouver le dossier actif de l'étudiant
                dossier = DossierAcademique.objects.filter(
                    etudiant=etudiant,
                    statut='ACTIF'
                ).first()

                if not dossier:
                    errors.append({
                        'etudiant_id': item['etudiant_id'],
                        'error': 'Aucun dossier actif trouvé'
                    })
                    continue

                note, created_flag = Note.objects.update_or_create(
                    etudiant=etudiant,
                    ecue=ecue,
                    type_evaluation=type_eval,
                    dossier_academique=dossier,
                    defaults={
                        'valeur': Decimal(str(item['valeur'])),
                        'coefficient': coefficient,
                        'saisie_par': request.user,
                        'statut': 'BROUILLON'
                    }
                )
                created.append({
                    'etudiant': etudiant.matricule,
                    'valeur': float(item['valeur']),
                    'action': 'créée' if created_flag else 'mise à jour'
                })

            except Utilisateur.DoesNotExist:
                errors.append({
                    'etudiant_id': item['etudiant_id'],
                    'error': 'Étudiant non trouvé'
                })

        return Response({
            'notes_traitees': len(created),
            'erreurs': len(errors),
            'detail': created,
            'erreurs_detail': errors
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'])
    def soumettre_ecue(self, request):
        """
        POST /api/v1/notes/soumettre-ecue/
        Soumettre toutes les notes d'une ECUE pour validation
        Body: { ecue_id, type_evaluation }
        """
        ecue_id = request.data.get('ecue_id')
        type_eval = request.data.get('type_evaluation')

        notes = Note.objects.filter(
            ecue_id=ecue_id,
            type_evaluation=type_eval,
            statut='BROUILLON'
        )

        if not notes.exists():
            return Response(
                {'error': 'Aucune note en brouillon pour cette ECUE/évaluation.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Vérifier permission enseignant
        if request.user.role == 'ENSEIGNANT':
            notes = notes.filter(ecue__enseignant=request.user)

        count = notes.update(statut='SOUMISE', date_soumission=timezone.now())

        return Response({
            'status': f'{count} notes soumises pour validation',
            'ecue_id': ecue_id,
            'type_evaluation': type_eval
        })

    @action(detail=True, methods=['post'])
    def valider(self, request, pk=None):
        """
        POST /api/v1/notes/{id}/valider/
        Directeur valide une note → déclenche recalcul crédits
        """
        note = self.get_object()

        if note.statut != 'SOUMISE':
            return Response(
                {'error': 'Seules les notes soumises peuvent être validées.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        note.statut = 'VALIDEE'
        note.validee_par = request.user
        note.date_validation = timezone.now()
        note.save()

        # Recalcul automatique du dossier académique (RG-CREDIT-01)
        from apps.credits.services import CreditCalculator
        CreditCalculator.mettre_a_jour_dossier(note.dossier_academique)

        return Response({
            'status': 'Note validée',
            'note_id': str(note.id),
            'valeur': float(note.valeur),
            'etudiant': note.etudiant.matricule
        })

    @action(detail=False, methods=['post'])
    def valider_ecue(self, request):
        """
        POST /api/v1/notes/valider-ecue/
        Directeur valide toutes les notes soumises d'une ECUE
        Body: { ecue_id, type_evaluation }
        """
        ecue_id = request.data.get('ecue_id')
        type_eval = request.data.get('type_evaluation')

        notes = Note.objects.filter(
            ecue_id=ecue_id,
            type_evaluation=type_eval,
            statut='SOUMISE'
        ).select_related('dossier_academique')

        if not notes.exists():
            return Response(
                {'error': 'Aucune note soumise pour cette ECUE/évaluation.'},
                status=status.HTTP_404_NOT_FOUND
            )

        dossiers_a_recalculer = set()

        for note in notes:
            note.statut = 'VALIDEE'
            note.validee_par = request.user
            note.date_validation = timezone.now()
            note.save()
            dossiers_a_recalculer.add(note.dossier_academique)

        # Recalcul des dossiers concernés
        from apps.credits.services import CreditCalculator
        for dossier in dossiers_a_recalculer:
            CreditCalculator.mettre_a_jour_dossier(dossier)

        return Response({
            'status': f'{len(notes)} notes validées',
            'dossiers_recalcules': len(dossiers_a_recalculer)
        })

    @action(detail=True, methods=['post'])
    def rejeter(self, request, pk=None):
        """
        POST /api/v1/notes/{id}/rejeter/
        Directeur rejette une note avec commentaire
        """
        note = self.get_object()

        if note.statut != 'SOUMISE':
            return Response(
                {'error': 'Seules les notes soumises peuvent être rejetées.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        commentaire = request.data.get('commentaire', '')
        note.statut = 'REJETEE'
        note.commentaire = commentaire
        note.save()

        return Response({
            'status': 'Note rejetée',
            'commentaire': commentaire
        })

    @action(detail=True, methods=['post'])
    def publier(self, request, pk=None):
        """
        POST /api/v1/notes/{id}/publier/
        Scolarité ou Directeur publie une note validée (visible étudiant)
        """
        note = self.get_object()

        if note.statut != 'VALIDEE':
            return Response(
                {'error': 'Seules les notes validées peuvent être publiées.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        note.statut = 'PUBLIEE'
        note.save()

        return Response({
            'status': 'Note publiée (visible étudiant)',
            'note_id': str(note.id),
            'etudiant': note.etudiant.matricule
        })

    @action(detail=False, methods=['post'])
    def publier_ecue(self, request):
        """
        POST /api/v1/notes/publier-ecue/
        Publier en masse toutes les notes validées d'une ECUE
        Body: { ecue_id, type_evaluation }
        """
        ecue_id = request.data.get('ecue_id')
        type_eval = request.data.get('type_evaluation')

        notes = Note.objects.filter(
            ecue_id=ecue_id,
            type_evaluation=type_eval,
            statut='VALIDEE'
        )

        if not notes.exists():
            return Response(
                {'error': 'Aucune note validée à publier pour cette ECUE/évaluation.'},
                status=status.HTTP_404_NOT_FOUND
            )

        count = notes.update(statut='PUBLIEE')

        return Response({
            'status': f'{count} notes publiées (visibles étudiants)',
            'ecue_id': ecue_id,
            'type_evaluation': type_eval
        })
