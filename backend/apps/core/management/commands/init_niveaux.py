"""
Commande pour initialiser les niveaux d'étude
"""
from django.core.management.base import BaseCommand
from apps.academic.models import NiveauEtude


class Command(BaseCommand):
    help = 'Initialize NiveauEtude data'

    def handle(self, *args, **options):
        niveaux_data = [
            {'code': 'L1', 'diplome': 'LICENCE', 'ordre': 1},
            {'code': 'L2', 'diplome': 'LICENCE', 'ordre': 2},
            {'code': 'L3', 'diplome': 'LICENCE', 'ordre': 3},
            {'code': 'M1', 'diplome': 'MASTER', 'ordre': 4},
            {'code': 'M2', 'diplome': 'MASTER', 'ordre': 5},
            {'code': 'BTS1', 'diplome': 'BTS', 'ordre': 6},
            {'code': 'BTS2', 'diplome': 'BTS', 'ordre': 7},
        ]

        created_count = 0
        for data in niveaux_data:
            obj, created = NiveauEtude.objects.get_or_create(
                code=data['code'],
                defaults={'diplome': data['diplome'], 'ordre': data['ordre']}
            )
            if created:
                created_count += 1
                self.stdout.write(f"Created: {data['code']}")

        self.stdout.write(self.style.SUCCESS(f'{created_count} niveaux créés'))
