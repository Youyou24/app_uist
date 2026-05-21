from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("credits", "0003_initial"),
    ]

    operations = [
        migrations.AlterField(
            model_name="dossieracademique",
            name="total_credits_requis",
            field=models.PositiveIntegerField(default=60),
        ),
    ]
