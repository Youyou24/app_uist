"""
Factories pour les tests - Module Users
Génération de données de test pour les utilisateurs et profils.
"""

import factory
from factory.django import DjangoModelFactory
from faker import Faker
from django.contrib.auth import get_user_model

fake = Faker('fr_FR')
Utilisateur = get_user_model()


class UtilisateurFactory(DjangoModelFactory):
    """Factory pour créer des utilisateurs de test."""
    
    class Meta:
        model = Utilisateur
        django_get_or_create = ('username',)
    
    username = factory.Sequence(lambda n: f'user_{n}')
    email = factory.LazyAttribute(lambda obj: f'{obj.username}@test.com')
    first_name = factory.Faker('first_name', locale='fr_FR')
    last_name = factory.Faker('last_name', locale='fr_FR')
    role = Utilisateur.Role.ETUDIANT
    matricule = factory.Sequence(lambda n: f'ETU-2024-TEST-{n:04d}')
    telephone = factory.Faker('phone_number')
    date_naissance = factory.Faker('date_of_birth', minimum_age=18, maximum_age=60)
    is_active = True
    
    @factory.post_generation
    def set_password(obj, create, extracted, **kwargs):
        """Définit un mot de passe par défaut."""
        if create:
            obj.set_password('testpass123')
            obj.save()


class DGFactory(UtilisateurFactory):
    """Factory pour créer des DG."""
    
    username = factory.Sequence(lambda n: f'dg_{n}')
    role = Utilisateur.Role.DG
    matricule = factory.Sequence(lambda n: f'DG-2024-{n:03d}')


class DirecteurFactory(UtilisateurFactory):
    """Factory pour créer des Directeurs."""
    
    username = factory.Sequence(lambda n: f'directeur_{n}')
    role = Utilisateur.Role.DIRECTEUR
    matricule = factory.Sequence(lambda n: f'DIR-2024-{n:03d}')


class ScolariteFactory(UtilisateurFactory):
    """Factory pour créer des agents de Scolarité."""
    
    username = factory.Sequence(lambda n: f'scolarite_{n}')
    role = Utilisateur.Role.SCOLARITE
    matricule = factory.Sequence(lambda n: f'SCO-2024-{n:03d}')


class EnseignantFactory(UtilisateurFactory):
    """Factory pour créer des Enseignants."""
    
    username = factory.Sequence(lambda n: f'enseignant_{n}')
    role = Utilisateur.Role.ENSEIGNANT
    matricule = factory.Sequence(lambda n: f'ENS-2024-{n:03d}')
    grade = factory.Iterator(['Professeur', 'Maître de Conférences', 'Assistant'])
    specialite = factory.Faker('job', locale='fr_FR')


class EtudiantFactory(UtilisateurFactory):
    """Factory pour créer des Étudiants."""
    
    username = factory.Sequence(lambda n: f'etudiant_{n}')
    role = Utilisateur.Role.ETUDIANT
    matricule = factory.Sequence(lambda n: f'ETU-2024-DAWM-{n:04d}')


class ParentFactory(UtilisateurFactory):
    """Factory pour créer des Parents."""
    
    username = factory.Sequence(lambda n: f'parent_{n}')
    role = Utilisateur.Role.PARENT
    matricule = factory.Sequence(lambda n: f'PAR-2024-{n:03d}')
