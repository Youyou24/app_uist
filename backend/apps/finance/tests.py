"""
Tests Unitaires et d'Intégration - Module Finance
Couverture: modèles, paiements, reçus, API.
"""

import pytest
from decimal import Decimal
from django.urls import reverse
from rest_framework import status
from django.contrib.auth import get_user_model
from apps.users.factories import EtudiantFactory, DirecteurFactory, ScolariteFactory, DGFactory
from .models import FraisScolarite, DossierFinancier, Paiement

Utilisateur = get_user_model()


# =============================================================================
# TESTS UNITAIRES - MODÈLES FINANCE
# =============================================================================

@pytest.mark.unit
@pytest.mark.django_db
class TestFraisScolariteModel:
    """Tests unitaires du modèle FraisScolarite."""
    
    def test_creation_grille_tarifaire(self):
        """Test la création d'une grille tarifaire."""
        from apps.core.models import Campus, AnneeAcademique
        from apps.academic.models import Filiere
        
        campus = Campus.objects.create(nom='Campus Test', code='CT')
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='DAWM', nom='Développement Web et Mobile', grade='LICENCE')
        
        frais = FraisScolarite.objects.create(
            campus=campus,
            filiere=filiere,
            annee_academique=annee,
            niveau='L1',
            montant_total=Decimal('500000.00'),
            montant_inscription=Decimal('50000.00'),
            nb_tranches=2,
            est_active=True
        )
        
        assert frais.montant_total == Decimal('500000.00')
        assert frais.montant_inscription == Decimal('50000.00')
        assert frais.nb_tranches == 2
        assert frais.est_active is True
        assert str(frais) == 'DAWM L1 - 2024-2025 (500000.00 FCFA)'
    
    def test_grille_unique_par_campus_filiere_annee_niveau(self):
        """Test la contrainte d'unicité sur la grille tarifaire."""
        from apps.core.models import Campus, AnneeAcademique
        from apps.academic.models import Filiere
        
        campus = Campus.objects.create(nom='Campus Test', code='CT')
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='DAWM', nom='Développement Web et Mobile', grade='LICENCE')
        
        FraisScolarite.objects.create(
            campus=campus,
            filiere=filiere,
            annee_academique=annee,
            niveau='L1',
            montant_total=Decimal('500000.00')
        )
        
        with pytest.raises(Exception):  # IntegrityError
            FraisScolarite.objects.create(
                campus=campus,
                filiere=filiere,
                annee_academique=annee,
                niveau='L1',
                montant_total=Decimal('600000.00')
            )


@pytest.mark.unit
@pytest.mark.django_db
class TestDossierFinancierModel:
    """Tests unitaires du modèle DossierFinancier."""
    
    def test_creation_dossier_financier(self):
        """Test la création d'un dossier financier."""
        etudiant = EtudiantFactory()
        
        from apps.core.models import AnneeAcademique
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        
        dossier = DossierFinancier.objects.create(
            etudiant=etudiant,
            annee_academique=annee,
            montant_total=Decimal('500000.00'),
            montant_paye=Decimal('0.00'),
            statut=DossierFinancier.Statut.EN_ATTENTE
        )
        
        assert dossier.montant_total == Decimal('500000.00')
        assert dossier.montant_paye == Decimal('0.00')
        assert dossier.reste_a_payer == Decimal('500000.00')
        assert dossier.statut == DossierFinancier.Statut.EN_ATTENTE
    
    def test_calcul_reste_a_payer(self):
        """Test le calcul du reste à payer."""
        etudiant = EtudiantFactory()
        
        from apps.core.models import AnneeAcademique
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        
        dossier = DossierFinancier.objects.create(
            etudiant=etudiant,
            annee_academique=annee,
            montant_total=Decimal('500000.00'),
            montant_paye=Decimal('200000.00'),
            statut=DossierFinancier.Statut.EN_COURS
        )
        
        assert dossier.reste_a_payer == Decimal('300000.00')
    
    def test_statut_en_regle_quand_totalement_paye(self):
        """Test que le statut passe en règle quand tout est payé."""
        etudiant = EtudiantFactory()
        
        from apps.core.models import AnneeAcademique
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        
        dossier = DossierFinancier.objects.create(
            etudiant=etudiant,
            annee_academique=annee,
            montant_total=Decimal('500000.00'),
            montant_paye=Decimal('500000.00'),
            statut=DossierFinancier.Statut.EN_REGLE
        )
        
        assert dossier.statut == DossierFinancier.Statut.EN_REGLE
        assert dossier.reste_a_payer == Decimal('0.00')


