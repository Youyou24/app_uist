#!/usr/bin/env python
"""
Script de réinitialisation complète et initialisation des données
Usage: python reset_and_init.py
"""
import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
django.setup()

from django.db import connection
from django.contrib.auth import get_user_model
from apps.academic.models import NiveauEtude, Filiere
from apps.core.models import Campus, AnneeAcademique
from apps.users.models import Utilisateur

User = get_user_model()


def reset_database():
    """Supprime toutes les tables et recrée la structure"""
    print("=" * 60)
    print("REINITIALISATION DE LA BASE DE DONNEES")
    print("=" * 60)
    
    with connection.cursor() as cursor:
        if connection.vendor == 'sqlite':
            cursor.execute("PRAGMA foreign_keys = OFF;")
            cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';")
            tables = [row[0] for row in cursor.fetchall()]
            for table in tables:
                print(f"Suppression de la table: {table}")
                cursor.execute(f'DROP TABLE IF EXISTS "{table}";')
            cursor.execute("PRAGMA foreign_keys = ON;")
        else:
            cursor.execute("SET FOREIGN_KEY_CHECKS = 0;")
            cursor.execute("""
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = DATABASE()
            """)
            tables = [row[0] for row in cursor.fetchall()]
            for table in tables:
                print(f"Suppression de la table: {table}")
                cursor.execute(f"DROP TABLE IF EXISTS `{table}`;")
            cursor.execute("SET FOREIGN_KEY_CHECKS = 1;")
    
    print("[OK] Base de donnees reinitialisee")
    print()


def run_migrations():
    """Exécute toutes les migrations"""
    print("=" * 60)
    print("APPLICATION DES MIGRATIONS")
    print("=" * 60)
    
    from django.core.management import call_command
    call_command('migrate', verbosity=1)
    
    print("[OK] Migrations appliquees")
    print()


def create_niveaux():
    """Crée les niveaux d'étude"""
    print("=" * 60)
    print("CREATION DES NIVEAUX D'ETUDE")
    print("=" * 60)
    
    niveaux_data = [
        {'code': 'L1', 'diplome': 'LICENCE', 'ordre': 1},
        {'code': 'L2', 'diplome': 'LICENCE', 'ordre': 2},
        {'code': 'L3', 'diplome': 'LICENCE', 'ordre': 3},
        {'code': 'M1', 'diplome': 'MASTER', 'ordre': 4},
        {'code': 'M2', 'diplome': 'MASTER', 'ordre': 5},
        {'code': 'BTS1', 'diplome': 'BTS', 'ordre': 6},
        {'code': 'BTS2', 'diplome': 'BTS', 'ordre': 7},
    ]
    
    for data in niveaux_data:
        obj, created = NiveauEtude.objects.get_or_create(
            code=data['code'],
            defaults={'diplome': data['diplome'], 'ordre': data['ordre']}
        )
        status = "[OK] Cree" if created else "[--] Existe"
        print(f"  {status}: {data['code']} ({data['diplome']})")
    
    print()


def create_campus():
    """Crée les campus"""
    print("=" * 60)
    print("CREATION DES CAMPUS")
    print("=" * 60)
    
    campus_data = [
        {'code': 'PLATEAU', 'nom': 'Campus Plateau', 'ville': 'Abidjan', 'est_actif': True},
        {'code': 'YOPOUGON', 'nom': 'Campus Yopougon', 'ville': 'Abidjan', 'est_actif': True},
        {'code': 'BOUAKE', 'nom': 'Campus Bouake', 'ville': 'Bouake', 'est_actif': True},
    ]
    
    for data in campus_data:
        obj, created = Campus.objects.get_or_create(
            code=data['code'],
            defaults=data
        )
        status = "[OK] Cree" if created else "[--] Existe"
        print(f"  {status}: {data['nom']}")
    
    print()


def create_annee_academique():
    """Crée l'année académique courante"""
    print("=" * 60)
    print("CREATION DE L'ANNEE ACADEMIQUE")
    print("=" * 60)
    
    # Recuperer le premier campus
    campus = Campus.objects.first()
    if not campus:
        print("  [!!] Pas de campus trouve, annee academique non creee")
        return
    
    annee, created = AnneeAcademique.objects.get_or_create(
        libelle='2025-2026',
        campus=campus,
        defaults={
            'est_active': True,
            'date_debut': '2025-09-01',
            'date_fin': '2026-07-31',
            'semestre_actuel': 1
        }
    )
    
    status = "[OK] Cree" if created else "[--] Existe"
    print(f"  {status}: {annee.libelle}")
    print()


