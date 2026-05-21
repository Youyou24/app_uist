# GUIDE DE TESTING - Backend Campus UIST

**Documentation complète des tests unitaires et d'intégration**

---

## TABLE DES MATIÈRES

1. [Structure des Tests](#structure-des-tests)
2. [Installation et Configuration](#installation-et-configuration)
3. [Lancer les Tests](#lancer-les-tests)
4. [Types de Tests](#types-de-tests)
5. [Couverture des Modules](#couverture-des-modules)
6. [Fixtures Disponibles](#fixtures-disponibles)
7. [Factories](#factories)
8. [Intégration CI/CD](#intégration-cicd)

---

## STRUCTURE DES TESTS

```
backend/
├── pytest.ini                 # Configuration pytest
├── conftest.py               # Fixtures globales
│
├── apps/
│   ├── users/
│   │   ├── factories.py      # Factories pour les utilisateurs
│   │   └── tests.py          # Tests unitaires et d'intégration
│   ├── notes/
│   │   └── tests.py          # Tests du module notes
│   ├── finance/
│   │   └── tests.py          # Tests du module finance
│   ├── maquettes/
│   │   └── tests.py          # Tests du module maquettes
│   ├── core/
│   │   └── tests.py          # Tests du module core
│   └── ...
│
└── tests/
    └── e2e/
        └── test_workflows.py  # Tests end-to-end complets
```

---

## INSTALLATION ET CONFIGURATION

### Dépendances déjà installées

Les dépendances de testing sont déjà dans `requirements.txt`:

```
pytest>=7.4.0
pytest-django>=4.7.0
factory-boy>=3.3.0
faker>=20.0.0
```

### Configuration pytest (`pytest.ini`)

```ini
[pytest]
DJANGO_SETTINGS_MODULE = config.settings
python_files = tests.py test_*.py *_tests.py
addopts = 
    -v
    --tb=short
    --reuse-db
    --cov=apps
    --cov-report=term-missing
```

---

## LANCER LES TESTS

### Commandes de base

```bash
# Tous les tests
pytest

# Tests avec verbose
pytest -v

# Tests d'un module spécifique
pytest apps/users/tests.py
pytest apps/notes/tests.py
pytest apps/finance/tests.py

# Tests avec couverture
pytest --cov=apps --cov-report=html

# Tests rapides uniquement (sans DB)
pytest -m "not integration and not e2e"

# Tests unitaires uniquement
pytest -m unit

# Tests d'intégration uniquement
pytest -m integration

# Tests end-to-end uniquement
pytest -m e2e
```

### Par marqueur (marker)

```bash
# Tests d'authentification
pytest -m auth

# Tests des notes
pytest -m notes

# Tests de finance
pytest -m finance

# Tests API
pytest -m api

# Exclure les tests lents
pytest -m "not slow"
```

---

## TYPES DE TESTS

### 1. Tests Unitaires (`@pytest.mark.unit`)

Tests rapides qui n'accèdent pas à la base de données.

**Exemple:**
```python
@pytest.mark.unit
@pytest.mark.django_db
class TestUtilisateurModel:
    def test_creation_utilisateur_basique(self):
        user = Utilisateur.objects.create_user(
            username='testuser',
            email='test@test.com',
            password='testpass123',
            role=Utilisateur.Role.ETUDIANT,
            matricule='ETU-2024-TEST-0001'
        )
        assert user.username == 'testuser'
```

### 2. Tests d'Intégration (`@pytest.mark.integration`)

Tests avec base de données qui vérifient les interactions entre composants.

**Exemple:**
```python
@pytest.mark.integration
@pytest.mark.api
@pytest.mark.django_db
class TestAuthAPI:
    def test_login_success(self, api_client, user_etudiant):
        url = reverse('token_obtain_pair')
        data = {
            'username': user_etudiant.username,
            'password': 'testpass123'
        }
        response = api_client.post(url, data, format='json')
        assert response.status_code == status.HTTP_200_OK
```

### 3. Tests End-to-End (`@pytest.mark.e2e`)

Tests complets de workflows métier.

**Exemple:**
```python
@pytest.mark.e2e
@pytest.mark.django_db
@pytest.mark.slow
class TestWorkflowInscriptionComplete:
    def test_workflow_inscription_complete(self, client_dg, client_directeur, client_scolarite):
        # Workflow complet: création campus → maquette → inscription → paiement
        pass
```

---

## COUVERTURE DES MODULES

### ✅ Users/Authentification

| Composant | Tests |
|-----------|-------|
| Modèle Utilisateur | ✅ Création, rôles, matricule unique |
| API Login/Logout | ✅ JWT, refresh, blacklist |
| API Profil | ✅ GET, PATCH, DELETE `/auth/me/` |
| CRUD Utilisateurs | ✅ Permissions DG/Directeur |
| Profils étudiants | ✅ Recherche, création |
| Profils enseignants | ✅ Assignation ECUE |
| Liens parents | ✅ Création, suppression |

### ✅ Notes

| Composant | Tests |
|-----------|-------|
| Modèle Note | ✅ Création, workflow statuts |
| Saisie notes | ✅ Enseignant, Scolarité |
| Saisie bulk | ✅ En masse par ECUE |
| Validation | ✅ Directeur valide/rejette |
| Permissions | ✅ Accès par rôle |

### ✅ Finance

| Composant | Tests |
|-----------|-------|
| Grilles tarifaires | ✅ CRUD, unicité |
| Dossiers financiers | ✅ Création, calculs |
| Paiements | ✅ Enregistrement, reçus |
| Calculs | ✅ Reste à payer, alertes |

### ✅ Maquettes

| Composant | Tests |
|-----------|-------|
| Maquettes institutionnelles | ✅ CRUD, publication |
| UE | ✅ Ajout à maquette |
| ECUE | ✅ Ajout à UE |
| Maquettes campus | ✅ Adaptation, activation |
| Assignation enseignants | ✅ ECUE ↔ Enseignant |

### ✅ Core

| Composant | Tests |
|-----------|-------|
| Campus | ✅ CRUD |
| Années académiques | ✅ CRUD |
| Salles | ✅ Types, capacités |

---

## FIXTURES DISPONIBLES

### Fixtures de base (`conftest.py`)

```python
# Client API
api_client          # Client non authentifié
auth_client         # Factory pour authentifier

# Utilisateurs par rôle
user_dg             # DG
user_directeur      # Directeur d'établissement
user_scolarite      # Scolarité
user_enseignant     # Enseignant
user_etudiant       # Étudiant
user_parent         # Parent

# Clients authentifiés
client_dg           # Client auth DG
client_directeur    # Client auth Directeur
client_scolarite    # Client auth Scolarité
client_enseignant   # Client auth Enseignant
client_etudiant     # Client auth Étudiant
client_parent       # Client auth Parent

# Utilitaires
auth_headers        # Headers JWT pour un utilisateur
```

### Utilisation des fixtures

```python
def test_example(client_dg, user_etudiant):
    # client_dg est un APIClient authentifié en tant que DG
    # user_etudiant est un utilisateur étudiant créé en DB
    
    response = client_dg.get(reverse('utilisateur-list'))
    assert response.status_code == 200
```

---

## FACTORIES

### UtilisateurFactory et dérivées (`apps/users/factories.py`)

```python
from apps.users.factories import (
    UtilisateurFactory,  # Utilisateur de base
    DGFactory,           # Directeur Général
    DirecteurFactory,    # Directeur d'établissement
    ScolariteFactory,    # Agent de scolarité
    EnseignantFactory,   # Enseignant
    EtudiantFactory,     # Étudiant
    ParentFactory        # Parent
)

# Créer un utilisateur de test
dg = DGFactory()
etudiant = EtudiantFactory()
enseignant = EnseignantFactory(grade='Professeur')

# Créer plusieurs utilisateurs
directeurs = DirecteurFactory.create_batch(5)
```

### Attributs des factories

| Factory | Attributs spécifiques |
|---------|----------------------|
| `DGFactory` | role='DG', matricule='DG-...' |
| `DirecteurFactory` | role='DIRECTEUR', matricule='DIR-...' |
| `ScolariteFactory` | role='SCOLARITE', matricule='SCO-...' |
| `EnseignantFactory` | role='ENSEIGNANT', grade, specialite |
| `EtudiantFactory` | role='ETUDIANT', matricule='ETU-...' |
| `ParentFactory` | role='PARENT', matricule='PAR-...' |

---

## MARQUEURS (MARKERS) DISPONIBLES

| Marqueur | Description | Utilisation |
|----------|-------------|-------------|
| `@pytest.mark.unit` | Tests unitaires rapides | Sans DB ou transactions |
| `@pytest.mark.integration` | Tests avec DB | API, modèles |
| `@pytest.mark.api` | Tests d'API | Endpoints REST |
| `@pytest.mark.e2e` | Tests end-to-end | Workflows complets |
| `@pytest.mark.slow` | Tests lents | À éviter en CI rapide |
| `@pytest.mark.auth` | Tests d'authentification | Login, JWT, permissions |
| `@pytest.mark.users` | Tests utilisateurs | CRUD utilisateurs |
| `@pytest.mark.notes` | Tests notes | Saisie, validation |
| `@pytest.mark.finance` | Tests finance | Paiements, grilles |
| `@pytest.mark.django_db` | Accès DB Django | Requis pour la plupart des tests |

---

## COMMANDES UTILES

### Développement local

```bash
# Lancer un test spécifique
pytest apps/users/tests.py::TestAuthAPI::test_login_success -v

# Lancer avec debugger en cas d'échec
pytest --pdb

# Lancer avec warnings
pytest -W error

# Lancer en parallèle (nécessite pytest-xdist)
pytest -n auto
```

### Rapports de couverture

```bash
# Rapport HTML
coverage html
open htmlcov/index.html

# Rapport terminal
coverage report

# Effacer les données de couverture
coverage erase
```

---

## INTÉGRATION CI/CD

### Exemple GitHub Actions

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      mysql:
        image: mysql:8.0
        env:
          MYSQL_ROOT_PASSWORD: root
          MYSQL_DATABASE: uist2its_test
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Set up Python
      uses: actions/setup-python@v4
      with:
        python-version: '3.11'
    
    - name: Install dependencies
      run: |
        pip install -r requirements.txt
    
    - name: Run tests
      run: |
        pytest -m "not slow" --cov=apps --cov-report=xml
    
    - name: Upload coverage
      uses: codecov/codecov-action@v3
```

---

## BONNES PRATIQUES

### 1. Nommage des tests

```python
# ✅ Bon
def test_creation_utilisateur_avec_role_etudiant():
def test_login_echec_mot_de_passe_incorrect():

# ❌ À éviter
def test1():
def test_user():
```

### 2. Structure des tests

```python
@pytest.mark.integration
@pytest.mark.django_db
class TestNotesAPI:
    """Tests d'intégration des endpoints de notes."""
    
    def setup_method(self):
        """Préparation des données pour chaque test."""
        self.etudiant = EtudiantFactory()
        self.enseignant = EnseignantFactory()
    
    def test_saisie_note_reussie(self, client_enseignant):
        """Test la saisie réussie d'une note."""
        # Arrange
        url = reverse('note-list')
        data = {...}
        
        # Act
        response = client_enseignant.post(url, data, format='json')
        
        # Assert
        assert response.status_code == status.HTTP_201_CREATED
```

### 3. Isolation des tests

```python
# ✅ Utiliser les factories pour des données fraîches
def test_example():
    etudiant = EtudiantFactory()  # Nouvel étudiant à chaque test
    
# ✅ Utiliser pytest.mark.django_db pour la transaction
@pytest.mark.django_db
def test_db_access():
    ...
```

---

## DÉPANNAGE

### Problème: "Database access not allowed"

**Solution:** Ajouter `@pytest.mark.django_db`

```python
@pytest.mark.django_db
def test_example():
    ...
```

### Problème: "Fixture not found"

**Solution:** Vérifier que le fichier est bien nommé et dans le bon dossier

```bash
# Vérifier que conftest.py est présent
ls backend/conftest.py
```

### Problème: Tests lents

**Solution:** Utiliser `--reuse-db` et exclure les tests lents

```bash
pytest --reuse-db -m "not slow"
```

---

## STATISTIQUES DE TESTS

| Module | Tests Unitaires | Tests Intégration | Tests E2E | Total |
|--------|-----------------|-------------------|-----------|-------|
| Users | 12 | 18 | - | 30 |
| Notes | 4 | 12 | 1 | 17 |
| Finance | 6 | 10 | - | 16 |
| Maquettes | 4 | 14 | - | 18 |
| Core | 4 | 8 | - | 12 |
| **Total** | **30** | **62** | **2** | **94** |

---

**Document version 1.0 - Campus UIST Testing Guide**