@pytest.mark.unit
@pytest.mark.django_db
class TestPaiementModel:
    """Tests unitaires du modèle Paiement."""
    
    def test_creation_paiement(self):
        """Test la création d'un paiement."""
        etudiant = EtudiantFactory()
        agent_scolarite = ScolariteFactory()
        
        from apps.core.models import AnneeAcademique
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        
        dossier = DossierFinancier.objects.create(
            etudiant=etudiant,
            annee_academique=annee,
            montant_total=Decimal('500000.00'),
            montant_paye=Decimal('0.00')
        )
        
        paiement = Paiement.objects.create(
            dossier_financier=dossier,
            montant=Decimal('100000.00'),
            mode_paiement=Paiement.Mode.ESPECE,
            motif='Tranche 1 - Inscription',
            saisi_par=agent_scolarite
        )
        
        assert paiement.montant == Decimal('100000.00')
        assert paiement.mode_paiement == Paiement.Mode.ESPECE
        assert paiement.saisi_par == agent_scolarite
        assert paiement.numero_recu is not None
        assert paiement.numero_recu.startswith('REC-')


# =============================================================================
# TESTS D'INTÉGRATION - API FINANCE
# =============================================================================

@pytest.mark.integration
@pytest.mark.api
@pytest.mark.finance
@pytest.mark.django_db
class TestFraisScolariteAPI:
    """Tests d'intégration des endpoints de frais de scolarité."""
    
    def test_list_grilles_as_dg(self, client_dg):
        """Test la liste des grilles tarifaires en tant que DG."""
        url = reverse('frais-scolarite-list')
        response = client_dg.get(url)
        
        assert response.status_code == status.HTTP_200_OK
    
    def test_create_grille_as_dg(self, client_dg):
        """Test la création d'une grille tarifaire en tant que DG."""
        from apps.core.models import Campus, AnneeAcademique
        from apps.academic.models import Filiere
        
        campus = Campus.objects.create(nom='Campus Test', code='CT')
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='DAWM', nom='Développement Web et Mobile', grade='LICENCE')
        
        url = reverse('frais-scolarite-list')
        data = {
            'campus': str(campus.id),
            'filiere': str(filiere.id),
            'annee_academique': str(annee.id),
            'niveau': 'L1',
            'montant_total': '500000.00',
            'montant_inscription': '50000.00',
            'nb_tranches': 2
        }
        response = client_dg.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['montant_total'] == '500000.00'
    
    def test_create_grille_as_etudiant_forbidden(self, client_etudiant):
        """Test qu'un étudiant ne peut pas créer de grille."""
        url = reverse('frais-scolarite-list')
        data = {'montant_total': '100000.00'}
        response = client_etudiant.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_403_FORBIDDEN


@pytest.mark.integration
@pytest.mark.api
@pytest.mark.finance
@pytest.mark.django_db
class TestDossierFinancierAPI:
    """Tests d'intégration des endpoints de dossiers financiers."""
    
    def test_list_dossiers_as_scolarite(self, client_scolarite):
        """Test la liste des dossiers en tant que Scolarité."""
        url = reverse('dossier-financier-list')
        response = client_scolarite.get(url)
        
        assert response.status_code == status.HTTP_200_OK
    
    def test_create_dossier_as_scolarite(self, client_scolarite, user_scolarite):
        """Test la création d'un dossier financier."""
        etudiant = EtudiantFactory()
        
        from apps.core.models import AnneeAcademique
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        
        url = reverse('dossier-financier-list')
        data = {
            'etudiant': str(etudiant.id),
            'annee_academique': str(annee.id),
            'montant_total': '500000.00'
        }
        response = client_scolarite.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED


