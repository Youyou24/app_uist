"""
Tests Unitaires et d'Intégration - Module Maquettes
Couverture: maquettes institutionnelles, UE, ECUE, maquettes campus.
"""

import pytest
from django.urls import reverse
from rest_framework import status
from django.contrib.auth import get_user_model
from apps.users.factories import DGFactory, DirecteurFactory, EnseignantFactory

Utilisateur = get_user_model()


# =============================================================================
# TESTS UNITAIRES - MODÈLES MAQUETTES
# =============================================================================

@pytest.mark.unit
@pytest.mark.django_db
class TestMaquetteInstitutionnelleModel:
    """Tests unitaires des maquettes institutionnelles."""
    
    def test_creation_maquette(self):
        """Test la création d'une maquette institutionnelle."""
        from apps.academic.models import Filiere
        from apps.core.models import AnneeAcademique
        
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='DAWM', nom='Développement Web Mobile', grade='LICENCE')
        
        from .models import MaquetteInstitutionnelle
        maquette = MaquetteInstitutionnelle.objects.create(
            code='DAWM-L1-2024',
            nom='Maquette DAWM L1 2024',
            filiere=filiere,
            niveau='L1',
            version=1,
            annee_academique=annee,
            statut=MaquetteInstitutionnelle.Statut.BROUILLON
        )
        
        assert maquette.code == 'DAWM-L1-2024'
        assert maquette.filiere == filiere
        assert maquette.statut == MaquetteInstitutionnelle.Statut.BROUILLON
        assert maquette.version == 1
    
    def test_statut_maquette_workflow(self):
        """Test le workflow de statut d'une maquette."""
        from .models import MaquetteInstitutionnelle
        
        # Vérifier les choix de statut
        assert MaquetteInstitutionnelle.Statut.BROUILLON == 'BROUILLON'
        assert MaquetteInstitutionnelle.Statut.PUBLIEE == 'PUBLIEE'
        assert MaquetteInstitutionnelle.Statut.ARCHIVEE == 'ARCHIVEE'


@pytest.mark.unit
@pytest.mark.django_db
class TestUEModel:
    """Tests unitaires des Unités d'Enseignement (UE)."""
    
    def test_creation_ue(self):
        """Test la création d'une UE."""
        from apps.academic.models import Filiere
        from apps.core.models import AnneeAcademique
        from .models import MaquetteInstitutionnelle, UE
        
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='DAWM', nom='Développement Web Mobile', grade='LICENCE')
        maquette = MaquetteInstitutionnelle.objects.create(
            code='DAWM-L1-2024', nom='Maquette DAWM L1', filiere=filiere, niveau='L1', version=1, annee_academique=annee
        )
        
        ue = UE.objects.create(
            code='UE11',
            intitule='Algorithmique et Programmation',
            semestre=1,
            credits=6,
            coefficient=2,
            caractere='OBLIGATOIRE',
            maquette=maquette
        )
        
        assert ue.code == 'UE11'
        assert ue.credits == 6
        assert ue.coefficient == 2
        assert ue.semestre == 1


@pytest.mark.unit
@pytest.mark.django_db
class TestECUEModel:
    """Tests unitaires des Éléments Constitutifs d'UE (ECUE)."""
    
    def test_creation_ecue(self):
        """Test la création d'un ECUE."""
        from apps.academic.models import Filiere
        from apps.core.models import AnneeAcademique
        from .models import MaquetteInstitutionnelle, UE, ECUE
        
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='DAWM', nom='Développement Web Mobile', grade='LICENCE')
        maquette = MaquetteInstitutionnelle.objects.create(
            code='DAWM-L1-2024', nom='Maquette DAWM L1', filiere=filiere, niveau='L1', version=1, annee_academique=annee
        )
        ue = UE.objects.create(code='UE11', intitule='Algorithmique', semestre=1, credits=6, coefficient=2, maquette=maquette)
        
        ecue = ECUE.objects.create(
            code='ECUE111',
            intitule='Introduction à la programmation',
            credits=3,
            heures_cm=20,
            heures_td=10,
            heures_tp=10,
            ue=ue
        )
        
        assert ecue.code == 'ECUE111'
        assert ecue.credits == 3
        assert ecue.heures_cm == 20
        assert ecue.heures_td == 10
        assert ecue.heures_tp == 10


