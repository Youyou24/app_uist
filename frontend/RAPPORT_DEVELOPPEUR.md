# RAPPORT POUR NOUVEAU DEVELOPPEUR
## Campus UIST - Systeme de Gestion Universitaire
## Version 1.0 - 27 Avril 2026
## Ekast orsini
---

## 1. PRESENTATION DU SYSTEME

**Campus UIST** est une plateforme de gestion universitaire developpee pour l'Universite Internationale des Sciences et Technologies (UIST) en Cote d'Ivoire.

### 1.1 Objectifs
- Gerer les etudiants, enseignants et personnel administratif
- Automatiser la gestion des notes et des bulletins
- Suivre les inscriptions et les paiements
- Administrer les maquettes pedagogiques (UE/ECUE)
- Generer les bulletins et PV de jury selon les normes CAMES

### 1.2 Contexte
- 3 campus : Plateau (Abidjan), Yopougon (Abidjan), Bouake
- 5 filieres : DAWM, RGL, DRT, GEC, BTS-INFO
- 7 niveaux : L1, L2, L3, M1, M2, BTS1, BTS2
- 10 roles utilisateurs avec permissions differenciees

---

## 2. ARCHITECTURE TECHNIQUE

### 2.1 Stack Backend
- **Framework** : Django 5.2 (Python 3.11+)
- **API** : Django REST Framework
- **Authentification** : JWT (djangorestframework-simplejwt)
- **Base de donnees** : MySQL
- **Documentation API** : drf-spectacular (Swagger/OpenAPI)

### 2.2 Stack Frontend
- **Framework** : React 18 (TypeScript)
- **Build Tool** : Vite
- **Gestion etat** : React Query (TanStack Query)
- **Routage** : React Router
- **Styling** : Tailwind CSS
- **Notifications** : react-hot-toast

### 2.3 Structure des dossiers
```
campus-uist-2its/
├── backend/
│   ├── apps/
│   │   ├── users/          - Authentification et profils
│   │   ├── core/           - Campus, annees academiques
│   │   ├── academic/       - Filieres, niveaux
│   │   ├── maquettes/      - Maquettes UE/ECUE
│   │   ├── notes/          - Saisie et validation notes
│   │   ├── credits/        - Inscriptions, credits
│   │   ├── finance/        - Paiements, frais
│   │   ├── reporting/      - Bulletins, PV jury
│   │   ├── scheduling/       - EDT, disponibilites
│   │   └── library/        - Documents pedagogiques
│   ├── config/             - Configuration Django
│   └── manage.py
├── frontend/
│   ├── src/pages/          - Pages par role
│   │   ├── dg/             - Dashboard DG
│   │   ├── directeur/      - Dashboard Directeur
│   │   ├── scolarite/      - Dashboard Scolarite
│   │   ├── enseignant/     - Dashboard Enseignant
│   │   ├── etudiant/       - Dashboard Etudiant
│   │   └── parent/         - Dashboard Parent
│   ├── components/         - Composants reutilisables
│   ├── services/           - Appels API
│   ├── stores/             - Etat global
│   └── router/             - Configuration routes
└── docs/                   - Documentation
```

---

## 3. ROLES ET PERMISSIONS

### 3.1 Table des roles
| Role | Code | Permissions principales |
|------|------|------------------------|
| Super Admin | SUPER_ADMIN | Infrastructure technique, acces complet |
| DG | DG | Multi-campus, maquettes institutionnelles, rapports |
| Directeur | DIRECTEUR | Son campus complet, validation notes, bulletins |
| Scolarite | SCOLARITE | Inscriptions, saisie notes, generation bulletins |
| Comptabilite | COMPTABILITE | Paiements, frais, recus |
| Enseignant | ENSEIGNANT | Saisie notes de ses ECUE, disponibilites |
| Etudiant | ETUDIANT | Consultation notes, bulletins, EDT |
| Parent | PARENT | Donnees de ses enfants uniquement |

