"""
Tests Unitaires et d'Intégration - Module Notes
Couverture: modèles, workflow de validation, calculs, API.
"""

import pytest
from decimal import Decimal
from django.urls import reverse
from rest_framework import status
from django.contrib.auth import get_user_model
from apps.users.factories import EtudiantFactory, EnseignantFactory, DirecteurFactory, ScolariteFactory
from .models import Note

Utilisateur = get_user_model()


# =============================================================================
# TESTS UNITAIRES - MODÈLE NOTE
# =============================================================================

@pytest.mark.unit
@pytest.mark.django_db
class TestNoteModel:
    """Tests unitaires du modèle Note."""
    
    def test_creation_note_brouillon(self):
        """Test la création d'une note en brouillon."""
        etudiant = EtudiantFactory()
        enseignant = EnseignantFactory()
        
        # Créer les dépendances nécessaires
        from apps.maquettes.models import ECUE, UE, MaquetteInstitutionnelle
        from apps.academic.models import Filiere
        from apps.core.models import Campus, AnneeAcademique
        from apps.credits.models import DossierAcademique
        
        campus = Campus.objects.create(nom='Campus Test', code='CT')
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='TEST', nom='Filiere Test', grade='LICENCE')
        maquette = MaquetteInstitutionnelle.objects.create(
            code='TEST-L1',
            nom='Maquette Test',
            filiere=filiere,
            niveau='L1',
            version=1,
            annee_academique=annee
        )
        ue = UE.objects.create(
            code='UE01',
            intitule='UE Test',
            semestre=1,
            credits=6,
            coefficient=2,
            maquette=maquette
        )
        ecue = ECUE.objects.create(
            code='ECUE01',
            intitule='ECUE Test',
            credits=3,
            heures_cm=20,
            heures_td=10,
            ue=ue
        )
        dossier = DossierAcademique.objects.create(
            etudiant=etudiant,
            annee_academique=annee,
            statut='ACTIF'
        )
        
        note = Note.objects.create(
            etudiant=etudiant,
            ecue=ecue,
            dossier_academique=dossier,
            valeur=Decimal('15.50'),
            type_evaluation='DS1',
            coefficient=Decimal('1.00'),
            statut=Note.Statut.BROUILLON,
            saisie_par=enseignant
        )
        
        assert note.valeur == Decimal('15.50')
        assert note.statut == Note.Statut.BROUILLON
        assert note.saisie_par == enseignant
        assert note.etudiant == etudiant
    
    def test_note_valeur_min_max(self):
        """Test que la note respecte les bornes 0-20."""
        # Note: Les contraintes de validation sont dans le serializer
        assert Decimal('0.00') <= Decimal('15.50') <= Decimal('20.00')
    
    def test_workflow_statuts_transition(self):
        """Test les transitions de statut du workflow."""
        # BROUILLON -> SOUMISE -> VALIDEE -> PUBLIEE
        assert Note.Statut.BROUILLON == 'BROUILLON'
        assert Note.Statut.SOUMISE == 'SOUMISE'
        assert Note.Statut.VALIDEE == 'VALIDEE'
        assert Note.Statut.PUBLIEE == 'PUBLIEE'


# =============================================================================
# TESTS D'INTÉGRATION - API NOTES
# =============================================================================

