"""
Tests Unitaires et d'Intégration - Module Core
Couverture: Campus, AnneeAcademique, Salle.
"""

import pytest
from django.urls import reverse
from rest_framework import status
from django.contrib.auth import get_user_model
from apps.users.factories import DGFactory, DirecteurFactory

Utilisateur = get_user_model()


# =============================================================================
# TESTS UNITAIRES - MODÈLES CORE
# =============================================================================

@pytest.mark.unit
@pytest.mark.django_db
class TestCampusModel:
    """Tests unitaires du modèle Campus."""
    
    def test_creation_campus(self):
        """Test la création d'un campus."""
        from .models import Campus
        campus = Campus.objects.create(
            nom='Campus Cocody',
            code='CC',
            ville='Abidjan',
            adresse='Rue du Campus'
        )
        
        assert campus.nom == 'Campus Cocody'
        assert campus.code == 'CC'
        assert str(campus) == 'Campus Cocody (CC)'
    
    def test_code_campus_unique(self):
        """Test que le code du campus doit être unique."""
        from .models import Campus
        Campus.objects.create(nom='Campus 1', code='UNIQUE')
        
        with pytest.raises(Exception):
            Campus.objects.create(nom='Campus 2', code='UNIQUE')


@pytest.mark.unit
@pytest.mark.django_db
class TestAnneeAcademiqueModel:
    """Tests unitaires du modèle AnneeAcademique."""
    
    def test_creation_annee_academique(self):
        """Test la création d'une année académique."""
        from .models import AnneeAcademique
        annee = AnneeAcademique.objects.create(
            libelle='2024-2025',
            date_debut='2024-09-01',
            date_fin='2025-06-30',
            est_active=True
        )
        
        assert annee.libelle == '2024-2025'
        assert annee.est_active is True
        assert str(annee) == '2024-2025'
    
    def test_annee_unique(self):
        """Test que le libellé de l'année doit être unique."""
        from .models import AnneeAcademique
        AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        
        with pytest.raises(Exception):
            AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-15', date_fin='2025-07-15')


@pytest.mark.unit
@pytest.mark.django_db
class TestSalleModel:
    """Tests unitaires du modèle Salle."""
    
    def test_creation_salle(self):
        """Test la création d'une salle."""
        from .models import Campus, Salle
        campus = Campus.objects.create(nom='Campus Test', code='CT')
        
        salle = Salle.objects.create(
            nom='Amphi A',
            code='AMPHI-A',
            campus=campus,
            type=Salle.Type.AMPHITHEATRE,
            capacite=200
        )
        
        assert salle.nom == 'Amphi A'
        assert salle.code == 'AMPHI-A'
        assert salle.type == Salle.Type.AMPHITHEATRE
        assert salle.capacite == 200
    
    def test_types_salle(self):
        """Test les différents types de salles."""
        from .models import Salle
        
        assert Salle.Type.AMPHITHEATRE == 'AMPHITHEATRE'
        assert Salle.Type.SALLE_TD == 'SALLE_TD'
        assert Salle.Type.LABO_INFORMATIQUE == 'LABO_INFORMATIQUE'
        assert Salle.Type.LABO_SCIENTIFIQUE == 'LABO_SCIENTIFIQUE'
        assert Salle.Type.SALLE_EXAMEN == 'SALLE_EXAMEN'


# =============================================================================
# TESTS D'INTÉGRATION - API CORE
# =============================================================================

@pytest.mark.integration
@pytest.mark.api
@pytest.mark.django_db
class TestCampusAPI:
    """Tests d'intégration des endpoints Campus (DG uniquement)."""
    
    def test_list_campus_as_dg(self, client_dg):
        """Test la liste des campus en tant que DG."""
        url = reverse('campus-list')
        response = client_dg.get(url)
        
        assert response.status_code == status.HTTP_200_OK
    
    def test_create_campus_as_dg(self, client_dg):
        """Test la création d'un campus en tant que DG."""
        url = reverse('campus-list')
        data = {
            'nom': 'Campus Bingerville',
            'code': 'CB',
            'ville': 'Bingerville',
            'adresse': 'Avenue de l\'Université'
        }
        response = client_dg.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['nom'] == 'Campus Bingerville'
        assert response.data['code'] == 'CB'
    
    def test_create_campus_as_directeur_forbidden(self, client_directeur):
        """Test que le Directeur ne peut pas créer de campus."""
        url = reverse('campus-list')
        data = {'nom': 'Campus Hacker', 'code': 'CH'}
        response = client_directeur.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_403_FORBIDDEN
    
    def test_update_campus_as_dg(self, client_dg):
        """Test la modification d'un campus."""
        from .models import Campus
        campus = Campus.objects.create(nom='Campus Test', code='CT', ville='Test')
        
        url = reverse('campus-detail', kwargs={'pk': campus.id})
        data = {
            'nom': 'Campus Modifié',
            'code': 'CT',
            'ville': 'Nouvelle Ville'
        }
        response = client_dg.patch(url, data, format='json')
        
        assert response.status_code == status.HTTP_200_OK
        assert response.data['nom'] == 'Campus Modifié'
        assert response.data['ville'] == 'Nouvelle Ville'


@pytest.mark.integration
@pytest.mark.api
@pytest.mark.django_db
class TestAnneeAcademiqueAPI:
    """Tests d'intégration des endpoints AnneeAcademique (DG uniquement)."""
    
    def test_list_annees_as_dg(self, client_dg):
        """Test la liste des années académiques."""
        url = reverse('annee-academique-list')
        response = client_dg.get(url)
        
        assert response.status_code == status.HTTP_200_OK
    
    def test_create_annee_as_dg(self, client_dg):
        """Test la création d'une année académique."""
        url = reverse('annee-academique-list')
        data = {
            'libelle': '2025-2026',
            'date_debut': '2025-09-01',
            'date_fin': '2026-06-30',
            'est_active': False
        }
        response = client_dg.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['libelle'] == '2025-2026'


@pytest.mark.integration
@pytest.mark.api
@pytest.mark.django_db
class TestSalleAPI:
    """Tests d'intégration des endpoints Salle."""
    
    def test_list_salles_as_dg(self, client_dg):
        """Test la liste des salles en tant que DG."""
        url = reverse('salle-list')
        response = client_dg.get(url)
        
        assert response.status_code == status.HTTP_200_OK
    
    def test_list_salles_as_directeur(self, client_directeur):
        """Test la liste des salles en tant que Directeur."""
        url = reverse('salle-list')
        response = client_directeur.get(url)
        
        assert response.status_code == status.HTTP_200_OK
    
    def test_create_salle_as_dg(self, client_dg):
        """Test la création d'une salle en tant que DG."""
        from .models import Campus
        campus = Campus.objects.create(nom='Campus Test', code='CT')
        
        url = reverse('salle-list')
        data = {
            'nom': 'Salle Informatique 1',
            'code': 'INFO-01',
            'campus': str(campus.id),
            'type': 'LABO_INFORMATIQUE',
            'capacite': 30
        }
        response = client_dg.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['nom'] == 'Salle Informatique 1'
        assert response.data['type'] == 'LABO_INFORMATIQUE'
    
    def test_create_salle_as_directeur(self, client_directeur):
        """Test que le Directeur peut aussi créer des salles."""
        from .models import Campus
        campus = Campus.objects.create(nom='Campus Test', code='CT')
        
        url = reverse('salle-list')
        data = {
            'nom': 'Amphi B',
            'code': 'AMPHI-B',
            'campus': str(campus.id),
            'type': 'AMPHITHEATRE',
            'capacite': 150
        }
        response = client_directeur.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED
