# 🚀 GUIDE DE DÉPLOIEMENT COMPLET - CAMPUS UIST

## 📋 PRÉREQUIS

### Backend (Django)
- Python 3.11+
- MySQL 8.0+
- pip installé

### Frontend (React)
- Node.js 18+
- npm ou yarn

---

## 🛠️ ÉTAPE 1: CONFIGURATION INITIALE

### 1.1 Créer la base de données MySQL

```sql
CREATE DATABASE uist2its CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'uist_user'@'localhost' IDENTIFIED BY 'votre_mot_de_passe';
GRANT ALL PRIVILEGES ON uist2its.* TO 'uist_user'@'localhost';
FLUSH PRIVILEGES;
```

### 1.2 Configuration backend

Créez le fichier `backend/.env`:

```env
DEBUG=True
SECRET_KEY=votre_cle_secrete_tres_longue_et_aleatoire_123456789
DATABASE_URL=mysql://uist_user:votre_mot_de_passe@localhost:3306/uist2its
ALLOWED_HOSTS=localhost,127.0.0.1,*.vercel.app
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

### 1.3 Configuration frontend

Créez le fichier `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

---

## 🚀 ÉTAPE 2: INSTALLATION

### 2.1 Backend

```bash
cd backend

# Créer l'environnement virtuel
python -m venv venv

# Activer l'environnement
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Installer les dépendances
pip install -r requirements.txt

# Vérifier les migrations
python manage.py showmigrations
```

### 2.2 Frontend

```bash
cd frontend

# Installer les dépendances
npm install

# OU si vous utilisez yarn
yarn install
```

---

## 🔄 ÉTAPE 3: RÉINITIALISATION COMPLÈTE (OBLIGATOIRE)

```bash
cd backend

# Lancer le script de réinitialisation complète
python reset_and_init.py

# Tapez "oui" quand demandé
```

Ce script va:
1. ✅ Supprimer toutes les tables existantes
2. ✅ Recréer la structure avec les migrations
3. ✅ Créer les niveaux d'étude (L1, L2, L3, M1, M2, BTS1, BTS2)
4. ✅ Créer les campus (Plateau, Yopougon, Bouaké)
5. ✅ Créer l'année académique 2025-2026
6. ✅ Créer les utilisateurs de test
7. ✅ Créer les filières (DAWM, Droit, GEC, RGL, BTS-INFO)

---

## 🖥️ ÉTAPE 4: LANCEMENT EN LOCAL

### 4.1 Démarrer le backend

```bash
cd backend
venv\Scripts\activate  # Windows
python manage.py runserver
```

Le backend démarre sur: **http://127.0.0.1:8000**

### 4.2 Démarrer le frontend

```bash
cd frontend
npm run dev
```

Le frontend démarre sur: **http://localhost:5173**

### 4.3 Tester l'application

Ouvrez votre navigateur sur: **http://localhost:5173**

Connectez-vous avec:
- **DG**: username=`dg`, password=`dg123456`
- **Directeur**: username=`directeur1`, password=`directeur123`

---

## 🌐 ÉTAPE 5: DÉPLOIEMENT EN PRODUCTION

### 5.1 Préparation backend (Render/Railway/Heroku)

1. **Créer un fichier `backend/Procfile`**:
```
web: gunicorn config.wsgi:application --bind 0.0.0.0:$PORT
```

2. **Créer `backend/runtime.txt`**:
```
python-3.11.0
```

3. **Mettre à jour `requirements.txt`**:
```bash
cd backend
pip freeze > requirements.txt
```

4. **Configuration production dans `config/settings.py`**:
   - DEBUG = False
   - Ajouter le domaine dans ALLOWED_HOSTS
   - Configurer les variables d'environnement

### 5.2 Déploiement Frontend (Vercel/Netlify)

1. **Créer `frontend/vercel.json`**:
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

2. **Build de production**:
```bash
cd frontend
npm run build
```

3. **Déployer sur Vercel**:
```bash
npm i -g vercel
vercel
```

### 5.3 Configuration CORS en production

Dans `backend/config/settings.py`, mettre à jour:

```python
CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://votre-frontend.vercel.app",  # URL Vercel
]
```

---

## ✅ VÉRIFICATION FINALE

### Tester les fonctionnalités DG:

1. ✅ Connexion avec le compte DG
2. ✅ Créer une nouvelle filière
3. ✅ Voir la liste des filières
4. ✅ Créer une maquette institutionnelle
5. ✅ Ajouter des UE à la maquette
6. ✅ Ajouter des ECUE aux UE

### Tester les API:

```bash
# Test de connexion
curl -X POST http://localhost:8000/api/v1/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"dg","password":"dg123456"}'

# Liste des filières
curl http://localhost:8000/api/v1/academic/filieres/ \
  -H "Authorization: Bearer VOTRE_TOKEN"
```

---

## 🔧 RÉSOLUTION DES PROBLÈMES

### Erreur "niveau_id inconnu"
```bash
python reset_and_init.py
```

### Erreur "objectifs déjà utilisé"
```bash
python manage.py migrate academic 0003 --fake
python manage.py migrate
```

### Erreur de connexion frontend/backend
Vérifiez que:
1. Le backend tourne sur le port 8000
2. Le fichier `frontend/.env` pointe vers `http://localhost:8000/api/v1`
3. Les CORS sont configurés dans le backend

---

## 📞 SUPPORT

Si vous rencontrez des problèmes:
1. Vérifiez les logs du backend
2. Vérifiez la console du navigateur (F12)
3. Assurez-vous que toutes les migrations sont appliquées
4. Relancez `python reset_and_init.py` si nécessaire

---

## 🎉 FÉLICITATIONS!

Votre application Campus UIST est maintenant fonctionnelle!
