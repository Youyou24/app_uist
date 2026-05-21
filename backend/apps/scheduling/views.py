"""
Views Scheduling - EDT et disponibilités
URLs: /api/v1/scheduling/
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import EmploiDuTemps, DisponibiliteEnseignant
from .serializers import (
    EmploiDuTempsSerializer, EmploiDuTempsListSerializer,
    DisponibiliteEnseignantSerializer
)
from apps.users.permissions import IsDG, IsEnseignant, IsGestionEDT


class EmploiDuTempsViewSet(viewsets.ModelViewSet):
    """
    CRUD Emploi du Temps avec détection conflits (RG-01) et workflow validation
    - Directeur/Scolarité: CRUD + Soumission
    - DG: Validation + Publication
    - Enseignant/Étudiant/Parent: Lecture uniquement si PUBLIE
    """
    queryset = EmploiDuTemps.objects.all()
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['annee_academique', 'jour', 'type_cours', 'enseignant', 'salle', 'statut']
    search_fields = ['ecue__ecue_maquette__code_ecue', 'ecue__ecue_maquette__intitule']
    ordering = ['jour', 'heure_debut']

    def get_serializer_class(self):
        if self.action == 'list':
            return EmploiDuTempsListSerializer
        return EmploiDuTempsSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'soumettre', 'verifier_conflits']:
            return [IsGestionEDT()]
        if self.action in ['valider_dg', 'publier', 'publier_par_filiere']:
            return [IsDG()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = EmploiDuTemps.objects.all().select_related(
            'ecue__ecue_maquette', 'salle', 'enseignant', 'annee_academique'
        )
        # Étudiants, Parents, Enseignants ne voient que les EDT publiés
        if user.role in ['ENSEIGNANT', 'ETUDIANT', 'PARENT']:
            queryset = queryset.filter(statut='PUBLIE')

        if user.role == 'ENSEIGNANT':
            return queryset.filter(enseignant=user)

        if user.role == 'ETUDIANT':
            try:
                filiere = user.profile_etudiant.filiere
                return queryset.filter(
                    ecue__ue__maquette_campus__maquette_institutionnelle__filiere=filiere,
                    annee_academique__est_active=True
                )
            except Exception:
                return queryset.none()

        if user.role == 'PARENT':
            from apps.users.models import LienParentEtudiant
            # Support filtre ?etudiant=ID pour le parent
            etudiant_id = self.request.query_params.get('etudiant')
            enfants = LienParentEtudiant.objects.filter(parent=user, est_actif=True)
            if etudiant_id:
                enfants = enfants.filter(etudiant__utilisateur_id=etudiant_id)
            if enfants.exists():
                try:
                    filiere = enfants.first().etudiant.filiere
                    return queryset.filter(
                        ecue__ue__maquette_campus__maquette_institutionnelle__filiere=filiere,
                        annee_academique__est_active=True
                    )
                except Exception:
                    pass
            return queryset.none()

        if user.role in ['DIRECTEUR', 'SCOLARITE']:
            if not user.campus:
                return queryset.none()
            queryset = queryset.filter(annee_academique__campus=user.campus)
        elif user.role in ['DG', 'SUPER_ADMIN']:
            # Vue globale autorisée pour pilotage / supervision.
            pass
        else:
            # COMPTABILITE/COMMUNICATION/RH et autres rôles non concernés.
            return queryset.none()

        # Filtre optionnel par filière (pour le Directeur)
        filiere_code = self.request.query_params.get('filiere_code')
        if filiere_code:
            queryset = queryset.filter(
                ecue__ue__maquette_campus__maquette_institutionnelle__filiere__code=filiere_code
            )

        return queryset

    def perform_create(self, serializer):
        # Vérifier conflits AVANT création (RG-01)
        data = serializer.validated_data
        temp = EmploiDuTemps(**{
            k: v for k, v in data.items()
            if k in ['ecue', 'annee_academique', 'jour', 'heure_debut', 'heure_fin', 'enseignant', 'salle']
        })
        conflits = temp.detecter_conflits()
        if conflits:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'conflits': conflits})
        serializer.save(cree_par=self.request.user)
    @action(detail=False, methods=['get'])
    def verifier_conflits(self, request):
        """
        GET /api/v1/scheduling/edt/verifier-conflits/?ecue=&jour=&heure_debut=&heure_fin=&annee=
        Vérifier conflits avant création
        """
        from .models import EmploiDuTemps
        import datetime
        ecue_id = request.query_params.get('ecue')
        jour = request.query_params.get('jour')
        heure_debut = request.query_params.get('heure_debut')
        heure_fin = request.query_params.get('heure_fin')
        annee_id = request.query_params.get('annee')
        enseignant_id = request.query_params.get('enseignant')
        salle_id = request.query_params.get('salle')

        if not all([ecue_id, jour, heure_debut, heure_fin, annee_id]):
            return Response({'error': 'Paramètres manquants'}, status=status.HTTP_400_BAD_REQUEST)

        # Créer instance temporaire pour tester
        try:
            from apps.maquettes.models import ECUE
            from apps.core.models import AnneeAcademique, Salle
            from apps.users.models import Utilisateur
            ecue = ECUE.objects.select_related('enseignant').get(id=ecue_id)
            annee = AnneeAcademique.objects.get(id=annee_id)
            temp = EmploiDuTemps(
                ecue=ecue, annee_academique=annee, jour=jour,
                heure_debut=heure_debut, heure_fin=heure_fin
            )
            # Vérifier la cohérence enseignant-ECUE
            if enseignant_id and ecue_id:
                if ecue.enseignant and str(ecue.enseignant.id) != str(enseignant_id):
                    return Response({
                        'error': f"Cet ECUE est assigné à {ecue.enseignant.get_full_name()}, pas à l'enseignant sélectionné.",
                        'ecue_enseignant': ecue.enseignant.get_full_name(),
                        'enseignant_demandé': str(enseignant_id)
                    }, status=status.HTTP_400_BAD_REQUEST)
                # Si l'ECUE n'a pas d'enseignant assigné, l'affecter automatiquement
                if not ecue.enseignant:
                    try:
                        enseignant = Utilisateur.objects.get(id=enseignant_id, role='ENSEIGNANT')
                        ecue.enseignant = enseignant
                        ecue.save(update_fields=['enseignant'])
                    except Utilisateur.DoesNotExist:
                        pass
            if enseignant_id:
                temp.enseignant = Utilisateur.objects.get(id=enseignant_id)
            if salle_id:
                temp.salle = Salle.objects.get(id=salle_id)
            conflits = temp.detecter_conflits()
            return Response({'conflits': conflits, 'valide': len(conflits) == 0})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'])
    def soumettre(self, request):
        """
        POST /api/v1/scheduling/edt/soumettre/
        Soumettre tous les créneaux en brouillon pour validation DG
        """
        from django.utils import timezone
        user = request.user
        if not user.campus:
            return Response({'error': 'Campus non défini'}, status=status.HTTP_400_BAD_REQUEST)
        
        annee_id = request.data.get('annee_academique')
        queryset = self.get_queryset().filter(statut='BROUILLON')
        if annee_id:
            queryset = queryset.filter(annee_academique=annee_id)
        
        count = queryset.count()
        if count == 0:
            return Response({'message': 'Aucun créneau à soumettre', 'count': 0})
        
        queryset.update(statut='SOUMIS', soumis_le=timezone.now())
        return Response({'message': f'{count} créneau(x) soumis pour validation', 'count': count})

    @action(detail=False, methods=['post'])
    def valider_dg(self, request):
        """
        POST /api/v1/scheduling/edt/valider-dg/
        Valider les créneaux soumis par le DG
        """
        from django.utils import timezone
        user = request.user
        annee_id = request.data.get('annee_academique')
        campus_id = request.data.get('campus')
        
        queryset = EmploiDuTemps.objects.filter(statut='SOUMIS')
        if annee_id:
            queryset = queryset.filter(annee_academique=annee_id)
        if campus_id:
            queryset = queryset.filter(annee_academique__campus=campus_id)
        
        count = queryset.count()
        if count == 0:
            return Response({'message': 'Aucun créneau à valider', 'count': 0})
        
        queryset.update(statut='VALIDE_DG', valide_par_dg=user, valide_le=timezone.now())
        return Response({'message': f'{count} créneau(x) validé(s) par le DG', 'count': count})

    @action(detail=False, methods=['post'])
    def publier(self, request):
        """
        POST /api/v1/scheduling/edt/publier/
        Publier les créneaux validés (accessibles aux enseignants, étudiants, parents)
        """
        from django.utils import timezone
        annee_id = request.data.get('annee_academique')
        campus_id = request.data.get('campus')
        
        queryset = EmploiDuTemps.objects.filter(statut='VALIDE_DG')
        if annee_id:
            queryset = queryset.filter(annee_academique=annee_id)
        if campus_id:
            queryset = queryset.filter(annee_academique__campus=campus_id)
        
        count = queryset.count()
        if count == 0:
            return Response({'message': 'Aucun créneau à publier', 'count': 0})
        
        queryset.update(statut='PUBLIE', publie_le=timezone.now())
        
        # Notifier les étudiants concernés
        self._notifier_etudiants_edt(queryset)
        
        return Response({'message': f'{count} créneau(x) publié(s) et accessibles', 'count': count})
    
    def _notifier_etudiants_edt(self, edt_queryset):
        """
        Notification système lors de publication EDT.
        [NOTIFICATION RETIREE] - Systeme notification 404 non operationnel.
        A remplacer par un systeme robuste si necessaire.
        """
        import logging
        logger = logging.getLogger(__name__)
        try:
            filieres_concernees = set()
            for edt in edt_queryset.select_related('ecue__ue__maquette_campus__maquette_institutionnelle__filiere'):
                filiere = edt.ecue.ue.maquette_campus.maquette_institutionnelle.filiere
                filieres_concernees.add(filiere)
            for filiere in filieres_concernees:
                logger.info(f"EDT publie pour filiere {filiere.code}")
        except Exception:
            pass

    @action(detail=False, methods=['post'])
    def publier_par_filiere(self, request):
        """
        POST /api/v1/scheduling/edt/publier-par-filiere/
        DG publie l'EDT pour une filière spécifique
        Body: { filiere_code, annee_academique (optionnel) }
        """
        from django.utils import timezone
        filiere_code = request.data.get('filiere_code')
        annee_id = request.data.get('annee_academique')

        if not filiere_code:
            return Response({'error': 'filiere_code requis'}, status=status.HTTP_400_BAD_REQUEST)

        queryset = EmploiDuTemps.objects.filter(
            statut='VALIDE_DG',
            ecue__ue__maquette_campus__maquette_institutionnelle__filiere__code=filiere_code
        )
        if annee_id:
            queryset = queryset.filter(annee_academique=annee_id)

        count = queryset.count()
        if count == 0:
            return Response({'message': f'Aucun créneau validé pour la filière {filiere_code}', 'count': 0})

        queryset.update(statut='PUBLIE', publie_le=timezone.now())
        self._notifier_etudiants_edt(queryset)

        return Response({'message': f'{count} créneau(x) publiés pour la filière {filiere_code}', 'count': count})

    @action(detail=False, methods=['get'])
    def stats_statut(self, request):
        """
        GET /api/v1/scheduling/edt/stats-statut/
        Statistiques par statut pour le campus/année
        """
        from django.db.models import Count
        user = request.user
        queryset = EmploiDuTemps.objects.all()
        
        if user.role in ['DIRECTEUR', 'SCOLARITE'] and user.campus:
            queryset = queryset.filter(annee_academique__campus=user.campus)
        
        annee_id = request.query_params.get('annee_academique')
        if annee_id:
            queryset = queryset.filter(annee_academique=annee_id)
        
        stats = queryset.values('statut').annotate(count=Count('id'))
        return Response({s['statut']: s['count'] for s in stats})
    
    @action(detail=False, methods=['get'])
    def avec_indisponibilites(self, request):
        """
        GET /api/v1/scheduling/edt/avec-indisponibilites/
        Retourne l'EDT avec les indisponibilités enseignants en rouge
        """
        from .models import DisponibiliteEnseignant
        
        user = request.user
        queryset = self.get_queryset().filter(statut='PUBLIE')
        
        # Récupérer les indisponibilités du campus
        indispos = []
        if user.campus or user.role in ['ETUDIANT', 'PARENT']:
            campus_id = user.campus.id if user.campus else request.query_params.get('campus')
            if campus_id:
                indispos = DisponibiliteEnseignant.objects.filter(
                    enseignant__campus_id=campus_id,
                    type_disponibilite='INDISPONIBLE',
                    annee_academique__est_active=True
                ).values('jour', 'heure_debut', 'heure_fin', 'enseignant__get_full_name')
        
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            'edt': serializer.data,
            'indisponibilites': list(indispos),
            'message': 'Les indisponibilités apparaissent en rouge sur l EDT'
        })


class DisponibiliteEnseignantViewSet(viewsets.ModelViewSet):
    """
    CRUD Disponibilités Enseignants
    - Enseignant: CRUD ses propres disponibilités
    - Directeur/Scolarité: Lecture
    """
    serializer_class = DisponibiliteEnseignantSerializer
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['enseignant', 'annee_academique', 'jour', 'type_disponibilite']
    ordering = ['jour', 'heure_debut']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsEnseignant()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = DisponibiliteEnseignant.objects.all().select_related('enseignant', 'annee_academique')
        if user.role == 'ENSEIGNANT':
            return queryset.filter(enseignant=user)
        if user.role in ['DIRECTEUR', 'SCOLARITE'] and user.campus:
            return queryset.filter(enseignant__campus=user.campus)
        if user.role in ['DG', 'SUPER_ADMIN']:
            return queryset
        return queryset.none()

    def perform_create(self, serializer):
        user = self.request.user
        if user.role == 'ENSEIGNANT':
            instance = serializer.save(enseignant=user)
        else:
            instance = serializer.save()
        # Notifier si INDISPONIBLE
        if instance.type_disponibilite == 'INDISPONIBLE':
            self._notifier_indisponibilite(instance)

    def _notifier_indisponibilite(self, dispo):
        """Notifie Directeur, Scolarité, étudiants de la filière et parents"""
        try:
            from apps.notifications.models import Notification
            from apps.users.models import Utilisateur, LienParentEtudiant
            from apps.maquettes.models import ECUE

            enseignant = dispo.enseignant
            msg = (
                f"{enseignant.get_full_name()} est indisponible le "
                f"{dispo.get_jour_display()} de {str(dispo.heure_debut)[:5]} "
                f"à {str(dispo.heure_fin)[:5]}"
                + (f" — {dispo.motif}" if dispo.motif else "")
            )

            # Destinataires: Directeur + Scolarité du campus
            admins = Utilisateur.objects.filter(
                role__in=['DIRECTEUR', 'SCOLARITE'],
                campus=enseignant.campus,
                est_actif=True
            )
            for admin in admins:
                Notification.envoyer(
                    destinataire=admin,
                    type_notif='SYSTEME',
                    titre='Indisponibilité enseignant',
                    message=msg,
                    lien='/edt-campus'
                )

            # Étudiants dont l'enseignant a des ECUE
            ecues_ids = ECUE.objects.filter(
                enseignant=enseignant
            ).values_list('id', flat=True)

            # Trouver les étudiants concernés via dossiers actifs
            from apps.credits.models import DossierAcademique
            dossiers = DossierAcademique.objects.filter(
                statut='ACTIF',
                maquette_campus__ues__ecues__id__in=ecues_ids
            ).select_related('etudiant').distinct()

            for dossier in dossiers:
                etudiant = dossier.etudiant
                Notification.envoyer(
                    destinataire=etudiant,
                    type_notif='SYSTEME',
                    titre='Indisponibilité enseignant',
                    message=msg,
                    lien='/edt'
                )
                # Parents liés
                liens = LienParentEtudiant.objects.filter(
                    etudiant__utilisateur=etudiant, est_actif=True
                ).select_related('parent')
                for lien in liens:
                    Notification.envoyer(
                        destinataire=lien.parent,
                        type_notif='SYSTEME',
                        titre='Indisponibilité enseignant',
                        message=msg,
                        lien='/enfants'
                    )
        except Exception:
            pass  # Ne pas bloquer la création
