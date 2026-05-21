#!/usr/bin/env python
"""
Génère un fichier SQL `schema_uist2its.sql` contenant TOUS les CREATE TABLE
et contraintes du projet UIST-2ITS, prêt à exécuter sur MySQL 8.0+ ou
MariaDB 10.5+ (via phpMyAdmin, MySQL CLI, ou import direct).

Aucune connexion BDD active n'est nécessaire — le SQL est généré
directement par Django à partir des migrations.

Usage:
    cd backend
    .\\env\\Scripts\\Activate.ps1
    python scripts/generate_schema_sql.py
    # → fichier généré : backend/schema_uist2its.sql

Pour appliquer ensuite sur ta base :
    mysql -u root uist2its < schema_uist2its.sql
    # ou via phpMyAdmin → onglet Importer
"""

import os
import sys
from io import StringIO
from pathlib import Path

BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND))

os.environ['DJANGO_SETTINGS_MODULE'] = 'config.settings'
os.environ['USE_SQLITE'] = '0'  # On veut du SQL MySQL, pas SQLite

import django  # noqa: E402

# Monkey-patch : désactive le check de version MariaDB/MySQL avant django.setup()
# pour permettre la génération du SQL même quand la BDD locale est ancienne ou absente.
from django.db.backends.base.base import BaseDatabaseWrapper  # noqa: E402
BaseDatabaseWrapper.check_database_version_supported = lambda self: None

django.setup()

from django.core.management import call_command  # noqa: E402
from django.db.migrations.loader import MigrationLoader  # noqa: E402


def collect_migrations_ordered():
    """Renvoie la liste (app_label, migration_name) ordonnée par dépendances."""
    loader = MigrationLoader(connection=None, ignore_no_migrations=True)
    graph = loader.graph
    ordered = []
    visited = set()

    def visit(node):
        if node in visited:
            return
        visited.add(node)
        for parent in graph.node_map[node].parents:
            visit(parent.key)
        ordered.append(node)

    for leaf in sorted(graph.leaf_nodes()):
        visit(leaf)
    return ordered


HEADER = """-- =====================================================================
-- Schéma SQL — UIST-2ITS
-- Cible : MySQL 8.0+ ou MariaDB 10.5+
--
-- Pré-requis : créer une base vide en utf8mb4 avant l'import :
--   CREATE DATABASE uist2its CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--   USE uist2its;
--
-- Puis :  source /chemin/vers/schema_uist2its.sql
--   ou :  mysql -u root uist2its < schema_uist2its.sql
--   ou :  phpMyAdmin → Importer
-- =====================================================================

SET FOREIGN_KEY_CHECKS = 0;
SET sql_mode = 'STRICT_TRANS_TABLES';
SET NAMES 'utf8mb4' COLLATE 'utf8mb4_unicode_ci';

"""

PATCH_MIGRATIONS_DATA = """

-- =====================================================================
-- Patch manuel : migrations qui nécessitent une introspection BDD
-- (et que sqlmigrate ne peut donc pas générer sans connexion réelle).
--
-- 1) maquettes/0003_change_niveau_to_fk + 0004
--    Transformer le champ `niveau` (CharField) en FK vers academic_niveauetude
-- 2) token_blacklist/0007 + 0008 — nettoyages / BigAutoField — sans effet
--    critique pour le démarrage de l'app, on les marque appliquées via
--    django-migrations table à la fin.
-- =====================================================================

-- maquettes_maquetteinstitutionnelle.niveau : CharField → FK NiveauEtude
ALTER TABLE `maquettes_maquetteinstitutionnelle`
    DROP COLUMN `niveau`;

ALTER TABLE `maquettes_maquetteinstitutionnelle`
    ADD COLUMN `niveau_id` CHAR(32) NULL;

ALTER TABLE `maquettes_maquetteinstitutionnelle`
    ADD CONSTRAINT `fk_maq_inst_niveau`
    FOREIGN KEY (`niveau_id`) REFERENCES `academic_niveauetude` (`id`)
    ON DELETE CASCADE;

CREATE INDEX `idx_maq_inst_niveau` ON `maquettes_maquetteinstitutionnelle` (`niveau_id`);

-- unique_together (filiere, niveau, version) — recrée la contrainte
ALTER TABLE `maquettes_maquetteinstitutionnelle`
    ADD CONSTRAINT `uniq_maq_inst_fil_niv_ver`
    UNIQUE (`filiere_id`, `niveau_id`, `version`);


-- =====================================================================
-- Enregistrer toutes les migrations comme appliquées
-- (sinon Django ré-essaiera de les jouer au prochain `migrate`).
-- =====================================================================

INSERT IGNORE INTO `django_migrations` (`app`, `name`, `applied`) VALUES
    ('maquettes', '0003_change_niveau_to_fk', NOW()),
    ('maquettes', '0004_alter_maquetteinstitutionnelle_niveau', NOW()),
    ('token_blacklist', '0007_auto_20171017_2214', NOW()),
    ('token_blacklist', '0008_migrate_to_bigautofield', NOW());

"""


FOOTER = """

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================================
-- Fin du schéma. Vous pouvez maintenant :
--   1) Créer un super-admin :  python manage.py createsuperuser
--   2) Charger les données de seed :
--        python manage.py loaddata campus_uist_db_20260427_050911.json
--   3) Vérifier l'état des migrations :
--        python manage.py showmigrations
-- =====================================================================
"""


def main():
    output_path = (
        Path(sys.argv[1]) if len(sys.argv) > 1
        else BACKEND / 'schema_uist2its.sql'
    )

    ordered = collect_migrations_ordered()
    print(f"-> {len(ordered)} migrations à dérouler")

    nb_ok, nb_ko = 0, 0
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write(HEADER)

        for app_label, migration_name in ordered:
            buf = StringIO()
            try:
                call_command('sqlmigrate', app_label, migration_name,
                             stdout=buf, no_color=True)
                sql = buf.getvalue().strip()
                if sql:
                    f.write(f"\n-- ---------- {app_label} / {migration_name} ----------\n")
                    f.write(sql)
                    f.write('\n')
                    nb_ok += 1
            except Exception as exc:
                f.write(f"\n-- !! ERREUR {app_label}/{migration_name}: {exc}\n")
                print(f"   X {app_label}/{migration_name}: {exc}")
                nb_ko += 1

        f.write(PATCH_MIGRATIONS_DATA)
        f.write(FOOTER)

    print(f"-> {nb_ok} migrations OK, {nb_ko} échecs")
    print(f"-> Schéma écrit dans : {output_path}")
    if nb_ko == 0:
        print()
        print("Prochaine étape — sur ta base MySQL/MariaDB :")
        print(f"  mysql -u root -e \"CREATE DATABASE uist2its CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\"")
        print(f"  mysql -u root uist2its < {output_path.name}")


if __name__ == '__main__':
    main()