def create_superusers():
    """Crée les utilisateurs de test"""
    print("=" * 60)
    print("CREATION DES UTILISATEURS")
    print("=" * 60)
    
    users_data = [
        {
            'username': 'admin',
            'email': 'admin@uist.ci',
            'password': 'Admin1234!',
            'first_name': 'Super',
            'last_name': 'Admin',
            'role': 'SUPER_ADMIN',
            'is_superuser': True,
            'is_staff': True,
        },
        {
            'username': 'dg.konan',
            'email': 'dg@uist.ci',
            'password': 'Admin1234!',
            'first_name': 'Konan',
            'last_name': 'DG',
            'role': 'DG',
            'is_superuser': True,
            'is_staff': True,
        },
        {
            'username': 'dir.abidjan',
            'email': 'directeur@uist.ci',
            'password': 'Admin1234!',
            'first_name': 'Abidjan',
            'last_name': 'Directeur',
            'role': 'DIRECTEUR',
            'is_superuser': False,
            'is_staff': True,
        },
        {
            'username': 'scolarite.abj',
            'email': 'scolarite@uist.ci',
            'password': 'Admin1234!',
            'first_name': 'Abidjan',
            'last_name': 'Scolarite',
            'role': 'SCOLARITE',
            'is_superuser': False,
            'is_staff': True,
        },
        {
            'username': 'compta.abj',
            'email': 'compta@uist.ci',
            'password': 'Admin1234!',
            'first_name': 'Abidjan',
            'last_name': 'Comptabilite',
            'role': 'COMPTABILITE',
            'is_superuser': False,
            'is_staff': True,
        },
        {
            'username': 'ens.kone',
            'email': 'enseignant@uist.ci',
            'password': 'Admin1234!',
            'first_name': 'Kone',
            'last_name': 'Enseignant',
            'role': 'ENSEIGNANT',
            'is_superuser': False,
            'is_staff': False,
        },
        {
            'username': 'parent.brou',
            'email': 'parent@uist.ci',
            'password': 'Parent1234!',
            'first_name': 'Brou',
            'last_name': 'Parent',
            'role': 'PARENT',
            'is_superuser': False,
            'is_staff': False,
        },
        {
            'username': 'kb_2026_dawm_0001',
            'email': 'etudiant@uist.ci',
            'password': 'Etudiant1234!',
            'first_name': 'Etudiant',
            'last_name': 'DAWM',
            'role': 'ETUDIANT',
            'is_superuser': False,
            'is_staff': False,
        },
    ]
    
    import random
    annee = 2026
    
    for data in users_data:
        username = data['username']
        password = data.pop('password')
        role = data['role']
        
        # Generer un matricule selon le role
        if role == 'SUPER_ADMIN':
            matricule = f"SA-{annee}-{random.randint(100, 999)}"
        elif role == 'DG':
            matricule = f"DG-{annee}-001"
        elif role == 'DIRECTEUR':
            matricule = f"DIR-{annee}-001"
        elif role == 'SCOLARITE':
            matricule = f"SCO-{annee}-001"
        elif role == 'COMPTABILITE':
            matricule = f"COMPTA-{annee}-001"
        elif role == 'ENSEIGNANT':
            matricule = f"ENS-{annee}-001"
        elif role == 'PARENT':
            matricule = f"PAR-{annee}-001"
        elif role == 'ETUDIANT':
            # Utiliser le format standard etudiant
            matricule = f"KB-{annee}-DAWM-0001"
        else:
            matricule = f"ADM-{annee}-{random.randint(100, 999)}"
        
        if not User.objects.filter(username=username).exists():
            # Retirer username des data car deja passe explicitement
            user_data = {k: v for k, v in data.items() if k != 'username'}
            user_data['matricule'] = matricule
            user = User.objects.create_user(username=username, **user_data)
            user.set_password(password)
            user.save()
            print(f"  [OK] Cree: {username} ({role}) - Password: {password}")
        else:
            print(f"  [--] Existe: {username}")
    
    print()


