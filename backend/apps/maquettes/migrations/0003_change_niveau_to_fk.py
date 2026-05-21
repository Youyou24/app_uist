# Change niveau from CharField to ForeignKey to NiveauEtude

from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('academic', '0003_niveauetude_alter_filiere_options_and_more'),
        ('maquettes', '0002_initial'),
    ]

    operations = [
        # Remove unique_together first (it references the old field)
        migrations.AlterUniqueTogether(
            name='maquetteinstitutionnelle',
            unique_together=set(),
        ),
        # Remove the old CharField
        migrations.RemoveField(
            model_name='maquetteinstitutionnelle',
            name='niveau',
        ),
        # Add the new ForeignKey
        migrations.AddField(
            model_name='maquetteinstitutionnelle',
            name='niveau',
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name='maquettes',
                to='academic.niveauetude',
                null=True,
                blank=True,
            ),
        ),
        # Re-add unique_together with new field
        migrations.AlterUniqueTogether(
            name='maquetteinstitutionnelle',
            unique_together={('filiere', 'niveau', 'version')},
        ),
    ]
