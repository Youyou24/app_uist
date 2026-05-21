"""
URLs Users - Auth et CRUD utilisateurs
"""

from django.urls import path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    CustomTokenObtainPairView, LogoutView,
    UtilisateurViewSet, EtudiantProfileViewSet, EnseignantProfileViewSet,
    LienParentEtudiantViewSet, ParrainageViewSet,
    check_auth, get_roles, me_view
)

router = DefaultRouter()
router.register(r'users', UtilisateurViewSet, basename='utilisateur')
router.register(r'etudiants', EtudiantProfileViewSet, basename='etudiant-profile')
router.register(r'enseignants', EnseignantProfileViewSet, basename='enseignant-profile')
router.register(r'liens-parents', LienParentEtudiantViewSet, basename='lien-parent')
router.register(r'parrainages', ParrainageViewSet, basename='parrainage')

urlpatterns = [
    # Auth JWT
    path('login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('check/', check_auth, name='check_auth'),
    path('roles/', get_roles, name='roles'),
    # Alias court pour le profil connecté (GET + PATCH)
    path('me/', me_view, name='me'),
]

urlpatterns += router.urls