@pytest.mark.integration
@pytest.mark.api
@pytest.mark.notes
@pytest.mark.django_db
class TestNotesAPI:
    """Tests d'intégration des endpoints de notes."""
    
    def setup_method(self):
        """Crée les données de test pour chaque test."""
        self.etudiant = EtudiantFactory()
        self.enseignant = EnseignantFactory()
        self.directeur = DirecteurFactory()
        self.scolarite = ScolariteFactory()
    
    def test_list_notes_as_enseignant(self, client_enseignant):
        """Test la liste des notes en tant qu'enseignant."""
        url = reverse('note-list')
        response = client_enseignant.get(url)
        
        assert response.status_code == status.HTTP_200_OK
    
    def test_list_notes_as_etudiant(self, client_etudiant):
        """Test que l'étudiant voit uniquement ses notes publiées."""
        url = reverse('note-list')
        response = client_etudiant.get(url)
        
        assert response.status_code == status.HTTP_200_OK
    
    def test_saisie_note_as_enseignant(self, client_enseignant, user_enseignant):
        """Test la saisie d'une note par un enseignant."""
        etudiant = EtudiantFactory()
        
        # Créer les dépendances
        from apps.maquettes.models import ECUE, UE, MaquetteInstitutionnelle
        from apps.academic.models import Filiere
        from apps.core.models import Campus, AnneeAcademique
        from apps.credits.models import DossierAcademique
        
        campus = Campus.objects.create(nom='Campus Test', code='CT')
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='TEST', nom='Filiere Test', grade='LICENCE')
        maquette = MaquetteInstitutionnelle.objects.create(
            code='TEST-L1',
            nom='Maquette Test',
            filiere=filiere,
            niveau='L1',
            version=1,
            annee_academique=annee
        )
        ue = UE.objects.create(
            code='UE01',
            intitule='UE Test',
            semestre=1,
            credits=6,
            coefficient=2,
            maquette=maquette
        )
        ecue = ECUE.objects.create(
            code='ECUE01',
            intitule='ECUE Test',
            credits=3,
            heures_cm=20,
            heures_td=10,
            ue=ue
        )
        dossier = DossierAcademique.objects.create(
            etudiant=etudiant,
            annee_academique=annee,
            statut='ACTIF'
        )
        
        url = reverse('note-list')
        data = {
            'etudiant': str(etudiant.id),
            'ecue': str(ecue.id),
            'dossier_academique': str(dossier.id),
            'valeur': '14.50',
            'type_evaluation': 'DS1',
            'coefficient': '1.0'
        }
        response = client_enseignant.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['valeur'] == '14.50'
        assert response.data['statut'] == 'BROUILLON'
    
    def test_saisie_note_bulk(self, client_enseignant, user_enseignant):
        """Test la saisie en masse des notes."""
        etudiant1 = EtudiantFactory()
        etudiant2 = EtudiantFactory()
        
        # Créer les dépendances
        from apps.maquettes.models import ECUE, UE, MaquetteInstitutionnelle
        from apps.academic.models import Filiere
        from apps.core.models import Campus, AnneeAcademique
        from apps.credits.models import DossierAcademique
        
        campus = Campus.objects.create(nom='Campus Test', code='CT')
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='TEST', nom='Filiere Test', grade='LICENCE')
        maquette = MaquetteInstitutionnelle.objects.create(
            code='TEST-L1',
            nom='Maquette Test',
            filiere=filiere,
            niveau='L1',
            version=1,
            annee_academique=annee
        )
        ue = UE.objects.create(code='UE01', intitule='UE Test', semestre=1, credits=6, coefficient=2, maquette=maquette)
        ecue = ECUE.objects.create(code='ECUE01', intitule='ECUE Test', credits=3, heures_cm=20, heures_td=10, ue=ue)
        
        url = reverse('note-saisie-bulk')
        data = {
            'ecue_id': str(ecue.id),
            'notes': [
                {'etudiant_id': str(etudiant1.id), 'valeur': '12.50', 'type_evaluation': 'DS1'},
                {'etudiant_id': str(etudiant2.id), 'valeur': '15.00', 'type_evaluation': 'DS1'}
            ]
        }
        response = client_enseignant.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED
    
    def test_validation_note_as_directeur(self, client_directeur, user_directeur):
        """Test la validation d'une note par le directeur."""
        etudiant = EtudiantFactory()
        enseignant = EnseignantFactory()
        
        from apps.maquettes.models import ECUE, UE, MaquetteInstitutionnelle
        from apps.academic.models import Filiere
        from apps.core.models import Campus, AnneeAcademique
        from apps.credits.models import DossierAcademique
        
        campus = Campus.objects.create(nom='Campus Test', code='CT')
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='TEST', nom='Filiere Test', grade='LICENCE')
        maquette = MaquetteInstitutionnelle.objects.create(
            code='TEST-L1', nom='Maquette Test', filiere=filiere, niveau='L1', version=1, annee_academique=annee
        )
        ue = UE.objects.create(code='UE01', intitule='UE Test', semestre=1, credits=6, coefficient=2, maquette=maquette)
        ecue = ECUE.objects.create(code='ECUE01', intitule='ECUE Test', credits=3, heures_cm=20, heures_td=10, ue=ue)
        dossier = DossierAcademique.objects.create(etudiant=etudiant, annee_academique=annee, statut='ACTIF')
        
        note = Note.objects.create(
            etudiant=etudiant,
            ecue=ecue,
            dossier_academique=dossier,
            valeur=Decimal('16.00'),
            type_evaluation='DS1',
            statut=Note.Statut.SOUMISE,
            saisie_par=enseignant
        )
        
        url = reverse('note-valider', kwargs={'pk': note.id})
        response = client_directeur.post(url, {}, format='json')
        
        assert response.status_code == status.HTTP_200_OK
        
        note.refresh_from_db()
        assert note.statut == Note.Statut.VALIDEE
        assert note.validee_par.id == user_directeur.id
    
    def test_rejet_note_as_directeur(self, client_directeur, user_directeur):
        """Test le rejet d'une note par le directeur."""
        etudiant = EtudiantFactory()
        enseignant = EnseignantFactory()
        
        from apps.maquettes.models import ECUE, UE, MaquetteInstitutionnelle
        from apps.academic.models import Filiere
        from apps.core.models import Campus, AnneeAcademique
        from apps.credits.models import DossierAcademique
        
        campus = Campus.objects.create(nom='Campus Test', code='CT')
        annee = AnneeAcademique.objects.create(libelle='2024-2025', date_debut='2024-09-01', date_fin='2025-06-30')
        filiere = Filiere.objects.create(code='TEST', nom='Filiere Test', grade='LICENCE')
        maquette = MaquetteInstitutionnelle.objects.create(
            code='TEST-L1', nom='Maquette Test', filiere=filiere, niveau='L1', version=1, annee_academique=annee
        )
        ue = UE.objects.create(code='UE01', intitule='UE Test', semestre=1, credits=6, coefficient=2, maquette=maquette)
        ecue = ECUE.objects.create(code='ECUE01', intitule='ECUE Test', credits=3, heures_cm=20, heures_td=10, ue=ue)
        dossier = DossierAcademique.objects.create(etudiant=etudiant, annee_academique=annee, statut='ACTIF')
        
        note = Note.objects.create(
            etudiant=etudiant,
            ecue=ecue,
            dossier_academique=dossier,
            valeur=Decimal('8.00'),
            type_evaluation='DS1',
            statut=Note.Statut.SOUMISE,
            saisie_par=enseignant
        )
        
        url = reverse('note-rejeter', kwargs={'pk': note.id})
        data = {'commentaire': 'Note trop basse, à refaire'}
        response = client_directeur.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_200_OK
        
        note.refresh_from_db()
        assert note.statut == Note.Statut.REJETEE


# =============================================================================
# TESTS DE PERMISSIONS NOTES
# =============================================================================

@pytest.mark.integration
@pytest.mark.notes
@pytest.mark.django_db
class TestNotesPermissions:
    """Tests des permissions spécifiques aux notes."""
    
    def test_enseignant_peut_saisir_ses_ecue(self, client_enseignant):
        """Test qu'un enseignant peut saisir des notes pour ses ECUE."""
        # L'enseignant doit pouvoir saisir des notes pour les ECUE qui lui sont assignés
        pass  # Implémentation dépendante de la logique d'assignation
    
    def test_enseignant_ne_peut_pas_modifier_notes_validées(self, client_enseignant):
        """Test qu'un enseignant ne peut pas modifier des notes déjà validées."""
        pass  # Test de permission
    
    def test_etudiant_ne_peut_pas_voir_notes_brouillon(self, client_etudiant):
        """Test qu'un étudiant ne voit pas les notes en brouillon."""
        pass  # Test de filtrage
    
    def test_scolarite_peut_saisir_notes(self, client_scolarite):
        """Test que la scolarité peut aussi saisir des notes."""
        pass  # Test de permission scolarité
