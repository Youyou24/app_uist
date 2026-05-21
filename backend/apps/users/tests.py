"""
Tests Unitaires et d'Intégration - Module Users
Couverture: modèles, permissions, serializers, vues API.
"""

import pytest
from django.urls import reverse
from rest_framework import status
from django.contrib.auth import get_user_model
from .factories import (
    UtilisateurFactory, DGFactory, DirecteurFactory, 
    ScolariteFactory, EnseignantFactory, EtudiantFactory, ParentFactory
)

Utilisateur = get_user_model()


# =============================================================================
# TESTS UNITAIRES - MODÈLES
# =============================================================================

@pytest.mark.unit
@pytest.mark.django_db
class TestUtilisateurModel:
    """Tests unitaires du modèle Utilisateur."""
    
    def test_creation_utilisateur_basique(self):
        """Test la création d'un utilisateur basique."""
        user = Utilisateur.objects.create_user(
            username='testuser',
            email='test@test.com',
            password='testpass123',
            role=Utilisateur.Role.ETUDIANT,
            matricule='ETU-2024-TEST-0001'
        )
        assert user.username == 'testuser'
        assert user.email == 'test@test.com'
        assert user.role == Utilisateur.Role.ETUDIANT
        assert user.matricule == 'ETU-2024-TEST-0001'
        assert user.is_active is True
        assert user.check_password('testpass123')
    
    def test_matricule_unique(self):
        """Test que le matricule doit être unique."""
        Utilisateur.objects.create_user(
            username='user1',
            email='user1@test.com',
            password='testpass123',
            role=Utilisateur.Role.ETUDIANT,
            matricule='UNIQUE-001'
        )
        
        with pytest.raises(Exception):  # IntegrityError
            Utilisateur.objects.create_user(
                username='user2',
                email='user2@test.com',
                password='testpass123',
                role=Utilisateur.Role.ETUDIANT,
                matricule='UNIQUE-001'
            )
    
    def test_hierarchie_roles_ordre(self):
        """Test l'ordre de la hiérarchie des rôles."""
        assert Utilisateur.Role.SUPER_ADMIN < Utilisateur.Role.DG
        assert Utilisateur.Role.DG < Utilisateur.Role.DIRECTEUR
        assert Utilisateur.Role.DIRECTEUR < Utilisateur.Role.SCOLARITE
        assert Utilisateur.Role.SCOLARITE < Utilisateur.Role.ENSEIGNANT
        assert Utilisateur.Role.ENSEIGNANT < Utilisateur.Role.ETUDIANT
    
    def test_str_representation(self):
        """Test la représentation string de l'utilisateur."""
        user = UtilisateurFactory(first_name='Jean', last_name='Dupont')
        assert str(user) == 'Jean Dupont (ETU-2024-TEST-0001)'
    
    def test_get_full_name(self):
        """Test la méthode get_full_name."""
        user = UtilisateurFactory(first_name='Marie', last_name='Martin')
        assert user.get_full_name() == 'Marie Martin'
    
    def test_get_short_name(self):
        """Test la méthode get_short_name."""
        user = UtilisateurFactory(first_name='Pierre')
        assert user.get_short_name() == 'Pierre'


@pytest.mark.unit
@pytest.mark.django_db
class TestUtilisateurRoles:
    """Tests des différents rôles utilisateurs."""
    
    def test_role_dg(self):
        """Test la création d'un DG."""
        dg = DGFactory()
        assert dg.role == Utilisateur.Role.DG
        assert dg.matricule.startswith('DG-')
    
    def test_role_directeur(self):
        """Test la création d'un Directeur."""
        directeur = DirecteurFactory()
        assert directeur.role == Utilisateur.Role.DIRECTEUR
        assert directeur.matricule.startswith('DIR-')
    
    def test_role_scolarite(self):
        """Test la création d'un agent Scolarité."""
        scolarite = ScolariteFactory()
        assert scolarite.role == Utilisateur.Role.SCOLARITE
        assert scolarite.matricule.startswith('SCO-')
    
    def test_role_enseignant(self):
        """Test la création d'un Enseignant."""
        enseignant = EnseignantFactory()
        assert enseignant.role == Utilisateur.Role.ENSEIGNANT
        assert enseignant.matricule.startswith('ENS-')
    
    def test_role_etudiant(self):
        """Test la création d'un Étudiant."""
        etudiant = EtudiantFactory()
        assert etudiant.role == Utilisateur.Role.ETUDIANT
        assert etudiant.matricule.startswith('ETU-')
    
    def test_role_parent(self):
        """Test la création d'un Parent."""
        parent = ParentFactory()
        assert parent.role == Utilisateur.Role.PARENT
        assert parent.matricule.startswith('PAR-')


