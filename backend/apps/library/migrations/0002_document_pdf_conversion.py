"""
Ajoute la version PDF générée et le statut de conversion sur Document.
"""

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('library', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='document',
            name='fichier_pdf',
            field=models.FileField(blank=True, null=True, upload_to='bibliotheque/pdf/%Y/%m/'),
        ),
        migrations.AddField(
            model_name='document',
            name='conversion_status',
            field=models.CharField(
                choices=[
                    ('PENDING', 'En attente'),
                    ('DONE', 'Convertie'),
                    ('SKIPPED', 'Non requise (déjà PDF)'),
                    ('FAILED', 'Échec'),
                ],
                default='PENDING',
                max_length=10,
            ),
        ),
    ]