### 3.2 Permissions implementees
- **IsDG** : Acces multi-campus
- **IsDirecteur** : Acces campus + validation
- **IsScolarite** : Gestion inscriptions et notes
- **IsEnseignant** : Acces aux ECUE assignees
- **IsAdministratif** : Directeur ou Scolarite

---

## 4. WORKFLOWS METIER IMPLEMENTES

### 4.1 Workflow Notes (Complet)
```
Etape 1 : Enseignant/Scolarite saisit les notes
         Statut : BROUILLON
         
Etape 2 : Enseignant/Scolarite soumet l ECUE pour validation
         Endpoint : POST /notes/soumettre-ecue/
         Statut : SOUMISE
         
Etape 3 : Directeur valide les notes de l ECUE
         Endpoint : POST /notes/valider-ecue/
         Statut : VALIDEE
         
Etape 4 : Systeme recalcule automatiquement les credits
```

### 4.2 Workflow Maquettes
```
Etape 1 : DG cree la maquette institutionnelle
         Statut : BROUILLON
         
Etape 2 : DG ajoute les UE et ECUE (30 credits/semestre)
         
Etape 3 : DG publie la maquette
         Statut : PUBLIEE (figee, non modifiable)
         
Etape 4 : Directeur adapte au campus (maquette campus)
         
Etape 5 : Directeur active la maquette campus
         Statut : ACTIVE
         
Etape 6 : Scolarite inscrit les etudiants
```

### 4.3 Workflow Bulletins
```
Etape 1 : Scolarite genere les bulletins semestriels
         Endpoint : POST /reporting/bulletins/generer-semestre/
         
Etape 2 : Directeur consulte (lecture seule)
         
Etape 3 : Scolarite publie les bulletins
         Endpoint : POST /reporting/bulletins/{id}/publier/
         Statut : PUBLIE
         
Etape 4 : Etudiants/Parents consultent leurs bulletins
```

---

## 5. ENDPOINTS API PRINCIPAUX

### 5.1 Authentification
- POST /api/v1/auth/login/ - JWT Login
- POST /api/v1/auth/token/refresh/ - Refresh token
- GET /api/v1/auth/me/ - Profil utilisateur connecte

### 5.2 Maquettes (DG)
- GET /api/v1/maquettes/institutionnelles/ - Liste
- POST /api/v1/maquettes/institutionnelles/ - Creation
- PATCH /api/v1/maquettes/institutionnelles/{id}/ - Modification
- POST /api/v1/maquettes/institutionnelles/{id}/publier/ - Publication
- POST /api/v1/maquettes/institutionnelles/{id}/ues/ - Ajout UE
- POST /api/v1/maquettes/institutionnelles/{id}/ues/{ue_id}/ecues/ - Ajout ECUE

### 5.3 Notes
- GET /api/v1/notes/ - Liste des notes
- POST /api/v1/notes/saisie-bulk/ - Saisie en masse
- POST /api/v1/notes/soumettre-ecue/ - Soumission ECUE
- POST /api/v1/notes/valider-ecue/ - Validation ECUE (Directeur)

### 5.4 Bulletins
- GET /api/v1/reporting/bulletins/ - Liste
- POST /api/v1/reporting/bulletins/generer-semestre/ - Generation
- POST /api/v1/reporting/bulletins/{id}/publier/ - Publication
- GET /api/v1/reporting/bulletins/export-csv/ - Export CSV

---

## 6. CE QUI EST DEJA IMPLEMENTE

### 6.1 Backend - Fonctionnel
- Authentification JWT avec 10 roles
- CRUD complet maquettes institutionnelles
- Workflow notes (saisie, soumission, validation)
- Generation et publication bulletins
- Gestion des credits et inscriptions
- Gestion des paiements et recus
- API REST documentee (Swagger)