# =============================================================================
# TESTS D'INTÉGRATION - API MAQUETTES
# =============================================================================

@pytest.mark.integration
@pytest.mark.api
@pytest.mark.django_db
class TestMaquettesInstitutionnellesAPI:
    """Tests d'intégration des maquettes institutionnelles (DG uniquement)."""
    
    def test_list_maquettes_as_dg(self, client_dg):
        """Test la liste des maquettes en tant que DG."""
        url = reverse('maquette-institutionnelle-list')
        response = client_dg.get(url)
        
        assert response.status_code == status.HTTP_200_OK
    
    def test_create_maquette_as_dg(self, client_dg):
        """Test la création d'une maquette en tant que DG."""
        from apps.academic.models import Filiere
        from apps.core.models import AnneeAcademique
        
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='DAWM', nom='Développement Web Mobile', grade='LICENCE')
        
        url = reverse('maquette-institutionnelle-list')
        data = {
            'code': 'DAWM-L1-2024',
            'nom': 'Maquette DAWM L1 2024',
            'filiere': str(filiere.id),
            'niveau': 'L1',
            'version': 1,
            'annee_academique': str(annee.id)
        }
        response = client_dg.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['code'] == 'DAWM-L1-2024'
        assert response.data['statut'] == 'BROUILLON'
    
    def test_create_maquette_as_directeur_forbidden(self, client_directeur):
        """Test que le Directeur ne peut pas créer de maquette institutionnelle."""
        url = reverse('maquette-institutionnelle-list')
        data = {'code': 'TEST', 'nom': 'Test'}
        response = client_directeur.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_403_FORBIDDEN
    
    def test_publier_maquette(self, client_dg):
        """Test la publication d'une maquette."""
        from apps.academic.models import Filiere
        from apps.core.models import AnneeAcademique
        from .models import MaquetteInstitutionnelle
        
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='DAWM', nom='Développement Web Mobile', grade='LICENCE')
        maquette = MaquetteInstitutionnelle.objects.create(
            code='DAWM-L1-2024', nom='Maquette DAWM L1', filiere=filiere, niveau='L1', version=1, annee_academique=annee
        )
        
        url = reverse('maquette-institutionnelle-publier', kwargs={'pk': maquette.id})
        response = client_dg.post(url, {}, format='json')
        
        assert response.status_code == status.HTTP_200_OK
        
        maquette.refresh_from_db()
        assert maquette.statut == MaquetteInstitutionnelle.Statut.PUBLIEE


@pytest.mark.integration
@pytest.mark.api
@pytest.mark.django_db
class TestMaquettesCampusAPI:
    """Tests d'intégration des maquettes campus (Directeur)."""
    
    def test_list_maquettes_campus_as_directeur(self, client_directeur):
        """Test la liste des maquettes campus."""
        url = reverse('maquette-campus-list')
        response = client_directeur.get(url)
        
        assert response.status_code == status.HTTP_200_OK
    
    def test_activer_maquette_campus(self, client_directeur):
        """Test l'activation d'une maquette campus."""
        from apps.academic.models import Filiere
        from apps.core.models import Campus, AnneeAcademique
        from .models import MaquetteInstitutionnelle, MaquetteCampus
        
        campus = Campus.objects.create(nom='Campus Cocody', code='CC')
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='DAWM', nom='Développement Web Mobile', grade='LICENCE')
        maquette_inst = MaquetteInstitutionnelle.objects.create(
            code='DAWM-L1-2024', nom='Maquette DAWM L1', filiere=filiere, niveau='L1', version=1, annee_academique=annee
        )
        
        maquette_campus = MaquetteCampus.objects.create(
            maquette_institutionnelle=maquette_inst,
            campus=campus,
            annee_academique=annee,
            statut=MaquetteCampus.Statut.INACTIVE
        )
        
        url = reverse('maquette-campus-activer', kwargs={'pk': maquette_campus.id})
        response = client_directeur.post(url, {}, format='json')
        
        assert response.status_code == status.HTTP_200_OK
        
        maquette_campus.refresh_from_db()
        assert maquette_campus.statut == MaquetteCampus.Statut.ACTIVE


