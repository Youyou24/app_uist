from django.db.backends.mysql.features import DatabaseFeatures as MySQLDatabaseFeatures


class DatabaseFeatures(MySQLDatabaseFeatures):
    # Override pour XAMPP qui embarque encore MariaDB 10.4.
    # Django 5 exige 10.5+ par défaut.
    minimum_database_version = (10, 4)

    # MariaDB 10.4 ne supporte pas INSERT ... RETURNING (ajouté en 10.5).
    # On force ces features à False pour que Django utilise LAST_INSERT_ID().
    can_return_columns_from_insert = False
    can_return_rows_from_bulk_insert = False
