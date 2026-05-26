"""
Views Core - Campus, AnneeAcademique, Salle
Permissions: Super Admin (CRUD), DG (Lecture), Directeur (son campus)
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import Campus, AnneeAcademique, Salle
from .serializers import (
    CampusSerializer, CampusListSerializer,
    AnneeAcademiqueSerializer, SalleSerializer
)
from apps.users.permissions import IsSuperAdmin, IsSuperAdminOrDG, IsDG, IsDirecteur


class CampusViewSet(viewsets.ModelViewSet):
    """
    CRUD Campus
    - Super Admin: Tous les droits
    - DG: Lecture seule tous les campus
    - Directeur: Lecture seule son campus
    """
    queryset = Campus.objects.all()
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['est_actif', 'ville']
    search_fields = ['code', 'nom', 'ville']
    ordering_fields = ['nom', 'date_creation']
    ordering = ['nom']
    
    def get_serializer_class(self):
        if self.action == 'list':
            return CampusListSerializer
        return CampusSerializer
    
    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsSuperAdminOrDG()]
        return [IsAuthenticated()]
    
    def get_queryset(self):
        user = self.request.user
        queryset = Campus.objects.all()
        
        # Directeur ne voit que son campus
        if user.role == 'DIRECTEUR' and user.campus:
            queryset = queryset.filter(id=user.campus.id)
        
        return queryset
    
    def perform_create(self, serializer):
        serializer.save(cree_par=self.request.user)
    
    @action(detail=True, methods=['post'])
    def set_directeur(self, request, pk=None):
        """Assigner un directeur au campus (Super Admin uniquement)"""
        campus = self.get_object()
        directeur_id = request.data.get('directeur_id')

        try:
            from apps.users.models import Utilisateur
            directeur = Utilisateur.objects.get(id=directeur_id, role='DIRECTEUR')
            campus.directeur = directeur
            campus.save()
            return Response({'status': 'Directeur assigné'})
        except Utilisateur.DoesNotExist:
            return Response(
                {'error': 'Directeur non trouvé'},
                status=status.HTTP_404_NOT_FOUND
            )

    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated], url_path='vue-globale')
    def vue_globale(self, request):
        """
        GET /api/v1/core/campus/vue-globale/
        Vue agrégée par campus :
        - DG : tous les campus actifs
        - Directeur Académique : uniquement son campus
        """
        from datetime import timedelta
        from django.db.models import Count, Q
        from django.utils import timezone
        from apps.users.models import Utilisateur
        from apps.academic.models import Filiere
        from apps.library.models import Document

        user = request.user
        if user.role not in ('DG', 'DIRECTEUR'):
            return Response(
                {'error': "Accès réservé au DG et au Directeur Académique."},
                status=status.HTTP_403_FORBIDDEN,
            )

        depuis_30j = timezone.now() - timedelta(days=30)

        # Comptes utilisateurs par campus et par rôle, en une seule requête
        users_par_campus = {
            row['campus']: row
            for row in Utilisateur.objects.exclude(campus__isnull=True)
            .values('campus')
            .annotate(
                nb_etudiants=Count('id', filter=Q(role='ETUDIANT', est_actif=True)),
                nb_enseignants=Count('id', filter=Q(role='ENSEIGNANT', est_actif=True)),
                nb_directeurs=Count('id', filter=Q(role='DIRECTEUR', est_actif=True)),
                nb_personnel=Count('id', filter=Q(
                    role__in=['SCOLARITE', 'COMPTABILITE', 'COMMUNICATION', 'RH'],
                    est_actif=True,
                )),
                nouveaux_30j=Count('id', filter=Q(date_creation__gte=depuis_30j)),
            )
        }

        # Filières & documents par campus
        filieres_par_campus = {
            row['campus']: row['nb']
            for row in Filiere.objects.values('campus').annotate(nb=Count('id', distinct=True))
        }
        docs_par_campus = {
            row['filiere__campus']: row['nb']
            for row in Document.objects.values('filiere__campus').annotate(nb=Count('id', distinct=True))
        }

        campus_qs = Campus.objects.filter(est_actif=True).order_by('nom')
        if user.role == 'DIRECTEUR':
            if not user.campus:
                return Response({'campus': [], 'fenetre_jours': 30})
            campus_qs = campus_qs.filter(id=user.campus.id)

        data = []
        for c in campus_qs:
            u = users_par_campus.get(c.id, {})
            data.append({
                'campus_id': str(c.id),
                'code': c.code,
                'nom': c.nom,
                'ville': c.ville,
                'nb_etudiants': u.get('nb_etudiants', 0),
                'nb_enseignants': u.get('nb_enseignants', 0),
                'nb_directeurs': u.get('nb_directeurs', 0),
                'nb_personnel': u.get('nb_personnel', 0),
                'nouveaux_30j': u.get('nouveaux_30j', 0),
                'nb_filieres': filieres_par_campus.get(c.id, 0),
                'nb_documents': docs_par_campus.get(c.id, 0),
            })

        return Response({'campus': data, 'fenetre_jours': 30})


class AnneeAcademiqueViewSet(viewsets.ModelViewSet):
    """
    CRUD Année Académique
    - Directeur: CRUD sur son campus
    - DG: Lecture tous campus
    """
    queryset = AnneeAcademique.objects.all()
    serializer_class = AnneeAcademiqueSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['campus', 'est_active', 'est_cloturee', 'semestre_actuel']
    search_fields = ['libelle']
    ordering = ['-libelle']
    
    def get_queryset(self):
        user = self.request.user
        queryset = AnneeAcademique.objects.all()
        
        # Directeur ne voit que son campus
        if user.role == 'DIRECTEUR' and user.campus:
            queryset = queryset.filter(campus=user.campus)
        
        return queryset.select_related('campus')
    
    def perform_create(self, serializer):
        user = self.request.user
        # Directeur ne peut créer que pour son campus
        if user.role == 'DIRECTEUR':
            serializer.save(cree_par=user, campus=user.campus)
        else:
            serializer.save(cree_par=user)
    
    @action(detail=True, methods=['post'])
    def set_active(self, request, pk=None):
        """Activer cette année (désactive les autres)"""
        annee = self.get_object()
        annee.est_active = True
        annee.save()
        return Response({'status': f'Année {annee.libelle} activée'})
    
    @action(detail=True, methods=['post'])
    def cloturer(self, request, pk=None):
        """Clôturer l'année académique"""
        annee = self.get_object()
        annee.est_cloturee = True
        annee.est_active = False
        annee.save()
        return Response({'status': f'Année {annee.libelle} clôturée'})


class SalleViewSet(viewsets.ModelViewSet):
    """
    CRUD Salles
    - Directeur: CRUD sur son campus
    """
    queryset = Salle.objects.all()
    serializer_class = SalleSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['campus', 'type_salle', 'est_active']
    search_fields = ['code_salle', 'nom_salle', 'batiment']
    ordering = ['code_salle']
    
    def get_queryset(self):
        user = self.request.user
        queryset = Salle.objects.all()
        
        # Directeur ne voit que son campus
        if user.role == 'DIRECTEUR' and user.campus:
            queryset = queryset.filter(campus=user.campus)
        
        return queryset.select_related('campus')
    
    def perform_create(self, serializer):
        user = self.request.user
        # Directeur ne peut créer que pour son campus
        if user.role == 'DIRECTEUR':
            serializer.save(campus=user.campus)
        else:
            serializer.save()