@pytest.mark.integration
@pytest.mark.api
@pytest.mark.django_db
class TestUEECUEAPI:
    """Tests d'intégration des UE et ECUE."""
    
    def test_ajout_ue_a_maquette(self, client_dg):
        """Test l'ajout d'une UE à une maquette."""
        from apps.academic.models import Filiere
        from apps.core.models import AnneeAcademique
        from .models import MaquetteInstitutionnelle
        
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='DAWM', nom='Développement Web Mobile', grade='LICENCE')
        maquette = MaquetteInstitutionnelle.objects.create(
            code='DAWM-L1-2024', nom='Maquette DAWM L1', filiere=filiere, niveau='L1', version=1, annee_academique=annee
        )
        
        url = reverse('ue-maquette-list', kwargs={'maquette_pk': maquette.id})
        data = {
            'code': 'UE11',
            'intitule': 'Algorithmique',
            'semestre': 1,
            'credits': 6,
            'coefficient': 2,
            'caractere': 'OBLIGATOIRE'
        }
        response = client_dg.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['code'] == 'UE11'
    
    def test_ajout_ecue_a_ue(self, client_dg):
        """Test l'ajout d'un ECUE à une UE."""
        from apps.academic.models import Filiere
        from apps.core.models import AnneeAcademique
        from .models import MaquetteInstitutionnelle, UE
        
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='DAWM', nom='Développement Web Mobile', grade='LICENCE')
        maquette = MaquetteInstitutionnelle.objects.create(
            code='DAWM-L1-2024', nom='Maquette DAWM L1', filiere=filiere, niveau='L1', version=1, annee_academique=annee
        )
        ue = UE.objects.create(code='UE11', intitule='Algorithmique', semestre=1, credits=6, coefficient=2, maquette=maquette)
        
        url = reverse('ecue-maquette-list', kwargs={'maquette_pk': maquette.id, 'ue_pk': ue.id})
        data = {
            'code': 'ECUE111',
            'intitule': 'Introduction à la programmation',
            'credits': 3,
            'heures_cm': 20,
            'heures_td': 10,
            'heures_tp': 10
        }
        response = client_dg.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED


@pytest.mark.integration
@pytest.mark.api
@pytest.mark.django_db
class TestAssignationEnseignantsAPI:
    """Tests de l'assignation des enseignants aux ECUE."""
    
    def test_assigner_enseignant_a_ecue(self, client_directeur, user_directeur):
        """Test l'assignation d'un enseignant à un ECUE."""
        from apps.academic.models import Filiere
        from apps.core.models import Campus, AnneeAcademique
        from .models import MaquetteInstitutionnelle, UE, ECUE, MaquetteCampus
        
        enseignant = EnseignantFactory()
        campus = Campus.objects.create(nom='Campus Cocody', code='CC')
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='DAWM', nom='Développement Web Mobile', grade='LICENCE')
        maquette_inst = MaquetteInstitutionnelle.objects.create(
            code='DAWM-L1-2024', nom='Maquette DAWM L1', filiere=filiere, niveau='L1', version=1, annee_academique=annee
        )
        ue = UE.objects.create(code='UE11', intitule='Algorithmique', semestre=1, credits=6, coefficient=2, maquette=maquette_inst)
        ecue = ECUE.objects.create(code='ECUE111', intitule='Intro Prog', credits=3, heures_cm=20, heures_td=10, heures_tp=10, ue=ue)
        
        maquette_campus = MaquetteCampus.objects.create(
            maquette_institutionnelle=maquette_inst,
            campus=campus,
            annee_academique=annee,
            statut=MaquetteCampus.Statut.ACTIVE
        )
        
        url = reverse('maquette-campus-assigner-enseignant', kwargs={'pk': maquette_campus.id})
        data = {
            'ecue_id': str(ecue.id),
            'enseignant_id': str(enseignant.id)
        }
        response = client_directeur.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_200_OK