### 6.2 Frontend - Fonctionnel
- Landing page presentation UIST
- Login avec redirection selon role
- Dashboard DG (maquettes, filieres, utilisateurs)
- Dashboard Directeur (maquettes campus, validation notes)
- Dashboard Scolarite (inscriptions, bulletins)
- Dashboard Enseignant (saisie notes)
- Dashboard Etudiant (consultation notes, bulletins)
- Gestion des erreurs et etats de chargement

### 6.3 Base de donnees
- 48 tables creees
- Migrations toutes appliquees
- Donnees initiales chargees :
  - 3 campus
  - 5 filieres (DAWM, RGL, DRT, GEC, BTS-INFO)
  - 7 niveaux (L1, L2, L3, M1, M2, BTS1, BTS2)
  - 8 utilisateurs de test

### 6.4 Corrections recentes
- Erreur 400 maquette corrigee (niveau_by_code + filiere_by_code)
- Workflow notes pour Scolarite (peut soumettre)
- Export CSV bulletins ajoute
- Messages UI par role dans bulletins

---

## 7. CE QUI RESTE A FAIRE

### 7.1 Priorite Haute
1. **Tests automatises**
   - Tests unitaires backend (pytest)
   - Tests E2E frontend (Playwright/Cypress)
   - Tests des workflows critiques

2. **Configuration email production**
   - SMTP configure
   - Templates emails (inscription, paiement, bulletin)
   - Notifications automatiques

3. **Deploiement cloud**
   - Backend : Render ou Railway
   - Frontend : Vercel
   - Base de donnees : MySQL cloud

### 7.2 Priorite Moyenne
4. **Notifications temps reel**
   - WebSockets pour notifications instantanees
   - React Query cache invalidation

5. **Export PDF bulletins**
   - Integration WeasyPrint
   - Templates PDF conformes CAMES

6. **Module RH complet**
   - Gestion des contrats enseignants
   - Suivi des paiements salaires
   - Conges et absences

### 7.3 Priorite Basse
7. **App mobile**
   - React Native ou PWA
   - Consultation notes et bulletins

8. **Integration paiement mobile**
   - Wave, Orange Money, MTN Money
   - API CinetPay ou equivalent

9. **Dashboard analytics avance**
   - Graphiques de performance
   - Taux de reussite par filiere
   - Predictions de redoublement

---

## 8. COMPTE DE TEST

| Role | Username | Password | Usage |
|------|----------|----------|-------|
| DG | dg.konan | Admin1234! | Creation maquettes |
| Directeur | dir.abidjan | Admin1234! | Validation notes |
| Scolarite | scolarite.abj | Admin1234! | Inscriptions, bulletins |
| Comptabilite | compta.abj | Admin1234! | Paiements |
| Enseignant | ens.kone | Admin1234! | Saisie notes |
| Etudiant | kb_2026_dawm_0001 | Etudiant1234! | Consultation notes |
| Parent | parent.brou | Parent1234! | Suivi enfants |

---

## 9. PROCEDURE DEMARRAGE

### 9.1 Backend
```bash
cd campus-uist-2its/backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python reset_and_init.py --force
python manage.py runserver
```

### 9.2 Frontend
```bash
cd campus-uist-2its/frontend
npm install
npm run dev
```

### 9.3 Acces
- Frontend : http://localhost:5173/
- Backend API : http://127.0.0.1:8000/
- Admin Django : http://127.0.0.1:8000/admin/

---

## 10. DOCUMENTATION EXISTANTE

- README.md : Guide installation rapide
- GUIDE_UTILISATEUR.md : Mode d emploi par role
- CAHIER_DES_CHARGES.md : Specifications fonctionnelles
- DEPLOIEMENT.md : Guide mise en ligne
- CORRECTIONS_CHIRURGICALES_DG.md : Details corrections recentes

---

## 11. stack lien externe 

**Technologies utilisees :**
- Django : https://docs.djangoproject.com/
- DRF : https://www.django-rest-framework.org/
- React : https://react.dev/
- TanStack Query : https://tanstack.com/query/

---

**Version** : 1.0
**Date** : 27 Avril 2026
**Statut** : Operationnel et livre
