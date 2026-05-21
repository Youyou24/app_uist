# DOCUMENTATION COMPLETE API - CAMPUS UIST
## Backend - Toutes les Fonctionnalites
## Date : 27 Avril 2026

---

## TABLE DES MATIERES

1. [Acces Documentation](#acces-documentation)
2. [Applications et Modules](#applications-et-modules)
3. [Descriptions des Fonctionnalites](#descriptions-des-fonctionnalites)
4. [Authentification](#1-authentification---users)
5. [Utilisateurs et Parrainage](#1-utilisateurs)
6. [Core (Campus, Annees)](#2-core)
7. [Academic (Filieres, Niveaux)](#3-academic)
8. [Maquettes](#4-maquettes)
9. [Notes](#5-notes)
10. [Credits](#6-credits)
11. [Finance](#7-finance)
12. [Reporting (Bulletins, PV)](#8-reporting)
13. [Scheduling (EDT)](#9-scheduling)
14. [Library](#10-library)
15. [Notifications](#11-notifications)
16. [Audit](#12-audit)

---

## ACCES DOCUMENTATION

### URLs Disponibles

| URL | Description |
|-----|-------------|
| `http://127.0.0.1:8000/api/docs/` | **Swagger UI** (Interface interactive) |
| `http://127.0.0.1:8000/api/docs/swagger/` | Swagger UI (alternatif) |
| `http://127.0.0.1:8000/api/docs/redoc/` | ReDoc (documentation plus lisible) |
| `http://127.0.0.1:8000/api/schema/` | Schema OpenAPI (JSON) |

### Comment Utiliser Swagger UI

1. Ouvrez : `http://127.0.0.1:8000/api/docs/`
2. Cliquez sur **"Authorize"** (en haut a droite)
3. Entrez votre token JWT : `Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...`
4. Testez les endpoints directement dans l interface

---

## APPLICATIONS ET MODULES

| Application | Nb Modeles | Nb Endpoints | Statut | Description |
|-------------|------------|--------------|--------|-------------|
| **users** | 3 | 15+ | ✅ COMPLET | Auth, profils, parrainage |
| **core** | 5 | 10+ | ✅ COMPLET | Campus, annees, salles |
| **academic** | 2 | 8+ | ✅ COMPLET | Filieres, niveaux |
| **maquettes** | 6 | 12+ | ✅ COMPLET | Maquettes UE/ECUE |
| **notes** | 1 | 8+ | ✅ COMPLET | Gestion des notes |
| **credits** | 4 | 10+ | ✅ COMPLET | Credits, inscriptions |
| **finance** | 3 | 10+ | ✅ COMPLET | Paiements, frais |
| **reporting** | 2 | 15+ | ✅ COMPLET | Bulletins, PV jury |
| **scheduling** | 3 | 8+ | ✅ COMPLET | EDT, disponibilites |
| **library** | 1 | 6+ | ✅ COMPLET | Documents |
| **notifications** | 1 | 6+ | ✅ COMPLET | Notifications |
| **audit** | 1 | 5+ | ✅ COMPLET | Logs audit |

**TOTAL : 48+ endpoints operationnels**

---

## DESCRIPTIONS DES FONCTIONNALITES

---

## 1. AUTHENTIFICATION - USERS

### Description
Gestion de l authentification JWT, des profils utilisateurs et du systeme de parrainage.

### Modeles
- **Utilisateur** : Comptes avec 10 roles differents
- **EtudiantProfile** : Informations supplementaires etudiants
- **Parrainage** : Lien entre etudiants parrains et filleuls

### Endpoints Principaux

| Endpoint | Methode | Description | Permission |
|----------|---------|-------------|------------|
| `/api/v1/auth/login/` | POST | Connexion JWT - retourne access + refresh token | Public |
| `/api/v1/auth/token/refresh/` | POST | Rafraichir le token d acces | Public |
| `/api/v1/auth/register/` | POST | Inscription (si autorise) | Variable |
| `/api/v1/auth/me/` | GET | Profil de l utilisateur connecte | Authentifie |
| `/api/v1/auth/users/` | GET | Liste tous les utilisateurs | DG/Directeur |
| `/api/v1/auth/users/{id}/` | GET/PUT/PATCH | CRUD utilisateur | DG/Directeur |
| `/api/v1/auth/etudiants/` | GET | Liste des etudiants avec profil | Scolarite/Directeur |
| `/api/v1/auth/parrainages/` | GET/POST | Gestion des parrainages | Scolarite |
| `/api/v1/auth/parrainages/attribuer-auto/` | POST | Attribution automatique parrainage | Scolarite |
| `/api/v1/auth/change-password/` | POST | Changer son mot de passe | Authentifie |

### Workflow Authentification
```
1. Login (POST /login/) → Recoit access_token + refresh_token
2. Utiliser access_token dans header : "Authorization: Bearer TOKEN"
3. Si expire, rafraichir (POST /token/refresh/)
4. Deconnexion → Supprimer les tokens cote client
```

---

## 2. CORE

### Description
Gestion des entites de base : campus, annees academiques, salles, departements.

### Modeles
- **Campus** : Sites physiques (Plateau, Yopougon, Bouake)
- **AnneeAcademique** : Annees scolaires avec dates de debut/fin
- **Salle** : Salles de cours par campus
- **Departement** : Departements par campus

### Endpoints Principaux

| Endpoint | Methode | Description | Permission |
|----------|---------|-------------|------------|
| `/api/v1/core/campus/` | GET/POST | Liste / Creer campus | DG |
| `/api/v1/core/campus/{id}/` | GET/PUT/PATCH/DELETE | CRUD campus | DG |
| `/api/v1/core/annees-academiques/` | GET/POST | Annees scolaires | DG |
| `/api/v1/core/annees-academiques/activate/` | POST | Activer une annee | DG |
| `/api/v1/core/salles/` | GET/POST | Salles de cours | Directeur/Scolarite |
| `/api/v1/core/departements/` | GET/POST | Departements | DG |

---

## 3. ACADEMIC

### Description
Gestion des filieres et niveaux d etude.

### Modeles
- **Filiere** : DAWM, RGL, DRT, GEC, BTS-INFO
- **NiveauEtude** : L1, L2, L3, M1, M2, BTS1, BTS2

### Endpoints Principaux

| Endpoint | Methode | Description | Permission |
|----------|---------|-------------|------------|
| `/api/v1/academic/filieres/` | GET/POST | Liste / Creer filieres | DG |
| `/api/v1/academic/filieres/{id}/` | GET/PUT/PATCH | Modifier filiere | DG |
| `/api/v1/academic/filieres/{id}/etudiants/` | GET | Etudiants par filiere | Directeur |
| `/api/v1/academic/filieres/stats-effectifs/` | GET | Stats effectifs DG | DG |
| `/api/v1/academic/niveaux/` | GET/POST | Niveaux d etude | DG |
| `/api/v1/academic/niveaux/{id}/` | GET/PUT/PATCH | Modifier niveau | DG |

---

## 4. MAQUETTES

### Description
Gestion des maquettes pedagogiques institutionnelles (DG) et campus (Directeur).

### Modeles
- **MaquetteInstitutionnelle** : Maquette modele creee par le DG
- **UEMaquette** : Unites d enseignement (UE)
- **ECUEMaquette** : Elements constitutifs d UE (ECUE)
- **MaquetteCampus** : Adaptation campus d une maquette institutionnelle
- **UE** : UE dans une maquette campus
- **ECUE** : ECUE dans une maquette campus

### Endpoints Principaux - DG

| Endpoint | Methode | Description | Permission |
|----------|---------|-------------|------------|
| `/api/v1/maquettes/institutionnelles/` | GET/POST | Liste / Creer maquette | DG |
| `/api/v1/maquettes/institutionnelles/{id}/` | GET/PATCH | Detail / Modifier | DG |
| `/api/v1/maquettes/institutionnelles/{id}/ues/` | GET/POST | Liste / Ajouter UE | DG |
| `/api/v1/maquettes/institutionnelles/{id}/ues/{ue_id}/` | PATCH/DELETE | Modifier / Supprimer UE | DG |
| `/api/v1/maquettes/institutionnelles/{id}/ues/{ue_id}/ecues/` | GET/POST | ECUEs d une UE | DG |
| `/api/v1/maquettes/institutionnelles/{id}/publier/` | POST | Publier maquette (fige) | DG |
| `/api/v1/maquettes/institutionnelles/{id}/archiver/` | POST | Archiver maquette | DG |

### Endpoints Principaux - Directeur

| Endpoint | Methode | Description | Permission |
|----------|---------|-------------|------------|
| `/api/v1/maquettes/campus/` | GET/POST | Liste / Creer maquette campus | Directeur |
| `/api/v1/maquettes/campus/{id}/` | GET/PATCH | Detail maquette campus | Directeur |
| `/api/v1/maquettes/campus/{id}/activer/` | POST | Activer maquette | Directeur |
| `/api/v1/maquettes/campus/{id}/assigner-enseignant/` | POST | Assigner enseignant ECUE | Directeur |

### Workflow Maquettes
```
1. DG cree maquette institutionnelle (BROUILLON)
2. DG ajoute UE et ECUE (verifie 30 credits/semestre)
3. DG publie maquette (PUBLIEE - figee)
4. Directeur adapte au campus (Maquette Campus - BROUILLON)
5. Directeur active maquette (ACTIVE - etudiants peuvent s inscrire)
```

---

## 5. NOTES

### Description
Saisie, soumission et validation des notes avec calcul automatique des credits.

### Modeles
- **Note** : Note d un etudiant pour un ECUE (avec statut BROUILLON/SOUMISE/VALIDEE/PUBLIEE)

### Statuts Notes
- **BROUILLON** : Saisie en cours (Enseignant/Scolarite)
- **SOUMISE** : Soumise pour validation (Enseignant/Scolarite)
- **VALIDEE** : Validee par le Directeur (calcul credits)
- **PUBLIEE** : Visible par etudiants/parents

### Endpoints Principaux

| Endpoint | Methode | Description | Permission |
|----------|---------|-------------|------------|
| `/api/v1/notes/` | GET | Liste des notes (filtrees par role) | Authentifie |
| `/api/v1/notes/` | POST | Saisir une note | Enseignant/Scolarite |
| `/api/v1/notes/saisie-bulk/` | POST | Saisie en masse (plusieurs notes) | Enseignant/Scolarite |
| `/api/v1/notes/soumettre-ecue/` | POST | Soumettre ECUE pour validation | Enseignant/Scolarite |
| `/api/v1/notes/valider-ecue/` | POST | Valider ECUE (calcul credits) | Directeur |
| `/api/v1/notes/publier-ecue/` | POST | Publier ECUE (visible etudiants) | Directeur/Scolarite |

### Workflow Notes
```
1. Enseignant/Scolarite saisit notes (BROUILLON)
2. Enseignant/Scolarite soumet ECUE (SOUMISE)
3. Directeur valide (VALIDEE - calcul credits automatique)
4. Directeur/Scolarite publie (PUBLIEE - visible etudiants)
```

---

## 6. CREDITS

### Description
Gestion des credits ECTS, inscriptions et dossiers academiques.

### Modeles
- **DossierAcademique** : Dossier par etudiant et maquette
- **CreditCapitalise** : Credits valides (note >= 10)
- **DettePedagogique** : ECUE echouees (note < 10)
- **Inscription** : Inscription d un etudiant a une maquette

### Endpoints Principaux

| Endpoint | Methode | Description | Permission |
|----------|---------|-------------|------------|
| `/api/v1/credits/dossiers/` | GET/POST | Liste / Creer dossier | Scolarite |
| `/api/v1/credits/dossiers/mon-dossier/` | GET | Mon dossier (etudiant) | Etudiant |
| `/api/v1/credits/dossiers/{id}/bilan/` | GET | Bilan credits | Scolarite/Etudiant |
| `/api/v1/credits/dossiers/{id}/cloturer/` | POST | Cloturer dossier | Scolarite |
| `/api/v1/credits/inscriptions/` | GET | Liste inscriptions | Scolarite |
| `/api/v1/credits/inscriptions/inscrire-etudiant/` | POST | Inscrire etudiant | Scolarite |
| `/api/v1/credits/credits-capitalises/` | GET | Credits valides | Scolarite |
| `/api/v1/credits/dettes-pedagogiques/` | GET | ECUE echouees | Scolarite |

### Regles Credits
- **Note >= 10** : Credits capitalises
- **Note < 10** : Dette pedagogique (a rattraper)
- **Min 30 credits/semestre** pour valider l annee (norme CAMES)

---

## 7. FINANCE

### Description
Gestion des frais de scolarite, paiements et recus.

### Modeles
- **Frais** : Frais par filiere et niveau
- **Paiement** : Paiements effectues
- **Recu** : Recus de paiement

### Endpoints Principaux

| Endpoint | Methode | Description | Permission |
|----------|---------|-------------|------------|
| `/api/v1/finance/frais/` | GET/POST | Liste / Definir frais | Comptabilite |
| `/api/v1/finance/paiements/` | GET/POST | Liste / Enregistrer paiement | Comptabilite |
| `/api/v1/finance/paiements/{id}/valider/` | POST | Valider paiement | Comptabilite |
| `/api/v1/finance/dossiers/` | GET | Dossiers financiers etudiants | Comptabilite |
| `/api/v1/finance/dossiers/impayes/` | GET | Liste impayes | Comptabilite |
| `/api/v1/finance/dossiers/{id}/exonerer/` | POST | Exonerer frais | DG |
| `/api/v1/finance/recus/` | GET | Recus de paiement | Comptabilite |
| `/api/v1/finance/mes-paiements/` | GET | Mes paiements (etudiant) | Etudiant |

### Workflow Paiement
```
1. Definir frais par filiere/niveau
2. Etudiant fait inscription → Dossier financier cree
3. Etudiant paie (ou est exonere)
4. Paiement valide par comptabilite
5. Recu genere
6. Inscription confirmee
```

---

## 8. REPORTING (BULLETINS ET PV JURY)

### Description
Generation des bulletins semestriels et des PV de jury.

### Modeles
- **Bulletin** : Bulletin semestriel par etudiant
- **PVJury** : Proces-verbal de jury par maquette et semestre

### Statuts Bulletin
- **BROUILLON** : Initial
- **GENERE** : Genere par Scolarite
- **VALIDEE_DIR** : Valide par Directeur
- **PUBLIE** : Visible etudiants
- **ARCHIVE** : Archive

### Endpoints Bulletins

| Endpoint | Methode | Description | Permission |
|----------|---------|-------------|------------|
| `/api/v1/reporting/bulletins/` | GET | Liste bulletins (filtre par role) | Authentifie |
| `/api/v1/reporting/bulletins/generer-semestre/` | POST | Generer bulletins semestre | Scolarite |
| `/api/v1/reporting/bulletins/{id}/valider/` | POST | Valider bulletin | Directeur |
| `/api/v1/reporting/bulletins/{id}/publier/` | POST | Publier bulletin | Scolarite |
| `/api/v1/reporting/bulletins/{id}/telecharger/` | GET | Telecharger PDF | Authentifie |
| `/api/v1/reporting/bulletins/export-csv/` | GET | Export CSV | Scolarite |
| `/api/v1/reporting/bulletins/suivi-notes/` | GET | Suivi notes par campus | Scolarite |
| `/api/v1/reporting/bulletins/archiver/` | POST | Archiver bulletins | Scolarite |

### Endpoints PV Jury

| Endpoint | Methode | Description | Permission |
|----------|---------|-------------|------------|
| `/api/v1/reporting/pv-jury/` | GET | Liste PV jury | Authentifie |
| `/api/v1/reporting/pv-jury/generer/` | POST | Generer PV (stats auto) | Scolarite |
| `/api/v1/reporting/pv-jury/{id}/signer/` | POST | Signer PV | Directeur |
| `/api/v1/reporting/pv-jury/export-pdf/` | GET | Export PDF (WeasyPrint) | Scolarite |
| `/api/v1/reporting/pv-jury/archiver/` | POST | Archiver PV | Scolarite |

### Workflow Bulletins
```
1. Fin semestre → Notes toutes validees
2. Scolarite genere bulletins (GENERE)
3. Directeur valide bulletins (VALIDEE_DIR)
4. Scolarite publie (PUBLIE - visible etudiants)
5. Scolarite genere PV Jury avec stats
```

---

## 9. SCHEDULING (EMPLOI DU TEMPS)

### Description
Gestion des emplois du temps et des disponibilites enseignants.

### Modeles
- **CoursEmploiDuTemps** : Seances de cours planifiees
- **DisponibiliteEnseignant** : Disponibilites des enseignants
- **ConflitHoraire** : Conflits detectes dans l EDT

### Endpoints Principaux

| Endpoint | Methode | Description | Permission |
|----------|---------|-------------|------------|
| `/api/v1/scheduling/edt/` | GET/POST | Liste / Creer EDT | Scolarite/Directeur |
| `/api/v1/scheduling/edt/generer/` | POST | Generer EDT automatique | Scolarite/Directeur |
| `/api/v1/scheduling/edt/{id}/conflits/` | GET | Voir conflits | Scolarite/Directeur |
| `/api/v1/scheduling/disponibilites/` | GET/POST | Disponibilites enseignants | Enseignant |
| `/api/v1/scheduling/mon-edt/` | GET | Mon EDT (etudiant/enseignant) | Authentifie |

---

## 10. LIBRARY (BIBLIOTHEQUE)

### Description
Gestion des documents pedagogiques partages.

### Modeles
- **Document** : Fichiers PDF, videos, etc.

### Endpoints Principaux

| Endpoint | Methode | Description | Permission |
|----------|---------|-------------|------------|
| `/api/v1/library/documents/` | GET/POST | Liste / Ajouter document | Enseignant |
| `/api/v1/library/documents/{id}/` | GET | Telecharger document | Authentifie |
| `/api/v1/library/documents/{id}/payer/` | POST | Payer document (si payant) | Etudiant |
| `/api/v1/library/mes-documents/` | GET | Mes documents achetes | Etudiant |

---

## 11. NOTIFICATIONS

### Description
Systeme de notifications internes et push.

### Modeles
- **Notification** : Messages pour les utilisateurs

### Endpoints Principaux

| Endpoint | Methode | Description | Permission |
|----------|---------|-------------|------------|
| `/api/v1/notifications/` | GET | Mes notifications | Authentifie |
| `/api/v1/notifications/{id}/marquer-lu/` | POST | Marquer comme lu | Authentifie |
| `/api/v1/notifications/marquer-tout-lu/` | POST | Tout marquer lu | Authentifie |
| `/api/v1/notifications/register-push/` | POST | Enregistrer token push | Authentifie |

---

## 12. AUDIT

### Description
Logs de toutes les actions importantes pour tracabilite.

### Modeles
- **LogAudit** : Historique des actions

### Endpoints Principaux

| Endpoint | Methode | Description | Permission |
|----------|---------|-------------|------------|
| `/api/v1/audit/logs/` | GET | Liste des logs | DG/Super Admin |
| `/api/v1/audit/logs/export/` | GET | Exporter logs | DG/Super Admin |
| `/api/v1/audit/stats/` | GET | Statistiques audit | DG |

---

## ROLES ET PERMISSIONS

### Matrice des Permissions

| Endpoint | Super Admin | DG | Directeur | Scolarite | Comptabilite | Enseignant | Etudiant | Parent |
|----------|:-----------:|:--:|:---------:|:---------:|:------------:|:----------:|:--------:|:------:|
| **Users** | CRUD | CRUD | CRUD campus | Lecture | Lecture | Lecture | Lecture Perso | Lecture Perso |
| **Core** | CRUD | CRUD | Lecture | Lecture | Lecture | - | - | - |
| **Academic** | CRUD | CRUD | Lecture | Lecture | - | - | - | - |
| **Maquettes** | - | CRUD Inst. | CRUD Campus | - | - | - | - | - |
| **Notes** | - | - | Validation | Saisie | - | Saisie ECUE | Lecture Perso | Lecture Perso |
| **Credits** | - | - | - | CRUD | - | - | Lecture Perso | Lecture Perso |
| **Finance** | - | - | - | - | CRUD | - | Lecture Perso | - |
| **Reporting** | - | - | Validation | CRUD | - | - | Lecture Perso | Lecture Perso |
| **Scheduling** | - | - | CRUD | CRUD | - | Disponibilites | Lecture Perso | - |
| **Library** | - | - | - | - | - | CRUD | Lecture/Achat | - |
| **Notifications** | - | - | - | - | - | - | Reception | Reception |
| **Audit** | CRUD | Lecture | - | - | - | - | - | - |

---

## EXEMPLES DE REQUETES

### 1. Connexion
```bash
curl -X POST http://127.0.0.1:8000/api/v1/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"dg.konan","password":"Admin1234!"}'
```

### 2. Liste des maquettes (avec token)
```bash
curl -X GET http://127.0.0.1:8000/api/v1/maquettes/institutionnelles/ \
  -H "Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
```

### 3. Creer une maquette
```bash
curl -X POST http://127.0.0.1:8000/api/v1/maquettes/institutionnelles/ \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "nom": "DAWM L1 2025-2026",
    "filiere_by_code": "DAWM",
    "niveau_by_code": "L1",
    "grade": "LICENCE"
  }'
```

---

## STATISTIQUES BACKEND

| Metrique | Valeur |
|----------|--------|
| **Applications** | 12 |
| **Modeles** | 31 |
| **Endpoints** | 48+ |
| **Actions** | 15+ |
| **Permissions** | 7 roles |
| **Tables DB** | 48 |

---

## CONTACT ET SUPPORT

### Technologies Utilisees
- **Backend** : Django 5.2 + Django REST Framework
- **Auth** : JWT (SimpleJWT)
- **Documentation** : drf-spectacular (OpenAPI 3)
- **Base de donnees** : MySQL
- **Frontend** : React 18 + TypeScript + TailwindCSS

---

**Document version** : 1.0
**Date** : 27 Avril 2026
**Status** : Backend operationnel et complet