def create_filieres():
    """Crée les filières"""
    print("=" * 60)
    print("CREATION DES FILIERES")
    print("=" * 60)
    
    filieres_data = [
        {
            'code': 'DAWM',
            'nom': "Développement d'Applications Web et Mobiles",
            'grade': 'LICENCE',
            'objectifs': 'Former des développeurs web et mobile compétents',
            'debouches': 'Développeur web, Développeur mobile, Freelance',
        },
        {
            'code': 'DRT',
            'nom': 'Droit',
            'grade': 'LICENCE',
            'objectifs': 'Former des juristes complets',
            'debouches': 'Avocat, Magistrat, Juriste d\'entreprise',
        },
        {
            'code': 'GEC',
            'nom': 'Gestion des Entreprises et Commerce',
            'grade': 'LICENCE',
            'objectifs': 'Former des gestionnaires et commerçants',
            'debouches': 'Chef d\'entreprise, Manager, Commercial',
        },
        {
            'code': 'RGL',
            'nom': 'Réseaux et Génie Logiciel',
            'grade': 'MASTER',
            'objectifs': 'Former des experts en réseaux et logiciel',
            'debouches': 'Architecte logiciel, Expert réseau',
        },
        {
            'code': 'BTS-INFO',
            'nom': 'Informatique (BTS)',
            'grade': 'BTS',
            'objectifs': 'Formation pratique en informatique',
            'debouches': 'Technicien informatique, Développeur junior',
        },
    ]
    
    dg = User.objects.filter(role='DG').first()
    campus = Campus.objects.filter(est_actif=True).first()
    
    for data in filieres_data:
        code = data['code']
        diplome = data['grade']
        
        filiere, created = Filiere.objects.get_or_create(
            code=code,
            defaults={
                'nom': data['nom'],
                'grade': diplome,
                'objectifs': data['objectifs'],
                'debouches': data['debouches'],
                'est_active': True,
                'cree_par': dg,
            }
        )
        
        # Associer les niveaux appropries
        if diplome == 'LICENCE':
            niveaux = NiveauEtude.objects.filter(diplome='LICENCE')
        elif diplome == 'MASTER':
            niveaux = NiveauEtude.objects.filter(diplome='MASTER')
        elif diplome == 'BTS':
            niveaux = NiveauEtude.objects.filter(diplome='BTS')
        else:
            niveaux = NiveauEtude.objects.all()
        
        filiere.niveaux.set(niveaux)
        
        if campus:
            filiere.campus.add(campus)
        
        status = "[OK] Cree" if created else "[--] Existe"
        print(f"  {status}: {code} - {data['nom']}")
    
    print()


def main():
    """Fonction principale"""
    import sys
    
    print("\n")
    print("=" * 60)
    print("  CAMPUS UIST - REINITIALISATION COMPLETE")
    print("=" * 60)
    print()
    
    # Accepter --force en argument pour eviter la confirmation
    force = '--force' in sys.argv
    
    if not force:
        confirm = input("Etes-vous sur de vouloir tout reinitialiser ? (oui/non): ")
        if confirm.lower() != 'oui':
            print("Operation annulee.")
            return
    
    try:
        reset_database()
        run_migrations()
        create_niveaux()
        create_campus()
        create_annee_academique()
        create_superusers()
        create_filieres()
        
        print("=" * 60)
        print("=== INITIALISATION TERMINEE AVEC SUCCES ===")
        print("=" * 60)
        print()
        print("INFORMATIONS DE CONNEXION:")
        print("-" * 40)
        print("Super Admin: admin / Admin1234!")
        print("DG:          dg.konan / Admin1234!")
        print("Directeur:   dir.abidjan / Admin1234!")
        print("Scolarite:   scolarite.abj / Admin1234!")
        print("Comptabilite: compta.abj / Admin1234!")
        print("Enseignant:  ens.kone / Admin1234!")
        print("Parent:      parent.brou / Parent1234!")
        print("Etudiant:    kb_2026_dawm_0001 / Etudiant1234!")
        print()
        print("Lancez le serveur: python manage.py runserver")
        print("Frontend: npm run dev (dans le dossier frontend)")
        print()
        
    except Exception as e:
        print()
        print("=" * 60)
        print("=== ERREUR LORS DE L'INITIALISATION ===")
        print("=" * 60)
        print(f"Erreur: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == '__main__':
    main()