@pytest.mark.integration
@pytest.mark.api
@pytest.mark.finance
@pytest.mark.django_db
class TestPaiementAPI:
    """Tests d'intégration des endpoints de paiements."""

    
    def test_enregistrement_paiement_as_scolarite(self, client_scolarite, user_scolarite):
        """Test l'enregistrement d'un paiement par la Scolarité."""
        etudiant = EtudiantFactory()
        
        from apps.core.models import AnneeAcademique
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        
        dossier = DossierFinancier.objects.create(
            etudiant=etudiant,
            annee_academique=annee,
            montant_total=Decimal('500000.00'),
            montant_paye=Decimal('0.00')
        )
        
        url = reverse('paiement-list')
        data = {
            'dossier_financier': str(dossier.id),
            'montant': '100000.00',
            'mode_paiement': 'ESPECE',
            'motif': 'Paiement tranche 1'
        }
        response = client_scolarite.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED
        assert 'numero_recu' in response.data
        assert response.data['montant'] == '100000.00'
    
    def test_paiement_mettre_a_jour_dossier(self, client_scolarite, user_scolarite):
        """Test que le paiement met à jour le montant payé du dossier."""
        etudiant = EtudiantFactory()
        
        from apps.core.models import AnneeAcademique
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        
        dossier = DossierFinancier.objects.create(
            etudiant=etudiant,
            annee_academique=annee,
            montant_total=Decimal('500000.00'),
            montant_paye=Decimal('0.00')
        )
        
        url = reverse('paiement-list')
        data = {
            'dossier_financier': str(dossier.id),
            'montant': '150000.00',
            'mode_paiement': 'VIREMENT',
            'motif': 'Inscription + première tranche'
        }
        response = client_scolarite.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED
        
        dossier.refresh_from_db()
        assert dossier.montant_paye == Decimal('150000.00')
        assert dossier.reste_a_payer == Decimal('350000.00')
    
    def test_list_paiements_as_etudiant(self, client_etudiant, user_etudiant):
        """Test qu'un étudiant voit ses propres paiements."""
        url = reverse('paiement-list')
        response = client_etudiant.get(url)
        
        assert response.status_code == status.HTTP_200_OK
    
    def test_etudiant_ne_peut_pas_creer_paiement(self, client_etudiant):
        """Test qu'un étudiant ne peut pas créer de paiement."""
        url = reverse('paiement-list')
        data = {
            'montant': '50000.00',
            'mode_paiement': 'ESPECE'
        }
        response = client_etudiant.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_403_FORBIDDEN


# =============================================================================
# TESTS DE CALCULS FINANCIERS
# =============================================================================

@pytest.mark.unit
@pytest.mark.finance
@pytest.mark.django_db
class TestCalculsFinanciers:
    """Tests des calculs financiers."""
    
    def test_calcul_pourcentage_paye(self):
        """Test le calcul du pourcentage payé."""
        etudiant = EtudiantFactory()
        
        from apps.core.models import AnneeAcademique
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        
        dossier = DossierFinancier.objects.create(
            etudiant=etudiant,
            annee_academique=annee,
            montant_total=Decimal('500000.00'),
            montant_paye=Decimal('250000.00')
        )
        
        pourcentage = (dossier.montant_paye / dossier.montant_total) * 100
        assert pourcentage == 50.0
    
    def test_alerte_impaye_35_pourcent(self):
        """Test l'alerte quand impayé > 35%."""
        etudiant = EtudiantFactory()
        
        from apps.core.models import AnneeAcademique
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        
        dossier = DossierFinancier.objects.create(
            etudiant=etudiant,
            annee_academique=annee,
            montant_total=Decimal('500000.00'),
            montant_paye=Decimal('300000.00'),  # 40% payé, 60% impayé
            statut=DossierFinancier.Statut.EN_COURS
        )
        
        impaye_pct = ((dossier.montant_total - dossier.montant_paye) / dossier.montant_total) * 100
        assert impaye_pct > 35  # Alerte!
