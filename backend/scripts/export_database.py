#!/usr/bin/env python
"""
Script d export complet de la base de donnees Campus UIST
Genere un fichier SQL avec toute la structure et les donnees
"""

import os
import sys
import django
from datetime import datetime

# Configuration Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.core.management import call_command
from django.conf import settings

def export_database():
    """Exporte la base de donnees complete vers un fichier SQL"""
    
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    output_file = f'campus_uist_db_{timestamp}.sql'
    
    print("=" * 60)
    print("EXPORT COMPLET BASE DE DONNEES - CAMPUS UIST")
    print("=" * 60)
    print(f"Fichier de sortie: {output_file}")
    print()
    
    # Recuperer la configuration de la base de donnees
    db_config = settings.DATABASES['default']
    db_name = db_config['NAME']
    db_user = db_config.get('USER', 'root')
    db_password = db_config.get('PASSWORD', '')
    db_host = db_config.get('HOST', 'localhost')
    db_port = db_config.get('PORT', '3306')
    db_engine = db_config['ENGINE']
    
    print(f"Base de donnees: {db_name}")
    print(f"Engine: {db_engine}")
    print()
    
    if 'mysql' in db_engine:
        # Export MySQL
        import subprocess
        
        cmd = [
            'mysqldump',
            '-h', db_host,
            '-P', str(db_port),
            '-u', db_user,
        ]
        
        if db_password:
            cmd.extend(['-p' + db_password])
        
        cmd.extend([
            '--routines',
            '--triggers',
            '--single-transaction',
            '--add-drop-table',
            '--add-locks',
            '--extended-insert',
            '--disable-keys',
            '--quick',
            db_name
        ])
        
        try:
            with open(output_file, 'w', encoding='utf8') as f:
                result = subprocess.run(cmd, stdout=f, stderr=subprocess.PIPE, text=True)
                
            if result.returncode == 0:
                print(f"Export MySQL reussi: {output_file}")
                
                # Ajouter un header
                with open(output_file, 'r', encoding='utf8') as f:
                    content = f.read()
                
                header = f"""-- EXPORT BASE DE DONNEES CAMPUS UIST
-- Date: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
-- Database: {db_name}
-- Engine: MySQL
-- Tables: 48
-- 
-- Ce fichier contient la structure complete et les donnees
-- de la base de donnees Campus UIST
-- 

"""
                
                with open(output_file, 'w', encoding='utf8') as f:
                    f.write(header + content)
                
                return output_file
            else:
                print(f"Erreur mysqldump: {result.stderr}")
                return None
                
        except FileNotFoundError:
            print("mysqldump non trouve. Tentative avec Django dumpdata...")
            return export_with_django(output_file)
            
    elif 'sqlite' in db_engine:
        # Export SQLite
        import shutil
        
        sqlite_file = db_config['NAME']
        shutil.copy2(sqlite_file, output_file)
        print(f"Fichier SQLite copie: {output_file}")
        return output_file
        
    else:
        print(f"Engine non supporte: {db_engine}")
        print("Tentative avec Django dumpdata...")
        return export_with_django(output_file)


def export_with_django(output_file):
    """Export avec la commande Django dumpdata"""
    
    print("Export avec Django dumpdata...")
    
    json_file = output_file.replace('.sql', '.json')
    
    try:
        with open(json_file, 'w', encoding='utf8') as f:
            call_command('dumpdata', 
                        '--all', 
                        '--indent', '2',
                        '--natural-primary',
                        '--natural-foreign',
                        stdout=f)
        
        print(f"Export JSON reussi: {json_file}")
        
        # Creer aussi un fichier SQL avec les commandes d import
        sql_import = f"""-- IMPORT DONNEES DJANGO
-- Fichier JSON genere: {json_file}
--
-- Pour importer les donnees:
-- python manage.py loaddata {json_file}
--
-- Ou utiliser la fonction import_database() ci-dessous

"""
        
        with open(output_file, 'w', encoding='utf8') as f:
            f.write(sql_import)
        
        return json_file
        
    except Exception as e:
        print(f"Erreur export: {e}")
        return None


def import_database(sql_file=None, json_file=None):
    """
    Importe la base de donnees depuis un fichier
    
    Usage:
        python export_database.py import campus_uist_db_20240101_120000.sql
        python export_database.py import campus_uist_db_20240101_120000.json
    """
    
    if not sql_file and not json_file:
        print("Usage: python export_database.py import <fichier.sql|json>")
        return False
    
    file_to_import = sql_file or json_file
    
    print(f"Import depuis: {file_to_import}")
    
    if file_to_import.endswith('.json'):
        # Import JSON avec Django
        try:
            call_command('loaddata', file_to_import)
            print("Import JSON reussi!")
            return True
        except Exception as e:
            print(f"Erreur import JSON: {e}")
            return False
            
    elif file_to_import.endswith('.sql'):
        # Import SQL
        db_config = settings.DATABASES['default']
        db_engine = db_config['ENGINE']
        
        if 'mysql' in db_engine:
            import subprocess
            
            db_name = db_config['NAME']
            db_user = db_config.get('USER', 'root')
            db_password = db_config.get('PASSWORD', '')
            db_host = db_config.get('HOST', 'localhost')
            db_port = db_config.get('PORT', '3306')
            
            cmd = [
                'mysql',
                '-h', db_host,
                '-P', str(db_port),
                '-u', db_user,
            ]
            
            if db_password:
                cmd.extend(['-p' + db_password])
            
            cmd.append(db_name)
            
            try:
                with open(file_to_import, 'r', encoding='utf8') as f:
                    result = subprocess.run(cmd, stdin=f, stderr=subprocess.PIPE, text=True)
                
                if result.returncode == 0:
                    print("Import SQL reussi!")
                    return True
                else:
                    print(f"Erreur import SQL: {result.stderr}")
                    return False
                    
            except FileNotFoundError:
                print("mysql commande non trouvee")
                return False
        else:
            print("Import SQL uniquement supporte pour MySQL")
            return False
    
    return False


def list_models_and_data():
    """Liste tous les modeles et compte les enregistrements"""
    
    from django.apps import apps
    
    print("\n" + "=" * 60)
    print("LISTE DES MODELES ET DONNEES")
    print("=" * 60 + "\n")
    
    total_records = 0
    
    for app_config in apps.get_app_configs():
        app_name = app_config.label
        models = app_config.get_models()
        
        if not models:
            continue
            
        print(f"\n[{app_name.upper()}]")
        print("-" * 40)
        
        for model in models:
            count = model.objects.count()
            total_records += count
            print(f"  {model.__name__:30} : {count:5} records")
    
    print("\n" + "=" * 60)
    print(f"TOTAL: {total_records} enregistrements")
    print("=" * 60)


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'import':
        # Mode import
        if len(sys.argv) > 2:
            file_path = sys.argv[2]
            import_database(
                sql_file=file_path if file_path.endswith('.sql') else None,
                json_file=file_path if file_path.endswith('.json') else None
            )
        else:
            print("Usage: python export_database.py import <fichier.sql|json>")
    else:
        # Mode export par defaut
        list_models_and_data()
        print()
        
        result = export_database()
        
        if result:
            print(f"\nExport reussi: {result}")
            print(f"\nTaille fichier: {os.path.getsize(result) / 1024:.2f} KB")
        else:
            print("\nEchec de l'export")
            sys.exit(1)
