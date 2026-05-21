# Generated manually for workflow validation EDT

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('scheduling', '0002_alter_disponibiliteenseignant_jour_and_more'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name='emploidutemps',
            name='statut',
            field=models.CharField(
                choices=[('BROUILLON', 'Brouillon'), ('SOUMIS', 'Soumis pour validation'), 
                         ('VALIDE_DG', 'Validé par le DG'), ('PUBLIE', 'Publié (accessible)')],
                db_index=True,
                default='BROUILLON',
                max_length=15,
            ),
        ),
        migrations.AddField(
            model_name='emploidutemps',
            name='soumis_le',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='emploidutemps',
            name='valide_le',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='emploidutemps',
            name='publie_le',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='emploidutemps',
            name='valide_par_dg',
            field=models.ForeignKey(
                blank=True, 
                null=True, 
                on_delete=django.db.models.deletion.SET_NULL, 
                related_name='edt_valides', 
                to=settings.AUTH_USER_MODEL
            ),
        ),
    ]
