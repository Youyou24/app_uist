"""
Tests End-to-End - Workflows complets du Campus UIST
Scénarios métier critiques: inscription, saisie notes, génération bulletins.
"""

import pytest
from django.urls import reverse
from rest_framework import status
from decimal import Decimal

from apps.users.factories import (
    DGFactory, DirecteurFactory, ScolariteFactory, 
    EnseignantFactory, EtudiantFactory, ParentFactory
)
from apps.core.models import Campus, AnneeAcademique, Salle
from apps.academic.models import Filiere
from apps.maquettes.models import MaquetteInstitutionnelle, UE, ECUE, MaquetteCampus
from apps.credits.models import DossierAcademique, Inscription, FicheInscription
from apps.notes.models import Note
from apps.finance.models import FraisScolarite, DossierFinancier, Paiement
from apps.reporting.models import Bulletin


@pytest.mark.e2e
@pytest.mark.django_db
@pytest.mark.slow
class TestWorkflowInscriptionComplete:
    """
    Test E2E: Workflow complet d'inscription d'un nouvel étudiant.
    
    Scénario:
    1. DG crée une filière et une maquette
    2. DG crée une grille tarifaire
    3. Directeur adapte la maquette à son campus
    4. Scolarité inscrit un nouvel étudiant
    5. Scolarité crée le dossier financier
    6. Étudiant effectue un paiement
    """
    
    def test_workflow_inscription_complete(self, client_dg, client_directeur, client_scolarite, user_scolarite):
        """Test le workflow complet d'inscription."""
        
        # === ÉTAPE 1: Création de l'infrastructure (DG) ===
        
        # Créer un campus
        campus_data = {
            'nom': 'Campus Principal',
            'code': 'CP',
            'ville': 'Abidjan',
            'adresse': 'Boulevard de l\'Université'
        }
        response = client_dg.post(reverse('campus-list'), campus_data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        campus_id = response.data['id']
        
        # Créer une année académique
        annee_data = {
            'libelle': '2024-2025',
            'date_debut': '2024-09-01',
            'date_fin': '2025-06-30',
            'est_active': True
        }
        response = client_dg.post(reverse('annee-academique-list'), annee_data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        annee_id = response.data['id']
        
        # Créer une filière
        filiere_data = {
            'code': 'DAWM',
            'nom': 'Développement d\'Applications Web et Mobile',
            'grade': 'LICENCE',
            'objectifs': 'Former des développeurs full-stack',
            'debouches': 'Développeur web, mobile, DevOps'
        }
        response = client_dg.post(reverse('filiere-list'), filiere_data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        filiere_id = response.data['id']
        
        # === ÉTAPE 2: Création de la maquette institutionnelle (DG) ===
        
        maquette_data = {
            'code': 'DAWM-L1-2024',
            'nom': 'Maquette DAWM Licence 1 - 2024',
            'filiere': filiere_id,
            'niveau': 'L1',
            'version': 1,
            'annee_academique': annee_id
        }
        response = client_dg.post(reverse('maquette-institutionnelle-list'), maquette_data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        maquette_id = response.data['id']
        
        # Ajouter une UE
        ue_data = {
            'code': 'UE11',
            'intitule': 'Algorithmique et Programmation',
            'semestre': 1,
            'credits': 6,
            'coefficient': 2,
            'caractere': 'OBLIGATOIRE'
        }
        response = client_dg.post(
            reverse('ue-maquette-list', kwargs={'maquette_pk': maquette_id}),
            ue_data,
            format='json'
        )
        assert response.status_code == status.HTTP_201_CREATED
        ue_id = response.data['id']
        
        # Ajouter un ECUE
        ecue_data = {
            'code': 'ECUE111',
            'intitule': 'Introduction à la programmation Python',
            'credits': 3,
            'heures_cm': 20,
            'heures_td': 10,
            'heures_tp': 10
        }
        response = client_dg.post(
            reverse('ecue-maquette-list', kwargs={'maquette_pk': maquette_id, 'ue_pk': ue_id}),
            ecue_data,
            format='json'
        )
        assert response.status_code == status.HTTP_201_CREATED
        
        # Publier la maquette
        response = client_dg.post(
            reverse('maquette-institutionnelle-publier', kwargs={'pk': maquette_id}),
            {},
            format='json'
        )
        assert response.status_code == status.HTTP_200_OK
        
        # === ÉTAPE 3: Création de la grille tarifaire (DG) ===
        
        frais_data = {
            'campus': campus_id,
            'filiere': filiere_id,
            'annee_academique': annee_id,
            'niveau': 'L1',
            'montant_total': '500000.00',
            'montant_inscription': '50000.00',
            'nb_tranches': 2,
            'est_active': True
        }
        response = client_dg.post(reverse('frais-scolarite-list'), frais_data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        
        # === ÉTAPE 4: Adaptation de la maquette au campus (Directeur) ===
        
        # Créer une maquette campus
        maquette_campus_data = {
            'maquette_institutionnelle': maquette_id,
            'campus': campus_id,
            'annee_academique': annee_id
        }
        response = client_directeur.post(reverse('maquette-campus-list'), maquette_campus_data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        maquette_campus_id = response.data['id']
        
        # Activer la maquette campus
        response = client_directeur.post(
            reverse('maquette-campus-activer', kwargs={'pk': maquette_campus_id}),
            {},
            format='json'
        )
        assert response.status_code == status.HTTP_200_OK
        
        # === ÉTAPE 5: Inscription d'un nouvel étudiant (Scolarité) ===
        
        # Créer l'étudiant
        etudiant_data = {
            'username': 'nouveletudiant',
            'email': 'etudiant@test.com',
            'password': 'testpass123',
            'role': 'ETUDIANT',
            'matricule': 'ETU-2024-DAWM-0001',
            'first_name': 'Nouvel',
            'last_name': 'Étudiant',
            'telephone': '0123456789',
            'date_naissance': '2000-01-15',
            'lieu_naissance': 'Abidjan',
            'sexe': 'M'
        }
        response = client_scolarite.post(reverse('utilisateur-list'), etudiant_data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        etudiant_id = response.data['id']
        
        # Créer le dossier académique
        dossier_acad_data = {
            'etudiant': etudiant_id,
            'annee_academique': annee_id,
            'maquette_campus': maquette_campus_id,
            'statut': 'ACTIF'
        }
        response = client_scolarite.post(reverse('dossier-academique-list'), dossier_acad_data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        dossier_acad_id = response.data['id']
        
        # Créer le dossier financier
        dossier_fin_data = {
            'etudiant': etudiant_id,
            'annee_academique': annee_id,
            'montant_total': '500000.00',
            'montant_paye': '0.00',
            'statut': 'EN_ATTENTE'
        }
        response = client_scolarite.post(reverse('dossier-financier-list'), dossier_fin_data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        dossier_fin_id = response.data['id']
        
        # === ÉTAPE 6: Paiement de l'inscription (Scolarité) ===
        
        paiement_data = {
            'dossier_financier': dossier_fin_id,
            'montant': '50000.00',
            'mode_paiement': 'ESPECE',
            'motif': 'Frais d\'inscription'
        }
        response = client_scolarite.post(reverse('paiement-list'), paiement_data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        assert 'numero_recu' in response.data
        
        # Vérifier que le dossier financier est mis à jour
        response = client_scolarite.get(reverse('dossier-financier-detail', kwargs={'pk': dossier_fin_id}))
        assert response.status_code == status.HTTP_200_OK
        assert response.data['montant_paye'] == '50000.00'
        assert response.data['reste_a_payer'] == '450000.00'


@pytest.mark.e2e
@pytest.mark.django_db
@pytest.mark.slow
class TestWorkflowSaisieValidationNotes:
    """
    Test E2E: Workflow complet de saisie et validation des notes.
    
    Scénario:
    1. Enseignant saisit des notes
    2. Enseignant soumet les notes
    3. Directeur valide les notes
    4. Système publie les notes
    5. Étudiant consulte ses notes
    6. Génération du bulletin
    """
    
    def test_workflow_notes_complet(self, client_enseignant, client_directeur, client_scolarite, client_etudiant, user_enseignant, user_directeur):
        """Test le workflow complet de notes."""
        
        # === PRÉPARATION: Créer les données de base ===
        
        campus = Campus.objects.create(nom='Campus Test', code='CT')
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='DAWM', nom='DAWM', grade='LICENCE')
        
        etudiant = EtudiantFactory()
        
        maquette_inst = MaquetteInstitutionnelle.objects.create(
            code='DAWM-L1-2024', nom='Maquette DAWM L1', filiere=filiere, niveau='L1', version=1, annee_academique=annee
        )
        ue = UE.objects.create(code='UE11', intitule='Algorithmique', semestre=1, credits=6, coefficient=2, maquette=maquette_inst)
        ecue = ECUE.objects.create(
            code='ECUE111', intitule='Python', credits=3, heures_cm=20, heures_td=10, heures_tp=10, ue=ue,
            enseignant_responsable=user_enseignant
        )
        
        maquette_campus = MaquetteCampus.objects.create(
            maquette_institutionnelle=maquette_inst, campus=campus, annee_academique=annee, statut=MaquetteCampus.Statut.ACTIVE
        )
        
        dossier = DossierAcademique.objects.create(etudiant=etudiant, annee_academique=annee, maquette_campus=maquette_campus, statut='ACTIF')
        
        # === ÉTAPE 1: Saisie des notes (Enseignant) ===
        
        note_data = {
            'etudiant': str(etudiant.id),
            'ecue': str(ecue.id),
            'dossier_academique': str(dossier.id),
            'valeur': '16.50',
            'type_evaluation': 'DS1',
            'coefficient': '1.0'
        }
        response = client_enseignant.post(reverse('note-list'), note_data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        note_id = response.data['id']
        assert response.data['statut'] == 'BROUILLON'
        
        # === ÉTAPE 2: Soumission des notes (Enseignant) ===
        
        response = client_enseignant.post(reverse('note-soumettre-ecue'), {'ecue_id': str(ecue.id)}, format='json')
        assert response.status_code == status.HTTP_200_OK
        
        # Vérifier que la note est maintenant SOUMISE
        note = Note.objects.get(id=note_id)
        assert note.statut == Note.Statut.SOUMISE
        
        # === ÉTAPE 3: Validation des notes (Directeur) ===
        
        response = client_directeur.post(reverse('note-valider', kwargs={'pk': note_id}), {}, format='json')
        assert response.status_code == status.HTTP_200_OK
        
        note.refresh_from_db()
        assert note.statut == Note.Statut.VALIDEE
        assert note.validee_par == user_directeur
        
        # === ÉTAPE 4: Publication des notes (simulée) ===
        # Dans la vraie implémentation, cela se ferait automatiquement ou via un endpoint
        note.statut = Note.Statut.PUBLIEE
        note.save()
        
        # === ÉTAPE 5: Consultation par l'étudiant ===
        
        # Créer un client authentifié pour cet étudiant spécifique
        from rest_framework.test import APIClient
        from rest_framework_simplejwt.tokens import RefreshToken
        
        etudiant_client = APIClient()
        refresh = RefreshToken.for_user(etudiant)
        etudiant_client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(refresh.access_token)}')
        
        response = etudiant_client.get(reverse('note-list'))
        assert response.status_code == status.HTTP_200_OK
        
        # === ÉTAPE 6: Génération du bulletin (Scolarité) ===
        
        bulletin_data = {
            'dossier_academique': str(dossier.id),
            'semestre': 1,
            'annee_academique': annee_id
        }
        response = client_scolarite.post(reverse('bulletin-list'), bulletin_data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        bulletin_id = response.data['id']
        
        # Publier le bulletin
        response = client_scolarite.post(reverse('bulletin-publier', kwargs={'pk': bulletin_id}), {}, format='json')
        assert response.status_code == status.HTTP_200_OK


@pytest.mark.e2e
@pytest.mark.django_db
@pytest.mark.slow
class TestWorkflowParental:
    """
    Test E2E: Workflow de suivi parental.
    
    Scénario:
    1. Parent est créé et lié à un étudiant
    2. Parent consulte les notes de son enfant
    3. Parent consulte le bulletin de son enfant
    4. Parent consulte les finances de son enfant
    """
    
    def test_workflow_parental(self, client_scolarite, client_parent, user_parent):
        """Test le workflow parental complet."""
        
        # === PRÉPARATION ===
        
        etudiant = EtudiantFactory()
        
        # Créer le lien parent-étudiant
        lien_data = {
            'parent': str(user_parent.id),
            'etudiant': str(etudiant.id),
            'type_relation': 'PERE',
            'est_actif': True
        }
        response = client_scolarite.post(reverse('lien-parent-list'), lien_data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        
        # === TEST: Consultation par le parent ===
        
        # Le parent devrait pouvoir consulter les notes de son enfant
        # Le parent devrait pouvoir consulter les bulletins de son enfant
        # Le parent devrait pouvoir consulter les finances de son enfant
        
        # Ces endpoints sont à implémenter/tester selon la logique métier
        pass