# =============================================================================
# TESTS D'INTÉGRATION - API AUTHENTIFICATION
# =============================================================================

@pytest.mark.integration
@pytest.mark.api
@pytest.mark.django_db
class TestAuthAPI:
    """Tests d'intégration des endpoints d'authentification."""
    
    def test_login_success(self, api_client, user_etudiant):
        """Test la connexion réussie."""
        url = reverse('token_obtain_pair')
        data = {
            'username': user_etudiant.username,
            'password': 'testpass123'
        }
        response = api_client.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_200_OK
        assert 'access' in response.data
        assert 'refresh' in response.data
        assert 'user' in response.data
        assert response.data['user']['username'] == user_etudiant.username
    
    def test_login_failure_wrong_password(self, api_client, user_etudiant):
        """Test l'échec de connexion avec mauvais mot de passe."""
        url = reverse('token_obtain_pair')
        data = {
            'username': user_etudiant.username,
            'password': 'wrongpassword'
        }
        response = api_client.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
    
    def test_token_refresh(self, api_client, user_etudiant):
        """Test le rafraîchissement du token."""
        from rest_framework_simplejwt.tokens import RefreshToken
        
        refresh = RefreshToken.for_user(user_etudiant)
        url = reverse('token_refresh')
        data = {'refresh': str(refresh)}
        
        response = api_client.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_200_OK
        assert 'access' in response.data
    
    def test_logout(self, api_client, user_etudiant):
        """Test la déconnexion (blacklist du token)."""
        from rest_framework_simplejwt.tokens import RefreshToken
        
        refresh = RefreshToken.for_user(user_etudiant)
        url = reverse('logout')
        data = {'refresh': str(refresh)}
        
        api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(refresh.access_token)}')
        response = api_client.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_205_RESET_CONTENT


@pytest.mark.integration
@pytest.mark.api
@pytest.mark.auth
@pytest.mark.django_db
class TestUserProfileAPI:
    """Tests d'intégration des endpoints de profil utilisateur."""
    
    def test_me_get_own_profile(self, client_etudiant, user_etudiant):
        """Test la récupération du profil connecté."""
        url = reverse('me')
        response = client_etudiant.get(url)
        
        assert response.status_code == status.HTTP_200_OK
        assert response.data['username'] == user_etudiant.username
        assert response.data['email'] == user_etudiant.email
        assert response.data['role'] == 'ETUDIANT'
    
    def test_me_update_profile(self, client_etudiant, user_etudiant):
        """Test la modification du profil connecté."""
        url = reverse('me')
        data = {
            'first_name': 'Nouveau',
            'last_name': 'Nom',
            'telephone': '0123456789'
        }
        response = client_etudiant.patch(url, data, format='json')
        
        assert response.status_code == status.HTTP_200_OK
        assert response.data['first_name'] == 'Nouveau'
        assert response.data['last_name'] == 'Nom'
        assert response.data['telephone'] == '0123456789'
    
    def test_check_auth_valid_token(self, client_etudiant):
        """Test la vérification d'un token valide."""
        url = reverse('check_auth')
        response = client_etudiant.get(url)
        
        assert response.status_code == status.HTTP_200_OK
        assert response.data['authenticated'] is True
    
    def test_check_auth_invalid_token(self, api_client):
        """Test la vérification avec un token invalide."""
        url = reverse('check_auth')
        api_client.credentials(HTTP_AUTHORIZATION='Bearer invalid_token')
        response = api_client.get(url)
        
        assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.integration
