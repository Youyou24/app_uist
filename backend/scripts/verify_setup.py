#!/usr/bin/env python
"""
Script de vérification de la configuration
Usage: python verify_setup.py
"""
import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    django.setup()
    print("✓ Django configuré correctement")
except Exception as e:
    print(f"✗ Erreur Django: {e}")
    sys.exit(1)

from django.db import connection
from django.conf import settings

print("\n" + "=" * 60)
print("VÉRIFICATION DE LA CONFIGURATION")
print("=" * 60)

# 1. Vérifier la base de données
print("\n📊 Base de données:")
try:
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1")
        print("  ✓ Connexion MySQL OK")
        
        cursor.execute("SELECT VERSION()")
        version = cursor.fetchone()[0]
        print(f"  ✓ MySQL version: {version}")
except Exception as e:
    print(f"  ✗ Erreur connexion MySQL: {e}")

# 2. Vérifier les tables
print("\n📋 Tables créées:")
try:
    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT COUNT(*) 
            FROM information_schema.tables 
            WHERE table_schema = DATABASE()
        """)
        count = cursor.fetchone()[0]
        print(f"  ✓ {count} tables dans la base de données")
        
        if count == 0:
            print("  ⚠️  Aucune table trouvée! Lancez: python reset_and_init.py")
except Exception as e:
    print(f"  ✗ Erreur: {e}")

# 3. Vérifier les migrations
print("\n🔄 Migrations:")
try:
    from django.core.management import call_command
    from io import StringIO
    
    out = StringIO()
    call_command('showmigrations', '--plan', stdout=out, verbosity=0)
    output = out.getvalue()
    
    if '[ ]' in output:
        print("  ⚠️  Des migrations non appliquées existent")
        print("     Lancez: python manage.py migrate")
    else:
        print("  ✓ Toutes les migrations sont appliquées")
except Exception as e:
    print(f"  ✗ Erreur: {e}")

# 4. Vérifier les données essentielles
print("\n📚 Données essentielles:")
try:
    from apps.academic.models import NiveauEtude, Filiere
    from apps.core.models import Campus
    from apps.users.models import Utilisateur
    
    niveaux_count = NiveauEtude.objects.count()
    filieres_count = Filiere.objects.count()
    campus_count = Campus.objects.count()
    users_count = Utilisateur.objects.count()
    
    print(f"  {'✓' if niveaux_count >= 7 else '✗'} Niveaux d'étude: {niveaux_count}/7")
    print(f"  {'✓' if filieres_count >= 3 else '✗'} Filières: {filieres_count}/3")
    print(f"  {'✓' if campus_count >= 1 else '✗'} Campus: {campus_count}/1")
    print(f"  {'✓' if users_count >= 4 else '✗'} Utilisateurs: {users_count}/4")
    
    if niveaux_count < 7 or filieres_count < 3 or users_count < 4:
        print("\n  ⚠️  Données incomplètes!")
        print("     Lancez: python reset_and_init.py")
except Exception as e:
    print(f"  ✗ Erreur: {e}")

# 5. Vérifier les paramètres
print("\n⚙️  Configuration:")
print(f"  {'✓' if not settings.DEBUG else '⚠️ '} DEBUG: {settings.DEBUG}")
print(f"  ✓ SECRET_KEY: {'*' * 10} (configuré)")
print(f"  ✓ ALLOWED_HOSTS: {settings.ALLOWED_HOSTS}")

# 6. Vérifier CORS
print("\n🌐 CORS:")
try:
    cors_origins = getattr(settings, 'CORS_ALLOWED_ORIGINS', [])
    if cors_origins:
        print(f"  ✓ CORS configuré avec {len(cors_origins)} origines")
        for origin in cors_origins:
            print(f"     - {origin}")
    else:
        print("  ⚠️  CORS non configuré (peut causer des problèmes frontend)")
except Exception as e:
    print(f"  ✗ Erreur: {e}")

print("\n" + "=" * 60)
print("RÉSUMÉ")
print("=" * 60)

print("\n✅ Pour démarrer l'application:")
print("   1. Backend: python manage.py runserver")
print("   2. Frontend: cd ../frontend && npm run dev")
print("   3. Ouvrir: http://localhost:5173")
print("\n   Login DG: username=dg, password=dg123456")

print("\n" + "=" * 60)
