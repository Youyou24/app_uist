"""
Configuration globale pytest pour le backend UIST-2ITS
Fixtures et utilitaires partagés pour tous les tests.
"""

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

Utilisateur = get_user_model()


# =============================================================================
# FIXTURES DE BASE
# =============================================================================

@pytest.fixture
def api_client():
    """Client API REST non authentifié."""
    return APIClient()


@pytest.fixture
def auth_client(api_client):
    """Client API avec factory pour créer des utilisateurs authentifiés."""
    def _create_auth_user(user):
        refresh = RefreshToken.for_user(user)
        api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(refresh.access_token)}')
        return api_client
    return _create_auth_user


# =============================================================================
# FIXTURES UTILISATEURS PAR RÔLE
# =============================================================================

@pytest.fixture
def user_dg(db):
    """Crée un utilisateur DG (Directeur Général)."""
    return Utilisateur.objects.create_user(
        username='dg_test',
        email='dg@test.com',
        password='testpass123',
        role=Utilisateur.Role.DG,
        matricule='DG-2024-001',
        first_name='Directeur',
        last_name='General'
    )


@pytest.fixture
def user_directeur(db):
    """Crée un utilisateur Directeur d'établissement."""
    return Utilisateur.objects.create_user(
        username='directeur_test',
        email='directeur@test.com',
        password='testpass123',
        role=Utilisateur.Role.DIRECTEUR,
        matricule='DIR-2024-001',
        first_name='Directeur',
        last_name='Campus'
    )


@pytest.fixture
def user_scolarite(db):
    """Crée un utilisateur Scolarité."""
    return Utilisateur.objects.create_user(
        username='scolarite_test',
        email='scolarite@test.com',
        password='testpass123',
        role=Utilisateur.Role.SCOLARITE,
        matricule='SCO-2024-001',
        first_name='Agent',
        last_name='Scolarite'
    )


@pytest.fixture
def user_enseignant(db):
    """Crée un utilisateur Enseignant."""
    return Utilisateur.objects.create_user(
        username='enseignant_test',
        email='enseignant@test.com',
        password='testpass123',
        role=Utilisateur.Role.ENSEIGNANT,
        matricule='ENS-2024-001',
        first_name='Jean',
        last_name='Dupont'
    )


@pytest.fixture
def user_etudiant(db):
    """Crée un utilisateur Étudiant."""
    return Utilisateur.objects.create_user(
        username='etudiant_test',
        email='etudiant@test.com',
        password='testpass123',
        role=Utilisateur.Role.ETUDIANT,
        matricule='ETU-2024-DAWM-0001',
        first_name='Marie',
        last_name='Martin'
    )


@pytest.fixture
def user_parent(db):
    """Crée un utilisateur Parent."""
    return Utilisateur.objects.create_user(
        username='parent_test',
        email='parent@test.com',
        password='testpass123',
        role=Utilisateur.Role.PARENT,
        matricule='PAR-2024-001',
        first_name='Pierre',
        last_name='Durand'
    )


# =============================================================================
# FIXTURES CLIENTS AUTHENTIFIÉS
# =============================================================================

@pytest.fixture
def client_dg(api_client, user_dg):
    """Client API authentifié en tant que DG."""
    refresh = RefreshToken.for_user(user_dg)
    api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(refresh.access_token)}')
    return api_client


@pytest.fixture
def client_directeur(api_client, user_directeur):
    """Client API authentifié en tant que Directeur."""
    refresh = RefreshToken.for_user(user_directeur)
    api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(refresh.access_token)}')
    return api_client


@pytest.fixture
def client_scolarite(api_client, user_scolarite):
    """Client API authentifié en tant que Scolarité."""
    refresh = RefreshToken.for_user(user_scolarite)
    api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(refresh.access_token)}')
    return api_client


@pytest.fixture
def client_enseignant(api_client, user_enseignant):
    """Client API authentifié en tant qu'Enseignant."""
    refresh = RefreshToken.for_user(user_enseignant)
    api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(refresh.access_token)}')
    return api_client


@pytest.fixture
def client_etudiant(api_client, user_etudiant):
    """Client API authentifié en tant qu'Étudiant."""
    refresh = RefreshToken.for_user(user_etudiant)
    api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(refresh.access_token)}')
    return api_client


@pytest.fixture
def client_parent(api_client, user_parent):
    """Client API authentifié en tant que Parent."""
    refresh = RefreshToken.for_user(user_parent)
    api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(refresh.access_token)}')
    return api_client


# =============================================================================
# FIXTURES UTILITAIRES
# =============================================================================

@pytest.fixture
def auth_headers(user_etudiant):
    """Génère les headers d'authentification pour un utilisateur."""
    refresh = RefreshToken.for_user(user_etudiant)
    return {'HTTP_AUTHORIZATION': f'Bearer {str(refresh.access_token)}'}