@pytest.mark.api
@pytest.mark.django_db
class TestUsersCRUDAPI:
    """Tests d'intégration du CRUD utilisateurs (réservé DG/Directeur)."""
    
    def test_list_users_as_dg(self, client_dg):
        """Test la liste des utilisateurs en tant que DG."""
        url = reverse('utilisateur-list')
        response = client_dg.get(url)
        
        assert response.status_code == status.HTTP_200_OK
        assert 'results' in response.data
    
    def test_list_users_as_etudiant_forbidden(self, client_etudiant):
        """Test que les étudiants ne peuvent pas lister les utilisateurs."""
        url = reverse('utilisateur-list')
        response = client_etudiant.get(url)
        
        assert response.status_code == status.HTTP_403_FORBIDDEN
    
    def test_create_user_as_dg(self, client_dg):
        """Test la création d'un utilisateur en tant que DG."""
        url = reverse('utilisateur-list')
        data = {
            'username': 'newuser',
            'email': 'newuser@test.com',
            'password': 'newpass123',
            'role': 'SCOLARITE',
            'matricule': 'SCO-2024-NEW-001',
            'first_name': 'Nouveau',
            'last_name': 'Utilisateur'
        }
        response = client_dg.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['username'] == 'newuser'
        assert response.data['role'] == 'SCOLARITE'
    
    def test_create_user_as_directeur(self, client_directeur):
        """Test la création d'un utilisateur en tant que Directeur."""
        url = reverse('utilisateur-list')
        data = {
            'username': 'newuser2',
            'email': 'newuser2@test.com',
            'password': 'newpass123',
            'role': 'ENSEIGNANT',
            'matricule': 'ENS-2024-NEW-002',
            'first_name': 'Nouveau',
            'last_name': 'Enseignant'
        }
        response = client_directeur.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED


@pytest.mark.integration
@pytest.mark.api
@pytest.mark.django_db
class TestEtudiantsAPI:
    """Tests d'intégration des endpoints étudiants."""
    
    def test_list_etudiants_as_scolarite(self, client_scolarite, user_etudiant):
        """Test la liste des étudiants en tant que Scolarité."""
        url = reverse('etudiant-profile-list')
        response = client_scolarite.get(url)
        
        assert response.status_code == status.HTTP_200_OK
    
    def test_search_etudiants(self, client_scolarite):
        """Test la recherche d'étudiants."""
        etudiant = EtudiantFactory(first_name='Jean', last_name='Dupont')
        
        url = reverse('etudiant-profile-search')
        response = client_scolarite.get(url, {'q': 'Jean'})
        
        assert response.status_code == status.HTTP_200_OK


@pytest.mark.integration
@pytest.mark.api
@pytest.mark.django_db
class TestEnseignantsAPI:
    """Tests d'intégration des endpoints enseignants."""
    
    def test_list_enseignants(self, client_directeur):
        """Test la liste des enseignants."""
        EnseignantFactory()
        EnseignantFactory()
        
        url = reverse('enseignant-profile-list')
        response = client_directeur.get(url)
        
        assert response.status_code == status.HTTP_200_OK
    
    def test_create_enseignant_as_directeur(self, client_directeur):
        """Test la création d'un enseignant."""
        url = reverse('enseignant-profile-list')
        data = {
            'username': 'nouveauprof',
            'email': 'prof@test.com',
            'password': 'pass123',
            'matricule': 'ENS-2024-NEW-001',
            'first_name': 'Nouveau',
            'last_name': 'Prof',
            'grade': 'Maître de Conférences',
            'specialite': 'Informatique'
        }
        response = client_directeur.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED


# =============================================================================
# TESTS DE PERMISSIONS
# =============================================================================

@pytest.mark.integration
@pytest.mark.django_db
class TestRolePermissions:
    """Tests des permissions basées sur les rôles."""
    
    def test_dg_can_access_all_users(self, client_dg):
        """Test que le DG peut accéder à tous les utilisateurs."""
        url = reverse('utilisateur-list')
        response = client_dg.get(url)
        assert response.status_code == status.HTTP_200_OK
    
    def test_directeur_can_access_users_in_scope(self, client_directeur):
        """Test que le Directeur peut accéder aux utilisateurs de son campus."""
        url = reverse('utilisateur-list')
        response = client_directeur.get(url)
        assert response.status_code == status.HTTP_200_OK
    
    def test_enseignant_cannot_create_user(self, client_enseignant):
        """Test que les enseignants ne peuvent pas créer d'utilisateurs."""
        url = reverse('utilisateur-list')
        data = {
            'username': 'hacker',
            'email': 'hacker@test.com',
            'password': 'hack123',
            'role': 'DG',
            'matricule': 'DG-2024-HACK'
        }
        response = client_enseignant.post(url, data, format='json')
        assert response.status_code == status.HTTP_403_FORBIDDEN
    
    def test_etudiant_can_only_access_own_data(self, client_etudiant, user_etudiant):
        """Test que les étudiants ne peuvent accéder qu'à leurs propres données."""
        autre_etudiant = EtudiantFactory()
        
        url = reverse('utilisateur-detail', kwargs={'pk': autre_etudiant.pk})
        response = client_etudiant.get(url)
        
        assert response.status_code == status.HTTP_403_FORBIDDEN
