"""
Views Academic - Filières
URLs: /api/v1/academic/
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from django.db import models
from .models import Filiere, NiveauEtude
from .serializers import FiliereSerializer, FiliereListSerializer, NiveauEtudeSerializer
from apps.users.permissions import IsDG, IsAdministratif


class NiveauEtudeViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Liste des niveaux d'étude (lecture seule)
    - Tous les utilisateurs authentifiés peuvent voir
    """
    queryset = NiveauEtude.objects.all()
    serializer_class = NiveauEtudeSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['diplome']
    ordering = ['ordre']


class FiliereViewSet(viewsets.ModelViewSet):
    """
    CRUD Filières
    - DG: CRUD complet
    - Directeur/Scolarité: Lecture
    """
    queryset = Filiere.objects.all()
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['grade', 'est_active', 'campus']
    search_fields = ['code', 'nom']
    ordering = ['code']

    def get_serializer_class(self):
        if self.action == 'list':
            return FiliereListSerializer
        return FiliereSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsDG()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = Filiere.objects.all()

        # Directeur: filières de son campus
        if user.role == 'DIRECTEUR' and user.campus:
            queryset = queryset.filter(campus=user.campus)

        return queryset.prefetch_related('campus')
    
    @action(detail=True, methods=['get'])
    def etudiants(self, request, pk=None):
        """
        GET /api/v1/academic/filieres/{id}/etudiants/
        Liste des étudiants de la filière (temps réel)
        """
        filiere = self.get_object()
        from apps.users.models import EtudiantProfile
        from apps.users.serializers import EtudiantProfileSerializer
        
        etudiants = EtudiantProfile.objects.filter(
            filiere=filiere,
            situation='ACTIF'
        ).select_related('utilisateur', 'filiere')
        
        # Filtrer par campus si Directeur
        if request.user.is_directeur and request.user.campus:
            etudiants = etudiants.filter(utilisateur__campus=request.user.campus)
        
        serializer = EtudiantProfileSerializer(etudiants, many=True)
        return Response({
            'filiere': filiere.code,
            'total': etudiants.count(),
            'etudiants': serializer.data
        })
    
    @action(detail=False, methods=['get'], permission_classes=[IsDG])
    def stats_effectifs(self, request):
        """
        GET /api/v1/academic/filieres/stats-effectifs/
        Stats effectifs par filière (DG uniquement)
        """
        from django.db.models import Count
        from apps.users.models import EtudiantProfile
        
        stats = Filiere.objects.annotate(
            nb_etudiants=Count('etudiants', filter=models.Q(
                etudiants__situation='ACTIF'
            ))
        ).values('code', 'nom', 'nb_etudiants')
        
        return Response({'stats': list(stats)})
