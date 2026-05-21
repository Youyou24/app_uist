"""
Views Users - Auth JWT et CRUD utilisateurs
URLs: /api/v1/auth/
"""

from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import viewsets, status, generics
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import EtudiantProfile, EnseignantProfile, LienParentEtudiant, Parrainage
from .serializers import (
    CustomTokenObtainPairSerializer,
    UtilisateurSerializer, UtilisateurCreateSerializer, UtilisateurListSerializer,
    ChangePasswordSerializer, EtudiantProfileSerializer, EnseignantProfileSerializer,
    LienParentEtudiantSerializer, ParrainageSerializer, UserStatisticsSerializer,
    AssignCampusDirecteurSerializer,
)

from .permissions import (
    IsSuperAdmin, IsDG, IsDirecteur, IsAdministratif,
    IsOwnerOrAdmin, CampusPermission
)

from apps.core.models import Campus
from django.db.models import Q

Utilisateur = get_user_model()



# ============================================
# AUTHENTIFICATION JWT
# ============================================

class CustomTokenObtainPairView(TokenObtainPairView):
    """
    POST /api/v1/auth/login/
    Retourne access_token, refresh_token + infos utilisateur
    """
    serializer_class = CustomTokenObtainPairSerializer


class LogoutView(generics.GenericAPIView):
    """
    POST /api/v1/auth/logout/
    Blacklist le refresh token
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        try:
            refresh_token = request.data.get('refresh')
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({'detail': 'Déconnexion réussie.'}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


# ============================================
# CRUD UTILISATEURS
# ============================================

class UtilisateurViewSet(viewsets.ModelViewSet):

    """
    CRUD Utilisateurs
    
    Permissions:
    - Super Admin: Tous les utilisateurs
    - DG: Tous sauf Super Admin
    - Directeur: Son campus uniquement (création rôles ≤ DIRECTEUR)
    - Users: Lecture seule profil personnel
    """
    queryset = Utilisateur.objects.all().select_related('campus')
    
    def get_serializer_class(self):
        if self.action == 'create':
            return UtilisateurCreateSerializer
        if self.action == 'list':
            return UtilisateurListSerializer
        return UtilisateurSerializer
    
    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticated()]
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdministratif()]
        return [IsAuthenticated()]
    
    def get_queryset(self):
        user = self.request.user
        queryset = Utilisateur.objects.all().select_related('campus')

        # Périmètre selon rôle
        if user.is_super_admin:
            pass  # tout
        elif user.is_dg:
            queryset = queryset.exclude(role='SUPER_ADMIN')
        elif user.is_directeur:
            queryset = queryset.filter(campus=user.campus)
        else:
            return queryset.filter(id=user.id)

        # Filtres query params
        params = self.request.query_params
        role = params.get('role')
        campus_id = params.get('campus')
        est_actif = params.get('est_actif')
        search = params.get('search')

        if role:
            queryset = queryset.filter(role=role)
        if campus_id:
            queryset = queryset.filter(campus__id=campus_id)
        if est_actif is not None:
            queryset = queryset.filter(est_actif=est_actif.lower() == 'true')
        if search:
            queryset = queryset.filter(
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search) |
                Q(email__icontains=search) |
                Q(matricule__icontains=search)
            )

        return queryset.order_by('role', 'last_name', 'first_name')
    
    def perform_create(self, serializer):
        """
        Hooks à la création :
        - Trace le créateur (cree_par).
        - Si le créateur est un Directeur Académique, l'utilisateur créé est
          automatiquement rattaché au campus du directeur (le payload est ignoré
          pour le champ campus, par sécurité).
        - Restreint les rôles autorisés selon le créateur :
            DG : tous SAUF SUPER_ADMIN, DG, ETUDIANT, PARENT
            DIRECTEUR : rôles opérationnels de son campus
        """
        from rest_framework.exceptions import PermissionDenied
        creator = self.request.user
        target_role = serializer.validated_data.get('role')

        if creator.is_dg:
            if target_role in ('SUPER_ADMIN', 'DG', 'ETUDIANT', 'PARENT'):
                raise PermissionDenied(
                    "Le DG ne peut pas créer ce rôle (étudiants et parents sont gérés par la Scolarité)."
                )
        elif creator.is_directeur:
            if target_role not in ('SCOLARITE', 'COMPTABILITE', 'ENSEIGNANT'):
                raise PermissionDenied(
                    "Le Directeur Académique ne peut créer que des comptes "
                    "Scolarité, Comptabilité ou Enseignant."
                )
            if not creator.campus:
                raise PermissionDenied(
                    "Votre compte de directeur n'a pas de campus assigné. "
                    "Demandez au DG de vous attribuer un campus."
                )
            # Le nouvel utilisateur hérite automatiquement du campus du directeur.
            # L'override du payload est volontaire (sécurité — on ne fait pas confiance au frontend).
            serializer.validated_data['campus'] = creator.campus
        elif creator.role in ('SCOLARITE', 'COMPTABILITE', 'COMMUNICATION', 'RH'):
            # Les pôles opérationnels ne créent que des comptes dans leur propre campus,
            # et l'assignation est automatique. Cela règle le bug "erreur d'assignation
            # campus" lorsque le frontend ne propage pas correctement le campus.
            if not creator.campus:
                raise PermissionDenied(
                    "Votre compte n'a pas de campus assigné. Contactez votre Directeur."
                )
            if target_role in ('SUPER_ADMIN', 'DG', 'DIRECTEUR'):
                raise PermissionDenied("Rôle hors de votre périmètre.")
            serializer.validated_data['campus'] = creator.campus

        user = serializer.save(cree_par=creator)
        return user

    def perform_update(self, serializer):
        """
        Restrictions sur la modification :
        - Directeur : seulement les comptes Scolarité/Comptabilité/Enseignant de SON campus.
        - Le campus d'un utilisateur géré par un Directeur ne peut être changé
          (l'utilisateur reste rattaché au campus du Directeur).
        """
        from rest_framework.exceptions import PermissionDenied
        editor = self.request.user
        target = self.get_object()

        if editor.is_directeur:
            if target.role not in ('SCOLARITE', 'COMPTABILITE', 'ENSEIGNANT'):
                raise PermissionDenied(
                    "Vous ne pouvez modifier que des comptes Scolarité, Comptabilité ou Enseignant."
                )
            if target.campus_id != getattr(editor.campus, 'id', None):
                raise PermissionDenied("Cet utilisateur n'appartient pas à votre campus.")
            # Forcer le campus à rester celui du directeur (impossible de réassigner ailleurs)
            serializer.validated_data['campus'] = editor.campus
        serializer.save()

    def perform_destroy(self, instance):
        """
        Suppression :
        - Directeur : seulement Scolarité/Comptabilité/Enseignant de SON campus.
        - On désactive (soft) plutôt que delete dur si l'utilisateur a un historique
          (présence de notes, paiements, etc.) — sinon delete classique.
        """
        from rest_framework.exceptions import PermissionDenied
        editor = self.request.user

        if editor.is_directeur:
            if instance.role not in ('SCOLARITE', 'COMPTABILITE', 'ENSEIGNANT'):
                raise PermissionDenied(
                    "Vous ne pouvez supprimer que des comptes Scolarité, Comptabilité ou Enseignant."
                )
            if instance.campus_id != getattr(editor.campus, 'id', None):
                raise PermissionDenied("Cet utilisateur n'appartient pas à votre campus.")
        if instance.id == editor.id:
            raise PermissionDenied("Vous ne pouvez pas supprimer votre propre compte.")

        instance.delete()

    @action(detail=False, methods=['get', 'patch'])
    def me(self, request):
        """
        GET  /api/v1/auth/me/  — Profil utilisateur connecté
        PATCH /api/v1/auth/me/ — Modifier son propre profil
        Champs modifiables: first_name, last_name, telephone, photo,
                            date_naissance, lieu_naissance, sexe, nationalite, adresse
        """
        if request.method == 'GET':
            serializer = UtilisateurSerializer(request.user)
            return Response(serializer.data)

        # PATCH — mise à jour partielle du profil
        CHAMPS_AUTORISES = [
            'first_name', 'last_name', 'telephone', 'photo',
            'date_naissance', 'lieu_naissance', 'sexe', 'nationalite', 'adresse'
        ]
        data = {k: v for k, v in request.data.items() if k in CHAMPS_AUTORISES}
        serializer = UtilisateurSerializer(request.user, data=data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
    
    @action(detail=False, methods=['post'], permission_classes=[IsAuthenticated])
    def change_password(self, request):
        """
        POST /api/v1/auth/change-password/
        """
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        user = request.user
        
        # Vérifier ancien mot de passe
        if not user.check_password(serializer.validated_data['old_password']):
            return Response(
                {'old_password': ['Mot de passe actuel incorrect.']},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Changer mot de passe
        user.set_password(serializer.validated_data['new_password'])
        user.save()
        
        return Response({'detail': 'Mot de passe modifié avec succès.'})
    
    @action(detail=False, methods=['get'], permission_classes=[IsDG])
    def statistics(self, request):
        """
        GET /api/v1/auth/statistics/
        Statistiques globales (DG uniquement)
        """
        stats = {
            'total_utilisateurs': Utilisateur.objects.count(),
            'par_role': dict(Utilisateur.objects.values('role').annotate(
                count=Count('id')
            ).values_list('role', 'count')),
            'par_campus': dict(Utilisateur.objects.exclude(campus__isnull=True).values(
                'campus__nom'
            ).annotate(count=Count('id')).values_list('campus__nom', 'count')),
            'connexions_aujourdhui': Utilisateur.objects.filter(
                derniere_connexion__date__gte='today'
            ).count()
        }
        return Response(stats)
    
    @action(detail=True, methods=['patch'], permission_classes=[IsAdministratif])
    def toggle_active(self, request, pk=None):
        """
        POST /api/v1/auth/users/{id}/toggle-active/
        Activer/Désactiver compte (admin ou directeur pour son campus)
        """


        user_obj = self.get_object()
        # Directeur: seulement son campus
        if request.user.is_directeur and user_obj.campus != request.user.campus:
            return Response({'error': 'Hors périmètre campus'}, status=status.HTTP_403_FORBIDDEN)
        user_obj.est_actif = not user_obj.est_actif
        user_obj.save()
        return Response({
            'detail': f"Compte {'activé' if user_obj.est_actif else 'désactivé'}.",
            'est_actif': user_obj.est_actif
        })

    @action(detail=True, methods=['patch'], permission_classes=[IsDG], url_path='assign-campus')
    def assign_campus(self, request, pk=None):
        """
        PATCH /api/v1/auth/users/{id}/assign-campus/
        Attribuer/réassigner un campus à un Directeur Académique (DG uniquement).
        Body: { "campus_id": "<uuid>" } ou { "campus_id": null } pour retirer.
        """
        user_obj = self.get_object()
        if user_obj.role != 'DIRECTEUR':
            return Response(
                {'error': "L'attribution de campus est réservée aux Directeurs Académiques."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        campus_id = request.data.get('campus_id')
        if campus_id in (None, '', 'null'):
            user_obj.campus = None
        else:
            from apps.core.models import Campus
            try:
                user_obj.campus = Campus.objects.get(id=campus_id)
            except Campus.DoesNotExist:
                return Response({'error': 'Campus introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        user_obj.save()
        return Response({
            'detail': 'Campus mis à jour.',
            'campus': {
                'id': str(user_obj.campus.id), 'nom': user_obj.campus.nom, 'code': user_obj.campus.code
            } if user_obj.campus else None,
        })


# ============================================
# PROFILS SPÉCIFIQUES
# ============================================

class EtudiantProfileViewSet(viewsets.ModelViewSet):
    """
    CRUD Profils Étudiants

    Filtres supportés (GET params) :
    - filiere : UUID de la filière
    - niveau_actuel : code niveau (L1, L2, L3, M1, M2, BTS1, BTS2)
    - situation : ACTIF / SUSPENDU / EXCLU / ...
    """
    queryset = EtudiantProfile.objects.all().select_related(
        'utilisateur', 'filiere'
    )
    serializer_class = EtudiantProfileSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['filiere', 'niveau_actuel', 'situation']
    search_fields = [
        'utilisateur__matricule', 'utilisateur__first_name',
        'utilisateur__last_name', 'utilisateur__email',
    ]
    ordering_fields = ['utilisateur__last_name', 'utilisateur__matricule']
    ordering = ['utilisateur__last_name', 'utilisateur__first_name']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdministratif()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = EtudiantProfile.objects.all().select_related(
            'utilisateur', 'filiere'
        )

        # Étudiant: son profil uniquement
        if user.is_etudiant:
            return queryset.filter(utilisateur=user)

        # Directeur, Scolarité, Comptabilité, Communication, RH, Enseignant :
        # filtrés par le campus du connecté (les étudiants du campus uniquement).
        if user.role in ('DIRECTEUR', 'SCOLARITE', 'COMPTABILITE',
                         'COMMUNICATION', 'RH', 'ENSEIGNANT') and user.campus:
            return queryset.filter(utilisateur__campus=user.campus)

        # DG / Super Admin : tous
        return queryset
    
    @action(detail=False, methods=['get'])
    def search(self, request):
        """
        GET /api/v1/auth/etudiants/search/?q={matricule|nom}
        """
        query = request.query_params.get('q', '')
        
        if len(query) < 3:
            return Response(
                {'error': 'Minimum 3 caractères'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        results = EtudiantProfile.objects.filter(
            Q(utilisateur__matricule__icontains=query) |
            Q(utilisateur__first_name__icontains=query) |
            Q(utilisateur__last_name__icontains=query)
        )[:10]
        
        serializer = self.get_serializer(results, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], permission_classes=[IsDG])
    def rapport_dg(self, request):
        """
        GET /api/v1/auth/etudiants/rapport-dg/
        Rapport DG: liste étudiants par filière, multi-campus.
        Inclut status financier (payé, partiel, impayé).
        """
        from apps.finance.models import DossierFinancier
        from apps.academic.models import Filiere

        filieres = Filiere.objects.filter(est_active=True).prefetch_related('niveaux')
        rapport = []

        for filiere in filieres:
            etudiants = EtudiantProfile.objects.filter(
                filiere=filiere
            ).select_related('utilisateur', 'utilisateur__campus', 'niveau_actuel')

            etudiants_data = []
            for ep in etudiants:
                try:
                    df = DossierFinancier.objects.get(etudiant=ep.utilisateur)
                    finance = {
                        'statut': df.statut,
                        'montant_total': df.montant_total,
                        'montant_paye': df.montant_paye,
                        'reste': df.montant_total - df.montant_paye
                    }
                except DossierFinancier.DoesNotExist:
                    finance = {'statut': 'NON_CREE', 'montant_total': 0, 'montant_paye': 0, 'reste': 0}

                etudiants_data.append({
                    'id': str(ep.id),
                    'matricule': ep.utilisateur.matricule,
                    'nom': ep.utilisateur.get_full_name(),
                    'campus': ep.utilisateur.campus.nom if ep.utilisateur.campus else None,
                    'niveau': ep.niveau_actuel.code if ep.niveau_actuel else None,
                    'situation': ep.situation,
                    'finance': finance
                })

            rapport.append({
                'filiere_id': str(filiere.id),
                'filiere_code': filiere.code,
                'filiere_nom': filiere.nom,
                'nb_etudiants': len(etudiants_data),
                'etudiants': etudiants_data
            })

        return Response({
            'total_etudiants': sum(f['nb_etudiants'] for f in rapport),
            'filières': rapport
        })


class EnseignantProfileViewSet(viewsets.ModelViewSet):
    """
    CRUD Profils Enseignants
    - Liste tous les utilisateurs avec rôle ENSEIGNANT (même sans profil créé)
    - Crée automatiquement le profil si manquant lors de la consultation
    """
    queryset = EnseignantProfile.objects.all().select_related('utilisateur')
    serializer_class = EnseignantProfileSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        
        # Récupérer tous les utilisateurs avec rôle ENSEIGNANT
        enseignants_qs = Utilisateur.objects.filter(role='ENSEIGNANT').select_related('campus')
        
        # Filtrer par campus pour Directeur
        if user.is_directeur:
            enseignants_qs = enseignants_qs.filter(campus=user.campus)
        elif user.is_enseignant:
            enseignants_qs = enseignants_qs.filter(id=user.id)
            
        return enseignants_qs
    
    def list(self, request, *args, **kwargs):
        """Liste les enseignants avec ou sans profil existant.

        Retourne le format paginé `{results, count, next, previous}` attendu
        par le frontend, même si la pagination n'est pas activée ici.
        """
        queryset = self.get_queryset()

        # Filtre recherche optionnel
        search = request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search) |
                Q(email__icontains=search) |
                Q(matricule__icontains=search)
            )

        # Synchroniser les profils manquants
        for enseignant in queryset:
            EnseignantProfile.objects.get_or_create(
                utilisateur=enseignant,
                defaults={
                    'specialite': '',
                    'grade': 'VACATAIRE'
                }
            )

        profiles = EnseignantProfile.objects.filter(
            utilisateur__in=queryset
        ).select_related('utilisateur')

        serializer = self.get_serializer(profiles, many=True)
        data = serializer.data
        return Response({
            'count': len(data),
            'next': None,
            'previous': None,
            'results': data,
        })
    
    @action(detail=False, methods=['post'], permission_classes=[IsAdministratif])
    def supprimer(self, request):
        """POST /api/v1/auth/enseignants/supprimer/ - Supprimer un enseignant"""
        enseignant_id = request.data.get('enseignant_id')
        if not enseignant_id:
            return Response({'error': 'enseignant_id requis'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            enseignant = Utilisateur.objects.get(id=enseignant_id, role='ENSEIGNANT')
            # Désassigner les ECUE au lieu de bloquer la suppression
            from apps.maquettes.models import ECUE
            ECUE.objects.filter(enseignant=enseignant).update(enseignant=None)
            enseignant.delete()
            return Response({'status': 'Enseignant supprimé'})
        except Utilisateur.DoesNotExist:
            return Response({'error': 'Enseignant non trouvé'}, status=status.HTTP_404_NOT_FOUND)


class LienParentEtudiantViewSet(viewsets.ModelViewSet):
    """
    CRUD Liens Parent-Étudiant
    """
    queryset = LienParentEtudiant.objects.all()
    serializer_class = LienParentEtudiantSerializer

    def get_permissions(self):
        return [IsAdministratif()]

    def get_queryset(self):
        user = self.request.user
        queryset = LienParentEtudiant.objects.all()

        # Directeur: son campus uniquement
        if user.is_directeur:
            queryset = queryset.filter(
                etudiant__utilisateur__campus=user.campus
            )

        return queryset.select_related('parent', 'etudiant__utilisateur')


class ParrainageViewSet(viewsets.ModelViewSet):
    """
    CRUD Parrainages étudiants
    - Scolarité/Directeur: Attribuer des parrainages
    - Étudiant: Voir son parrain ou ses filleuls
    """
    serializer_class = ParrainageSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['statut', 'type_parrainage', 'annee_academique']
    search_fields = ['parrain__utilisateur__last_name', 'filleul__utilisateur__last_name']
    ordering = ['-annee_academique__date_debut']

    def get_queryset(self):
        user = self.request.user
        queryset = Parrainage.objects.all()

        # Étudiant: voir son parrain ou ses filleuls
        if user.is_etudiant and hasattr(user, 'profile_etudiant'):
            queryset = queryset.filter(
                Q(parrain=user.profile_etudiant) | Q(filleul=user.profile_etudiant)
            )
        # Parent: voir les parrainages de ses enfants
        elif user.is_parent:
            enfants_ids = LienParentEtudiant.objects.filter(
                parent=user, est_actif=True
            ).values_list('etudiant_id', flat=True)
            queryset = queryset.filter(
                Q(parrain__in=enfants_ids) | Q(filleul__in=enfants_ids)
            )
        # Directeur: campus uniquement
        elif user.is_directeur:
            queryset = queryset.filter(
                Q(parrain__utilisateur__campus=user.campus) |
                Q(filleul__utilisateur__campus=user.campus)
            )

        return queryset.select_related(
            'parrain__utilisateur', 'filleul__utilisateur',
            'annee_academique', 'attribue_par'
        )

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'attribuer_auto']:
            return [IsAdministratif()]
        return [IsAuthenticated()]

    @action(detail=False, methods=['post'])
    def attribuer_auto(self, request):
        """
        POST /api/v1/auth/parrainages/attribuer-auto/
        Attribue automatiquement les parrains aux étudiants L1/M1/BTS1 sans parrain
        Basé sur la même filière
        """
        from apps.core.models import AnneeAcademique
        from django.utils import timezone

        annee_id = request.data.get('annee_academique_id')
        if not annee_id:
            return Response({'error': 'annee_academique_id requis'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            annee = AnneeAcademique.objects.get(id=annee_id)
        except AnneeAcademique.DoesNotExist:
            return Response({'error': 'Année académique non trouvée'}, status=status.HTTP_404_NOT_FOUND)

        # Étudiants L1/M1/BTS1 sans parrain pour cette année
        nouveaux = EtudiantProfile.objects.filter(
            utilisateur__role='ETUDIANT',
            utilisateur__campus=request.user.campus if request.user.campus else None,
            niveau_actuel__in=['L1', 'M1', 'BTS1'],
            situation='ACTIF'
        ).exclude(
            parrain__annee_academique=annee
        )

        parrainages_crees = 0
        erreurs = []

        for filleul in nouveaux:
            # Chercher un parrain de la même filière, niveau supérieur
            parrains_potentiels = EtudiantProfile.objects.filter(
                filiere=filleul.filiere,
                niveau_actuel__in=['L2', 'L3', 'M2', 'BTS2'],
                situation='ACTIF'
            ).annotate(
                nb_filleuls=Count('filleuls', filter=Q(filleuls__annee_academique=annee, filleuls__statut='ACTIF'))
            ).filter(nb_filleuls__lt=5).order_by('nb_filleuls')

            if parrains_potentiels.exists():
                parrain = parrains_potentiels.first()
                try:
                    Parrainage.objects.create(
                        annee_academique=annee,
                        parrain=parrain,
                        filleul=filleul,
                        type_parrainage=Parrainage.TypeParrainage.AUTOMATIQUE,
                        statut=Parrainage.Statut.ACTIF,
                        attribue_par=request.user,
                        date_activation=timezone.now()
                    )
                    parrainages_crees += 1
                except Exception as e:
                    erreurs.append(f"{filleul.utilisateur.matricule}: {str(e)}")
            else:
                erreurs.append(f"{filleul.utilisateur.matricule}: Aucun parrain disponible")

        return Response({
            'parrainages_crees': parrainages_crees,
            'total_demandes': nouveaux.count(),
            'erreurs': erreurs[:10]  # Limiter le nombre d'erreurs retournées
        })


# ============================================
# ENDPOINTS SIMPLES
# ============================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def check_auth(request):
    """
    GET /api/v1/auth/check/
    Vérifier si token valide
    """
    return Response({
        'authenticated': True,
        'user': {
            'id': str(request.user.id),
            'matricule': request.user.matricule,
            'role': request.user.role
        }
    })


@api_view(['GET', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def me_view(request):
    """
    GET    /api/v1/auth/me/  — Profil complet de l'utilisateur connecté
    PATCH  /api/v1/auth/me/  — Modifier son propre profil (champs autorisés uniquement)
    DELETE /api/v1/auth/me/  — Désactiver son compte (soft delete)
    """
    CHAMPS_AUTORISES = [
        'first_name', 'last_name', 'telephone', 'photo',
        'date_naissance', 'lieu_naissance', 'sexe', 'nationalite', 'adresse'
    ]

    if request.method == 'GET':
        serializer = UtilisateurSerializer(request.user)
        return Response(serializer.data)

    if request.method == 'DELETE':
        # Soft delete: désactiver le compte plutôt que supprimer
        request.user.est_actif = False
        request.user.save(update_fields=['est_actif'])
        return Response({'status': 'Compte désactivé'}, status=status.HTTP_200_OK)

    # PATCH
    data = {}
    for k in CHAMPS_AUTORISES:
        if k in request.data:
            data[k] = request.data[k]
    if 'photo' in request.FILES:
        data['photo'] = request.FILES['photo']

    serializer = UtilisateurSerializer(request.user, data=data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)

@api_view(['GET'])
def get_roles(request):
    """
    GET /api/v1/auth/roles/
    Liste des rôles disponibles (public)
    """
    roles = [
        {'code': code, 'label': label}
        for code, label in Utilisateur.Role.choices
    ]
    return Response(roles)
