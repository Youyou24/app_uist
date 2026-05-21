"""
Views Reporting - Bulletins et PV Jury
URLs: /api/v1/reporting/
"""

from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import OrderingFilter

from .models import Bulletin, PVJury
from .serializers import BulletinSerializer, PVJurySerializer
from apps.users.permissions import IsDirecteur, IsAdministratif, IsScolarite


class BulletinViewSet(viewsets.ModelViewSet):
    """
    Bulletins semestriels
    - Directeur: Génération et publication
    - Étudiant/Parent: Lecture bulletins publiés
    """
    queryset = Bulletin.objects.all()
    serializer_class = BulletinSerializer
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['semestre', 'statut', 'dossier_academique']
    ordering = ['-date_generation']

    def get_permissions(self):
        # Scolarité: génération, publication après validation
        # Directeur: validation uniquement
        # DG: lecture seule
        if self.action in ['valider']:
            return [IsDirecteur()]
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'generer_semestre', 'publier']:
            return [IsScolarite()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        qs = Bulletin.objects.all().select_related('etudiant', 'dossier_academique')

        if user.role == 'ETUDIANT':
            return qs.filter(etudiant=user, statut='PUBLIE')

        if user.role == 'PARENT':
            from apps.users.models import LienParentEtudiant
            enfants_ids = LienParentEtudiant.objects.filter(
                parent=user, est_actif=True
            ).values_list('etudiant__utilisateur_id', flat=True)
            return qs.filter(etudiant_id__in=enfants_ids, statut='PUBLIE')

        if user.role in ['DIRECTEUR', 'SCOLARITE', 'COMPTABILITE'] and user.campus:
            return qs.filter(etudiant__campus=user.campus)

        if user.role == 'DG':
            return qs

        return qs.none()

    @action(detail=False, methods=['post'])
    def generer_semestre(self, request):
        """
        POST /api/v1/reporting/bulletins/generer-semestre/
        Génère les bulletins pour tous les étudiants d'une maquette/semestre
        Body: { maquette_campus_id, semestre }
        """
        from apps.maquettes.models import MaquetteCampus
        from apps.credits.models import DossierAcademique
        from apps.credits.services import CreditCalculator

        maquette_id = request.data.get('maquette_campus_id')
        semestre = request.data.get('semestre')

        if not maquette_id or not semestre:
            return Response({'error': 'maquette_campus_id et semestre requis'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            maquette = MaquetteCampus.objects.get(id=maquette_id)
        except MaquetteCampus.DoesNotExist:
            return Response({'error': 'Maquette non trouvée'}, status=status.HTTP_404_NOT_FOUND)

        if maquette.statut == 'CLOTUREE':
            return Response(
                {'error': 'Impossible de générer des bulletins pour une maquette clôturée.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        dossiers = DossierAcademique.objects.filter(maquette_campus=maquette, statut='ACTIF')

        # Message informatif si aucun dossier
        if dossiers.count() == 0:
            nb_etudiants_campus = 0
            nb_inscriptions = 0
            try:
                from apps.users.models import Utilisateur
                from apps.credits.models import Inscription
                nb_etudiants_campus = Utilisateur.objects.filter(
                    role='ETUDIANT', campus=maquette.campus
                ).count()
                nb_inscriptions = Inscription.objects.filter(
                    dossier_academique__maquette_campus=maquette
                ).count()
            except Exception:
                pass
            return Response({
                'error': 'Aucun dossier académique actif trouvé pour cette maquette.',
                'help': (
                    f"Maquette '{maquette}' statut='{maquette.statut}'. "
                    f"{nb_etudiants_campus} étudiant(s) sur ce campus, "
                    f"{nb_inscriptions} inscription(s) liée(s) à cette maquette. "
                    "Étapes requises: "
                    "1) Activez la maquette campus (statut ACTIVE), "
                    "2) Inscrivez les étudiants via POST /api/v1/credits/inscriptions/inscrire-etudiant/ "
                    "avec maquette_campus_id, etudiant_id, annee_academique_id"
                ),
                'maquette_statut': maquette.statut,
                'maquette_id': str(maquette.id),
                'nb_etudiants_campus': nb_etudiants_campus,
                'nb_inscriptions': nb_inscriptions,
            }, status=status.HTTP_400_BAD_REQUEST)
        bulletins_crees = 0

        for dossier in dossiers:
            bilan = CreditCalculator.calculer_bilan_semestre(dossier, int(semestre))
            bulletin, created = Bulletin.objects.update_or_create(
                etudiant=dossier.etudiant,
                dossier_academique=dossier,
                semestre=int(semestre),
                defaults={
                    'moyenne': getattr(dossier, f'moyenne_s{semestre}'),
                    'credits_acquis': bilan['credits_acquis'],
                    'credits_total': bilan['total_credits'],
                    'statut': 'GENERE',
                    'genere_par': request.user,
                    'date_generation': timezone.now()
                }
            )
            if created:
                bulletins_crees += 1
                
            # Génération du PDF
            try:
                from apps.reporting.services.pdf_generator import generer_bulletin_pdf
                generer_bulletin_pdf(bulletin)
            except Exception as e:
                import logging
                logging.getLogger(__name__).error(f"Erreur lors de la génération PDF du bulletin {bulletin.id} : {e}")

        return Response({
            'status': f'{bulletins_crees} bulletins générés, {dossiers.count() - bulletins_crees} mis à jour',
            'total': dossiers.count()
        })

    @action(detail=True, methods=['post'])
    def valider(self, request, pk=None):
        """POST /api/v1/reporting/bulletins/{id}/valider/ - Directeur valide le bulletin"""
        if request.user.role != 'DIRECTEUR':
            return Response({'error': 'Réservé au Directeur'}, status=status.HTTP_403_FORBIDDEN)
        bulletin = self.get_object()
        if bulletin.statut not in ['GENERE', 'SOUMIS']:
            return Response({'error': 'Le bulletin doit être généré avant validation'}, status=status.HTTP_400_BAD_REQUEST)

        bulletin.statut = 'VALIDEE_DIR'
        bulletin.validee_par = request.user
        bulletin.date_validation = timezone.now()
        bulletin.save()

        return Response({'status': 'Bulletin validé par le Directeur', 'next': 'Scolarité peut maintenant publier'})

    @action(detail=True, methods=['post'])
    def publier(self, request, pk=None):
        """POST /api/v1/reporting/bulletins/{id}/publier/ - Scolarité publie après validation"""
        bulletin = self.get_object()
        if bulletin.statut != 'VALIDEE_DIR':
            return Response(
                {'error': 'Le bulletin doit être validé par le Directeur avant publication'},
                status=status.HTTP_400_BAD_REQUEST
            )

        bulletin.statut = 'PUBLIE'
        bulletin.date_publication = timezone.now()
        bulletin.save()

        return Response({'status': 'Bulletin publié (visible étudiant)'})

    @action(detail=True, methods=['get'])
    def telecharger(self, request, pk=None):
        """GET /api/v1/reporting/bulletins/{id}/telecharger/ - Télécharger le PDF"""
        bulletin = self.get_object()

        # Vérifier que le bulletin est publié pour étudiants/parents
        if request.user.role in ['ETUDIANT', 'PARENT'] and bulletin.statut != 'PUBLIE':
            return Response(
                {'error': 'Ce bulletin n\'est pas encore disponible.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if not bulletin.fichier_pdf:
            return Response(
                {'error': 'Aucun fichier PDF disponible pour ce bulletin.'},
                status=status.HTTP_404_NOT_FOUND
            )

        from django.http import FileResponse
        return FileResponse(
            bulletin.fichier_pdf.open(),
            as_attachment=True,
            filename=f"bulletin_{bulletin.etudiant.matricule}_S{bulletin.semestre}.pdf"
        )

    @action(detail=False, methods=['get'])
    def mes_bulletins(self, request):
        """GET /api/v1/reporting/bulletins/mes-bulletins/ - Bulletins de l'étudiant connecté"""
        if not request.user.is_etudiant:
            return Response(
                {'error': 'Réservé aux étudiants.'},
                status=status.HTTP_403_FORBIDDEN
            )

        bulletins = Bulletin.objects.filter(
            etudiant=request.user,
            statut='PUBLIE'
        ).order_by('-semestre')

        serializer = self.get_serializer(bulletins, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def bulletins_enfants(self, request):
        """GET /api/v1/reporting/bulletins/bulletins-enfants/ - Bulletins des enfants (Parent)"""
        if not request.user.is_parent:
            return Response(
                {'error': 'Réservé aux parents.'},
                status=status.HTTP_403_FORBIDDEN
            )

        from apps.users.models import LienParentEtudiant
        enfants_ids = LienParentEtudiant.objects.filter(
            parent=request.user, est_actif=True
        ).values_list('etudiant__utilisateur_id', flat=True)

        bulletins = Bulletin.objects.filter(
            etudiant_id__in=enfants_ids,
            statut='PUBLIE'
        ).select_related('etudiant').order_by('-date_publication')

        serializer = self.get_serializer(bulletins, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def export_csv(self, request):
        """GET /api/v1/reporting/bulletins/export-csv/?semestre=1"""
        import csv
        from django.http import HttpResponse
        
        semestre = request.query_params.get('semestre')
        bulletins = self.get_queryset()
        if semestre:
            bulletins = bulletins.filter(semestre=semestre)
        
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="bulletins_s{semestre or "all"}.csv"'
        
        writer = csv.writer(response)
        writer.writerow(['Matricule', 'Nom', 'Semestre', 'Moyenne', 'Crédits', 'Statut'])
        for b in bulletins:
            writer.writerow([
                b.etudiant.matricule,
                b.etudiant.get_full_name(),
                b.semestre,
                b.moyenne,
                f"{b.credits_acquis}/{b.credits_total}",
                b.statut
            ])
        return response

    @action(detail=False, methods=['post'], permission_classes=[IsScolarite])
    def archiver(self, request):
        """
        POST /api/v1/reporting/bulletins/archiver/
        Scolarité archive les bulletins publiés d'une année académique (clôture).
        Body: { annee_academique_id }
        """
        annee_id = request.data.get('annee_academique_id')
        if not annee_id:
            return Response({'error': 'annee_academique_id requis'}, status=status.HTTP_400_BAD_REQUEST)

        updated = Bulletin.objects.filter(
            dossier_academique__annee_id=annee_id,
            statut='PUBLIE'
        ).update(statut='ARCHIVE')

        return Response({
            'status': f'{updated} bulletins archivés pour l\'année académique {annee_id}',
            'archive': True
        })

    @action(detail=False, methods=['get'], permission_classes=[IsScolarite])
    def suivi_notes(self, request):
        """
        GET /api/v1/reporting/bulletins/suivi-notes/
        Scolarite voit le suivi des notes de son campus par filiere et niveau.
        """
        from apps.maquettes.models import MaquetteCampus, MaquetteInstitutionnelle
        from apps.notes.models import Note
        from apps.academic.models import Filiere, NiveauEtude
        
        user = request.user
        if not user.campus:
            return Response({'error': 'Utilisateur sans campus'}, status=400)
        
        # Recuperer les maquettes actives du campus
        maquettes = MaquetteCampus.objects.filter(
            campus=user.campus,
            statut='ACTIVE'
        ).select_related('maquette_institutionnelle', 'maquette_institutionnelle__filiere')
        
        suivi = []
        
        for maquette in maquettes:
            inst = maquette.maquette_institutionnelle
            filiere = inst.filiere
            niveau = inst.niveau
            
            # Compter les ECUEs de la maquette
            from apps.maquettes.models import UEMaquette, ECUEMaquette
            nb_ecues = ECUEMaquette.objects.filter(
                ue_maquette__maquette=inst
            ).count()
            
            # Compter les notes par statut
            notes = Note.objects.filter(
                etudiant__campus=user.campus,
                ecue__ue_maquette__maquette=inst
            ).distinct('ecue')
            
            nb_brouillon = notes.filter(statut='BROUILLON').count()
            nb_soumises = notes.filter(statut='SOUMISE').count()
            nb_validees = notes.filter(statut='VALIDEE').count()
            
            suivi.append({
                'maquette_campus_id': str(maquette.id),
                'filiere': filiere.code if filiere else None,
                'niveau': niveau.code if niveau else None,
                'nb_ecues_total': nb_ecues,
                'nb_brouillon': nb_brouillon,
                'nb_soumises': nb_soumises,
                'nb_validees': nb_validees,
                'taux_validation': round((nb_validees / nb_ecues * 100), 2) if nb_ecues > 0 else 0
            })
        
        return Response({
            'campus': user.campus.nom if user.campus else None,
            'total_maquettes': len(suivi),
            'suivi_par_maquette': suivi
        })

class PVJuryViewSet(viewsets.ModelViewSet):
    """PV Jury - Directeur génère, tous lisent"""
    queryset = PVJury.objects.all()
    serializer_class = PVJurySerializer
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['campus', 'annee_academique', 'semestre', 'statut']
    ordering = ['-date_generation']

    def get_permissions(self):
        # Scolarité gère les PV (création, modification)
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsScolarite()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        qs = PVJury.objects.all()
        if user.role in ['DIRECTEUR', 'SCOLARITE'] and user.campus:
            return qs.filter(campus=user.campus)
        return qs

    def perform_create(self, serializer):
        serializer.save(genere_par=self.request.user)
    
    @action(detail=False, methods=['get'])
    def export_pdf(self, request):
        """GET /api/v1/reporting/pv-jury/export-pdf/?annee=..."""
        # Placeholder pour export PDF avec WeasyPrint
        from django.http import JsonResponse
        return JsonResponse({'status': 'Export PDF à implémenter avec WeasyPrint'})

    @action(detail=False, methods=['post'], permission_classes=[IsScolarite])
    def generer(self, request):
        """
        POST /api/v1/reporting/pv-jury/generer/
        Scolarite genere un PV Jury avec statistiques automatiques.
        Body: { maquette_campus_id, semestre }
        """
        from django.db.models import Avg
        from apps.maquettes.models import MaquetteCampus
        
        maquette_id = request.data.get('maquette_campus_id')
        semestre = request.data.get('semestre')
        
        if not maquette_id or not semestre:
            return Response({'error': 'maquette_campus_id et semestre requis'}, status=400)
        
        try:
            maquette = MaquetteCampus.objects.get(id=maquette_id)
        except MaquetteCampus.DoesNotExist:
            return Response({'error': 'Maquette campus non trouvee'}, status=404)
        
        # Calculer les statistiques des bulletins publies
        bulletins = Bulletin.objects.filter(
            dossier_academique__maquette_campus=maquette,
            semestre=semestre,
            statut='PUBLIE'
        )
        
        nb_etudiants = bulletins.count()
        
        if nb_etudiants == 0:
            return Response({
                'error': 'Aucun bulletin publie pour cette maquette et ce semestre.',
                'help': 'Publiez d abord les bulletins avant de generer le PV.'
            }, status=400)
        
        # Calculer les statistiques
        nb_admis = bulletins.filter(moyenne__gte=10).count()
        nb_ajournes = nb_etudiants - nb_admis
        
        moyenne_generale = bulletins.aggregate(Avg('moyenne'))['moyenne__avg']
        
        # Creer ou mettre a jour le PV
        pv, created = PVJury.objects.update_or_create(
            maquette_campus=maquette,
            semestre=semestre,
            defaults={
                'campus': maquette.campus,
                'annee_academique': maquette.annee_academique,
                'nb_etudiants': nb_etudiants,
                'nb_admis': nb_admis,
                'nb_ajournes': nb_ajournes,
                'moyenne_generale': moyenne_generale,
                'genere_par': request.user,
                'statut': 'BROUILLON'
            }
        )
        
        # Générer PDF
        try:
            from apps.reporting.services.pdf_generator import generer_pv_jury_pdf
            generer_pv_jury_pdf(pv)
        except Exception as e:
            import logging
            logging.getLogger(__name__).error(f"Erreur PDF PV: {e}")
        
        return Response({
            'id': str(pv.id),
            'created': created,
            'status': 'PV genere' if created else 'PV mis a jour',
            'stats': {
                'nb_etudiants': nb_etudiants,
                'nb_admis': nb_admis,
                'nb_ajournes': nb_ajournes,
                'moyenne_generale': round(moyenne_generale, 2) if moyenne_generale else None
            }
        })

    @action(detail=False, methods=['post'], permission_classes=[IsScolarite])
    def archiver(self, request):
        """
        POST /api/v1/reporting/pv-jury/archiver/
        Scolarité archive les PV d'une année académique (clôture).
        Body: { annee_academique_id }
        """
        annee_id = request.data.get('annee_academique_id')
        if not annee_id:
            return Response({'error': 'annee_academique_id requis'}, status=status.HTTP_400_BAD_REQUEST)

        updated = PVJury.objects.filter(
            annee_academique_id=annee_id,
            statut='SIGNE'
        ).update(statut='ARCHIVE')
        
        return Response({'status': f'{updated} PV archives'})

        return Response({
            'status': f'{updated} PV archivés pour l\'année académique {annee_id}',
            'archive': True
        })
