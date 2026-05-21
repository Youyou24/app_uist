"""
Ajoute le modèle Depense pour le suivi des sorties d'argent par la Comptabilité.
"""

import uuid
from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0002_initial'),
        ('finance', '0002_remove_encaisse_par_limit'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='Depense',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('libelle', models.CharField(max_length=200)),
                ('montant', models.DecimalField(decimal_places=2, max_digits=12)),
                ('categorie', models.CharField(
                    choices=[
                        ('SALAIRE', 'Salaires & vacations'),
                        ('FONCTIONNEMENT', 'Fonctionnement'),
                        ('EQUIPEMENT', 'Équipement / Achat'),
                        ('MAINTENANCE', 'Maintenance & entretien'),
                        ('EVENEMENT', 'Événement académique'),
                        ('AUTRE', 'Autre'),
                    ],
                    default='AUTRE',
                    max_length=20,
                )),
                ('date_depense', models.DateField()),
                ('note', models.TextField(blank=True)),
                ('date_creation', models.DateTimeField(auto_now_add=True)),
                ('date_modification', models.DateTimeField(auto_now=True)),
                ('annee_academique', models.ForeignKey(
                    blank=True, null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='depenses',
                    to='core.anneeacademique',
                )),
                ('campus', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='depenses',
                    to='core.campus',
                )),
                ('enregistre_par', models.ForeignKey(
                    blank=True, null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='depenses_enregistrees',
                    to=settings.AUTH_USER_MODEL,
                )),
            ],
            options={
                'verbose_name': 'Dépense',
                'verbose_name_plural': 'Dépenses',
                'ordering': ['-date_depense', '-date_creation'],
            },
        ),
        migrations.AddIndex(
            model_name='depense',
            index=models.Index(fields=['campus', 'date_depense'], name='finance_dep_campus_date_idx'),
        ),
        migrations.AddIndex(
            model_name='depense',
            index=models.Index(fields=['annee_academique'], name='finance_dep_annee_idx'),
        ),
    ]
