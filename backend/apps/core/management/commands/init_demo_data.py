"""
Commande pour initialiser les données de démonstration
"""
from django.core.management.base import BaseCommand
from apps.academic.models import NiveauEtude, Filiere
from apps.core.models import Campus, AnneeAcademique
from apps.users.models import Utilisateur


class Command(BaseCommand):
    help = 'Initialize demo data (niveaux, campus, filières, DG user)'

    def handle(self, *args, **options):
        # 1. Create Niveaux
        self.stdout.write('Creating niveaux...')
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
            NiveauEtude.objects.get_or_create(
                code=data['code'],
                defaults={'diplome': data['diplome'], 'ordre': data['ordre']}
            )
        self.stdout.write(self.style.SUCCESS('Niveaux OK'))

        # 2. Create Campus
        self.stdout.write('Creating campus...')
        campus, _ = Campus.objects.get_or_create(
            code='CAMPUS1',
            defaults={'nom': 'Campus Principal', 'est_actif': True}
        )
        self.stdout.write(self.style.SUCCESS('Campus OK'))

        # 3. Create Annee Academique
        self.stdout.write('Creating annee academique...')
        annee, _ = AnneeAcademique.objects.get_or_create(
            libelle='2025-2026',
            defaults={'est_actuelle': True}
        )
        self.stdout.write(self.style.SUCCESS('Annee OK'))

        # 4. Create DG user
        self.stdout.write('Creating DG user...')
        if not Utilisateur.objects.filter(username='dg').exists():
            dg = Utilisateur.objects.create_superuser(
                username='dg',
                email='dg@uist.ci',
                password='dg123456',
                first_name='Directeur',
                last_name='General',
                role='DG'
            )
            self.stdout.write(self.style.SUCCESS(f'DG user created: {dg.matricule}'))
        else:
            self.stdout.write('DG user already exists')

        # 5. Create some Filieres
        self.stdout.write('Creating filieres...')
        filieres_data = [
            {'code': 'DAWM', 'nom': 'Développement d\'Applications Web et Mobiles', 'grade': 'LICENCE'},
            {'code': 'DRT', 'nom': 'Droit', 'grade': 'LICENCE'},
            {'code': 'GEC', 'nom': 'Gestion des Entreprises et Commerce', 'grade': 'LICENCE'},
        ]
        for data in filieres_data:
            filiere, created = Filiere.objects.get_or_create(
                code=data['code'],
                defaults={'nom': data['nom'], 'grade': data['grade'], 'est_active': True}
            )
            if created:
                # Add all LICENCE niveaux
                niveaux = NiveauEtude.objects.filter(diplome='LICENCE')
                filiere.niveaux.set(niveaux)
                filiere.campus.add(campus)
        self.stdout.write(self.style.SUCCESS('Filières OK'))

        self.stdout.write(self.style.SUCCESS('\nDemo data initialized successfully!'))
        self.stdout.write('Login with: username=dg, password=dg123456')
