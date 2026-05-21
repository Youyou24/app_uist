"""
Ajoute le champ objet_versement sur Paiement (Scolarité, Dérogation, etc.).
"""

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('finance', '0003_depense'),
    ]

    operations = [
        migrations.AddField(
            model_name='paiement',
            name='objet_versement',
            field=models.CharField(
                choices=[
                    ('SCOLARITE', 'Scolarité'),
                    ('INSCRIPTION', "Frais d'inscription"),
                    ('DEROGATION', 'Dérogation'),
                    ('SOUTENANCE', 'Soutenance'),
                    ('FRAIS_ANNEXES', 'Frais annexes'),
                    ('EXAMEN', "Frais d'examen"),
                    ('RATTRAPAGE', 'Session de rattrapage'),
                    ('DIPLOME', 'Diplôme / Attestation'),
                    ('AUTRE', 'Autre'),
                ],
                default='SCOLARITE',
                help_text='Nature du versement (scolarité, dérogation, frais annexes…)',
                max_length=20,
            ),
        ),
    ]
