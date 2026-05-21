"""
Views Finance - Frais scolarité, paiements, reçus
URLs: /api/v1/finance/
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import FraisScolarite, DossierFinancier, Paiement, Depense
from .serializers import (
    FraisScolariteSerializer, DossierFinancierSerializer,
    DossierFinancierListSerializer, PaiementSerializer
)
from apps.users.permissions import IsDirecteur, IsAdministratif, IsDG


class FraisScolariteViewSet(viewsets.ModelViewSet):
    """Grilles tarifaires - Directeur CRUD, autres lecture"""
    queryset = FraisScolarite.objects.all()
    serializer_class = FraisScolariteSerializer
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['campus', 'filiere', 'annee_academique', 'niveau', 'est_active']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsDirecteur()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        qs = FraisScolarite.objects.all().select_related('campus', 'filiere', 'annee_academique')
        if user.role in ['DIRECTEUR', 'SCOLARITE', 'COMPTABILITE'] and user.campus:
            return qs.filter(campus=user.campus)
        return qs

    def perform_create(self, serializer):
        serializer.save(validee_par=self.request.user)


class DossierFinancierViewSet(viewsets.ModelViewSet):
    """
    Dossiers financiers étudiants
    - Comptabilité: CRUD
    - Étudiant/Parent: Lecture
    """
    queryset = DossierFinancier.objects.all()
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['statut', 'annee_academique', 'est_exonere', 'etudiant']
    search_fields = ['etudiant__matricule', 'etudiant__last_name']
    ordering = ['-date_creation']

    def get_serializer_class(self):
        if self.action == 'list':
            return DossierFinancierListSerializer
        return DossierFinancierSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdministratif()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        qs = DossierFinancier.objects.all().select_related('etudiant', 'annee_academique')
        if user.role == 'ETUDIANT':
            return qs.filter(etudiant=user)
        if user.role == 'PARENT':
            from apps.users.models import LienParentEtudiant
            enfants_ids = LienParentEtudiant.objects.filter(
                parent=user, est_actif=True
            ).values_list('etudiant__utilisateur_id', flat=True)
            return qs.filter(etudiant_id__in=enfants_ids)
        if user.role in ['DIRECTEUR', 'SCOLARITE', 'COMPTABILITE'] and user.campus:
            return qs.filter(etudiant__campus=user.campus)
        return qs

    @action(detail=False, methods=['get'])
    def impayés(self, request):
        """GET /api/v1/finance/dossiers/impayes/ - Alertes impayés > 35%"""
        qs = self.get_queryset().filter(statut__in=['IMPAYE', 'PARTIEL'])
        alertes = [d for d in qs if d.taux_paiement < 65]
        serializer = DossierFinancierListSerializer(alertes, many=True)
        return Response({'count': len(alertes), 'results': serializer.data})

    @action(detail=True, methods=['post'])
    def exonerer(self, request, pk=None):
        """POST /api/v1/finance/dossiers/{id}/exonerer/"""
        dossier = self.get_object()
        motif = request.data.get('motif', '')
        dossier.est_exonere = True
        dossier.motif_exoneration = motif
        dossier.exonere_par = request.user
        dossier.mettre_a_jour_statut()
        return Response({'status': 'Exonération accordée'})

    @action(detail=False, methods=['get'], permission_classes=[IsDG])
    def rapport_dg(self, request):
        """
        GET /api/v1/finance/dossiers/rapport-dg/
        Rapport financier multi-campus pour le DG.
        Agrégation par campus, par filière, et liste étudiants.
        """
        from django.db.models import Sum, Count, Q, F
        from apps.academic.models import Filiere
        from apps.core.models import Campus

        # Revenus par campus
        campus_stats = []
        for campus in Campus.objects.all():
            dossiers_campus = DossierFinancier.objects.filter(
                etudiant__campus=campus
            ).select_related('etudiant')

            total_attendu = sum(d.montant_total for d in dossiers_campus)
            total_encaisse = sum(d.montant_paye for d in dossiers_campus)
            nb_etudiants = dossiers_campus.count()
            nb_impayes = dossiers_campus.filter(statut__in=['IMPAYE', 'PARTIEL']).count()

            campus_stats.append({
                'campus_id': str(campus.id),
                'campus_nom': campus.nom,
                'total_attendu': total_attendu,
                'total_encaisse': total_encaisse,
                'nb_etudiants': nb_etudiants,
                'nb_impayes': nb_impayes,
                'taux_recouvrement': round((total_encaisse / total_attendu) * 100, 2) if total_attendu else 0
            })

        # Revenus par filière (tous campus)
        filiere_stats = []
        for filiere in Filiere.objects.filter(est_active=True):
            dossiers_filiere = DossierFinancier.objects.filter(
                etudiant__profile_etudiant__filiere=filiere
            ).select_related('etudiant__profile_etudiant__filiere')

            total_attendu = sum(d.montant_total for d in dossiers_filiere)
            total_encaisse = sum(d.montant_paye for d in dossiers_filiere)
            nb_etudiants = dossiers_filiere.count()

            filiere_stats.append({
                'filiere_id': str(filiere.id),
                'filiere_code': filiere.code,
                'filiere_nom': filiere.nom,
                'total_attendu': total_attendu,
                'total_encaisse': total_encaisse,
                'nb_etudiants': nb_etudiants,
                'taux_recouvrement': round((total_encaisse / total_attendu) * 100, 2) if total_attendu else 0
            })

        return Response({
            'periode': 'toutes',
            'par_campus': campus_stats,
            'par_filiere': filiere_stats,
            'total_global_attendu': sum(s['total_attendu'] for s in campus_stats),
            'total_global_encaisse': sum(s['total_encaisse'] for s in campus_stats),
        })


class PaiementViewSet(viewsets.ModelViewSet):
    """
    Paiements - Comptabilité CRUD, autres lecture
    """
    queryset = Paiement.objects.all()
    serializer_class = PaiementSerializer
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['dossier_financier', 'mode_paiement']
    ordering = ['-date_paiement']

    def get_permissions(self):
        if self.action in ['create']:
            return [IsAdministratif()]
        if self.action in ['update', 'partial_update', 'destroy']:
            return [IsDirecteur()]  # Seul le directeur peut modifier/supprimer
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        qs = (
            Paiement.objects.all()
            .select_related(
                'dossier_financier__etudiant',
                'dossier_financier__etudiant__profile_etudiant',
                'dossier_financier__etudiant__profile_etudiant__filiere',
                'encaisse_par',
            )
        )

        # Périmètre par rôle
        if user.role == 'ETUDIANT':
            qs = qs.filter(dossier_financier__etudiant=user)
        elif user.role == 'PARENT':
            from apps.users.models import LienParentEtudiant
            enfants_ids = LienParentEtudiant.objects.filter(
                parent=user, est_actif=True
            ).values_list('etudiant__utilisateur_id', flat=True)
            qs = qs.filter(dossier_financier__etudiant_id__in=enfants_ids)
        elif user.role in ['DIRECTEUR', 'COMPTABILITE', 'SCOLARITE'] and user.campus:
            qs = qs.filter(dossier_financier__etudiant__campus=user.campus)

        # Filtres temporels (jour/semaine/mois/année) et filière
        params = self.request.query_params
        date_min = params.get('date_min')
        date_max = params.get('date_max')
        filiere_id = params.get('filiere')          # UUID
        filiere_code = params.get('filiere_code')   # ex: DAWM
        niveau = params.get('niveau')               # ex: L1

        if date_min:
            qs = qs.filter(date_paiement__date__gte=date_min)
        if date_max:
            qs = qs.filter(date_paiement__date__lte=date_max)
        if filiere_id:
            qs = qs.filter(
                dossier_financier__etudiant__profile_etudiant__filiere_id=filiere_id
            )
        if filiere_code:
            qs = qs.filter(
                dossier_financier__etudiant__profile_etudiant__filiere__code=filiere_code
            )
        if niveau:
            qs = qs.filter(
                dossier_financier__etudiant__profile_etudiant__niveau_actuel=niveau
            )

        return qs

    def perform_create(self, serializer):
        paiement = serializer.save(encaisse_par=self.request.user)

        # Génération automatique du reçu PDF imprimable
        try:
            from apps.reporting.services.pdf_generator import generer_recu_paiement_pdf
            generer_recu_paiement_pdf(paiement)
        except Exception as exc:
            import logging
            logging.getLogger(__name__).warning(
                "Échec génération reçu PDF pour paiement %s : %s",
                paiement.numero_recu, exc,
            )

        # Notifier le(s) parent(s) (notification interne + tentative SMS via hook configurable)
        try:
            from apps.notifications.models import Notification
            from apps.users.models import LienParentEtudiant
            from apps.finance.services_sms import envoyer_sms_paiement

            etudiant = paiement.dossier_financier.etudiant
            liens = LienParentEtudiant.objects.filter(
                etudiant=etudiant,
                est_actif=True,
                parent__est_actif=True,
            ).select_related('parent')

            titre = 'Paiement reçu'
            objet = paiement.get_objet_versement_display()
            montant_fmt = f"{paiement.montant:,.0f}".replace(',', ' ')
            message = (
                f"Versement de {montant_fmt} FCFA reçu pour {etudiant.get_full_name()} "
                f"({objet} — reçu {paiement.numero_recu})."
            )
            lien = '/paiements'

            for lien_parent in liens:
                Notification.envoyer(
                    destinataire=lien_parent.parent,
                    type_notif=Notification.TypeNotification.PAIEMENT_RECU,
                    titre=titre,
                    message=message,
                    lien=lien,
                )
                # SMS : le contact priorité = contact du lien (s'il a été renseigné),
                # sinon le téléphone du compte parent
                destinataire_sms = (lien_parent.contact or lien_parent.parent.telephone or '').strip()
                if destinataire_sms:
                    envoyer_sms_paiement(destinataire_sms, message, paiement=paiement)
        except Exception as exc:
            # Ne pas bloquer la création du paiement si notification échoue
            import logging
            logging.getLogger(__name__).warning(
                "Échec notification paiement %s : %s", paiement.numero_recu, exc,
            )

    @action(detail=True, methods=['get'], url_path='recu')
    def recu(self, request, pk=None):
        """
        GET /api/v1/finance/paiements/{id}/recu/
        Renvoie l'URL absolue du reçu PDF (le génère à la volée s'il n'existe pas).
        """
        paiement = self.get_object()
        if not paiement.recu_pdf:
            try:
                from apps.reporting.services.pdf_generator import generer_recu_paiement_pdf
                generer_recu_paiement_pdf(paiement)
                paiement.refresh_from_db()
            except Exception as exc:
                return Response(
                    {'error': f"Impossible de générer le reçu : {exc}"},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )
        url = request.build_absolute_uri(paiement.recu_pdf.url) if paiement.recu_pdf else None
        return Response({
            'url': url,
            'numero_recu': paiement.numero_recu,
            'montant': float(paiement.montant),
            'objet': paiement.get_objet_versement_display(),
            'mode': paiement.get_mode_paiement_display(),
        })

    @action(detail=False, methods=['get'], url_path='historique-etudiant')
    def historique_etudiant(self, request):
        """
        GET /api/v1/finance/paiements/historique-etudiant/?etudiant=<uuid>
        Tous les versements d'un étudiant + synthèse (total versé, solde, dossiers).
        Utilisé par la vue détail "Suivi complet" côté Comptabilité.
        """
        from decimal import Decimal
        from django.db.models import Sum
        etudiant_id = request.query_params.get('etudiant')
        if not etudiant_id:
            return Response({'error': "Paramètre 'etudiant' requis."},
                            status=status.HTTP_400_BAD_REQUEST)

        qs = self.get_queryset().filter(
            dossier_financier__etudiant_id=etudiant_id,
        ).order_by('-date_paiement')

        from .models import DossierFinancier
        dossiers = DossierFinancier.objects.filter(etudiant_id=etudiant_id).select_related(
            'etudiant', 'annee_academique'
        )

        total_verse = qs.aggregate(t=Sum('montant'))['t'] or Decimal('0')
        total_du = sum((d.montant_du for d in dossiers), Decimal('0'))
        total_paye = sum((d.montant_paye for d in dossiers), Decimal('0'))
        reste_total = total_du - total_paye

        serializer = self.get_serializer(qs, many=True)
        return Response({
            'paiements': serializer.data,
            'synthese': {
                'nb_versements': qs.count(),
                'total_verse_periode': float(total_verse),
                'montant_du': float(total_du),
                'montant_paye': float(total_paye),
                'reste_total': float(reste_total),
            },
        })


# ============================================
# DÉPENSES (sorties d'argent enregistrées par la Comptabilité)
# ============================================

class IsComptableOrDirecteur(IsAdministratif):
    """Comptabilité, Directeur, DG, Super Admin peuvent gérer les dépenses."""
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        return request.user.role in (
            'SUPER_ADMIN', 'DG', 'DIRECTEUR', 'COMPTABILITE',
        )


class DepenseViewSet(viewsets.ModelViewSet):
    """
    CRUD Dépenses (sorties d'argent).
    - COMPTABILITE / DIRECTEUR : son campus uniquement
    - DG / SUPER_ADMIN : multi-campus
    """
    queryset = Depense.objects.all().select_related('campus', 'annee_academique', 'enregistre_par')
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['campus', 'annee_academique', 'categorie']
    search_fields = ['libelle', 'note']
    ordering_fields = ['date_depense', 'montant', 'date_creation']
    ordering = ['-date_depense']

    def get_permissions(self):
        return [IsComptableOrDirecteur()]

    def get_queryset(self):
        from .serializers import DepenseSerializer  # local pour éviter l'import circulaire
        _ = DepenseSerializer
        user = self.request.user
        qs = Depense.objects.all().select_related('campus', 'annee_academique', 'enregistre_par')
        if user.role in ('SUPER_ADMIN', 'DG'):
            return qs
        if user.campus_id:
            return qs.filter(campus_id=user.campus_id)
        return qs.none()

    def get_serializer_class(self):
        from .serializers import DepenseSerializer
        return DepenseSerializer

    def perform_create(self, serializer):
        # Le campus est forcé à celui de l'utilisateur (sauf DG / Super Admin)
        user = self.request.user
        if user.role in ('COMPTABILITE', 'DIRECTEUR') and user.campus_id:
            serializer.save(campus_id=user.campus_id, enregistre_par=user)
        else:
            serializer.save(enregistre_par=user)

    @action(detail=False, methods=['get'], url_path='dashboard')
    def dashboard(self, request):
        """
        GET /api/v1/finance/depenses/dashboard/?annee_academique=<uuid>
        Retourne pour la Comptabilité (ou le Directeur) du campus connecté :
        - argent_entree : somme des paiements reçus (encaissements)
        - argent_sortie : somme des dépenses enregistrées
        - objectif_academique : somme attendue (montant_du) pour l'année
        - solde : entrée - sortie
        - taux_recouvrement : encaisse / objectif × 100
        """
        from decimal import Decimal
        from django.db.models import Sum

        user = request.user
        annee_id = request.query_params.get('annee_academique')

        # Dossiers (objectif académique = ce que les inscrits doivent payer)
        dossiers_qs = DossierFinancier.objects.all()
        # Paiements (entrées encaissées)
        paiements_qs = Paiement.objects.all().select_related('dossier_financier__etudiant')
        # Dépenses (sorties)
        depenses_qs = Depense.objects.all()

        # Périmètre par rôle
        if user.role not in ('SUPER_ADMIN', 'DG'):
            if not user.campus_id:
                return Response({
                    'argent_entree': 0,
                    'argent_sortie': 0,
                    'objectif_academique': 0,
                    'solde': 0,
                    'taux_recouvrement': 0,
                    'message': "Aucun campus assigné à votre compte.",
                }, status=status.HTTP_200_OK)
            dossiers_qs = dossiers_qs.filter(etudiant__campus_id=user.campus_id)
            paiements_qs = paiements_qs.filter(dossier_financier__etudiant__campus_id=user.campus_id)
            depenses_qs = depenses_qs.filter(campus_id=user.campus_id)

        # Filtre année académique si fourni
        if annee_id:
            dossiers_qs = dossiers_qs.filter(annee_academique_id=annee_id)
            paiements_qs = paiements_qs.filter(dossier_financier__annee_academique_id=annee_id)
            depenses_qs = depenses_qs.filter(annee_academique_id=annee_id)

        objectif = dossiers_qs.aggregate(t=Sum('montant_du'))['t'] or Decimal('0')
        entree = paiements_qs.aggregate(t=Sum('montant'))['t'] or Decimal('0')
        sortie = depenses_qs.aggregate(t=Sum('montant'))['t'] or Decimal('0')

        solde = entree - sortie
        taux = (entree / objectif * 100) if objectif > 0 else Decimal('0')

        # Détail par catégorie de dépense (utile pour visualisation graphique)
        par_categorie = list(
            depenses_qs.values('categorie')
            .annotate(total=Sum('montant'))
            .order_by('-total')
        )

        # Encaissements du mois en cours (indicateur d'activité)
        from django.utils import timezone
        debut_mois = timezone.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        entree_mois = paiements_qs.filter(date_paiement__gte=debut_mois).aggregate(
            t=Sum('montant')
        )['t'] or Decimal('0')
        sortie_mois = depenses_qs.filter(date_depense__gte=debut_mois.date()).aggregate(
            t=Sum('montant')
        )['t'] or Decimal('0')

        return Response({
            'argent_entree': float(entree),
            'argent_sortie': float(sortie),
            'objectif_academique': float(objectif),
            'solde': float(solde),
            'taux_recouvrement': round(float(taux), 2),
            'mois_courant': {
                'entree': float(entree_mois),
                'sortie': float(sortie_mois),
                'solde': float(entree_mois - sortie_mois),
            },
            'depenses_par_categorie': [
                {'categorie': c['categorie'], 'total': float(c['total'] or 0)}
                for c in par_categorie
            ],
            'campus_id': str(user.campus_id) if user.campus_id else None,
        })

