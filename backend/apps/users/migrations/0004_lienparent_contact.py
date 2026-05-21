"""
Ajoute le champ `contact` (téléphone) sur LienParentEtudiant.
"""

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0003_alter_etudiantprofile_niveau_actuel'),
    ]

    operations = [
        migrations.AddField(
            model_name='lienparentetudiant',
            name='contact',
            field=models.CharField(
                blank=True,
                help_text="Numéro de téléphone / contact direct du parent pour cet étudiant",
                max_length=30,
            ),
        ),
    ]
