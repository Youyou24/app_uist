# APIS BACKEND ET ÉCRANS FRONTEND - CAMPUS UIST

**Document de référence des URLs backend et des écrans frontend à créer**
**Date**: Avril 2026 | Version 1.0

---

avec ce document la creation de tout les ecrans fontends seront tres simple . tout le backend est operationnel . 

## SOMMAIRE

1. [URLs Backend API](#1-urls-backend-api)
2. [Écrans à Créer par Module](#2-écrans-à-créer-par-module)
3. [Matrice Acteurs ↔ Écrans](#3-matrice-acteurs--écrans)

---

## 1. URLS BACKEND API

### 1.1 AUTHENTIFICATION ET UTILISATEURS - `/api/v1/auth/`

| URL | Méthodes | Description Fonctionnelle | Acteurs Concernés |
|-----|----------|---------------------------|-------------------|
| `/auth/login/` | POST | Connexion utilisateur avec JWT | Tous |
| `/auth/token/refresh/` | POST | Rafraîchissement du token JWT | Tous |
| `/auth/logout/` | POST | Déconnexion et invalidation du token | Tous |
| `/auth/check/` | GET | Vérification de la validité du token | Tous |
| `/auth/me/` | GET, PATCH, DELETE | Profil de l'utilisateur connecté | Tous |
| `/auth/roles/` | GET | Liste des rôles disponibles | DG |
| `/auth/users/` | GET, POST | Liste et création des utilisateurs | DG, Directeur |
| `/auth/users/{id}/` | GET, PATCH, DELETE | Détail, modification et suppression d'un utilisateur | DG, Directeur |
| `/auth/users/{id}/toggle-active/` | POST | Activation/désactivation d'un compte | DG, Directeur |
| `/auth/users/change-password/` | POST | Changement de mot de passe | Tous |
| `/auth/users/statistics/` | GET | Statistiques globales des utilisateurs | DG |
| `/auth/etudiants/` | GET, POST | Liste et création des profils étudiants | DG, Directeur, Scolarité |
| `/auth/etudiants/{id}/` | GET, PATCH, DELETE | Détail et modification d'un profil étudiant | DG, Directeur, Scolarité |
| `/auth/etudiants/search/` | GET | Recherche d'étudiant (min 3 caractères) | Scolarité, Enseignant |
| `/auth/enseignants/` | GET, POST | Liste et création des enseignants | DG, Directeur |
| `/auth/enseignants/{id}/` | GET, PATCH, DELETE | Détail et modification d'un enseignant | DG, Directeur |
| `/auth/enseignants/supprimer/` | POST | Suppression d'un enseignant avec désassignation des ECUE | DG, Directeur |
| `/auth/liens-parents/` | GET, POST | Gestion des liens parent-étudiant | DG, Scolarité, Parent |
| `/auth/liens-parents/{id}/` | DELETE | Suppression d'un lien parent-étudiant | DG, Scolarité |
| `/auth/parrainages/` | GET, POST | Gestion des parrainages entre étudiants | DG, Scolarité |
| `/auth/parrainages/attribuer-auto/` | POST | Attribution automatique des parrains | DG |

### 1.2 ACADÉMIQUE (FILIÈRES ET NIVEAUX) - `/api/v1/academic/`

| URL | Méthodes | Description Fonctionnelle | Acteurs Concernés |
|-----|----------|---------------------------|-------------------|
| `/academic/filieres/` | GET, POST | Liste et création des filières | DG |
| `/academic/filieres/{id}/` | GET, PATCH, DELETE | Détail, modification et suppression d'une filière | DG |
| `/academic/filieres/{id}/etudiants/` | GET | Liste des étudiants actifs d'une filière | DG, Directeur, Scolarité |
| `/academic/filieres/stats-effectifs/` | GET | Statistiques des effectifs par filière | DG |
| `/academic/niveaux/` | GET, POST | Liste et création des niveaux d'étude | DG |
| `/academic/niveaux/{id}/` | GET, PATCH, DELETE | Détail, modification et suppression d'un niveau | DG |

### 1.3 MAQUETTES PÉDAGOGIQUES - `/api/v1/maquettes/`

| URL | Méthodes | Description Fonctionnelle | Acteurs Concernés |
|-----|----------|---------------------------|-------------------|
| `/maquettes/institutionnelles/` | GET, POST | Liste et création des maquettes institutionnelles | DG |
| `/maquettes/institutionnelles/{id}/` | GET, PATCH, DELETE | Détail et modification d'une maquette | DG |
| `/maquettes/institutionnelles/{id}/publier/` | POST | Publication d'une maquette | DG |
| `/maquettes/institutionnelles/{id}/archiver/` | POST | Archivage d'une maquette | DG |
| `/maquettes/institutionnelles/{id}/ues/` | GET, POST | Liste et ajout des UE à une maquette | DG |
| `/maquettes/institutionnelles/{id}/ues/{ue_id}/` | PATCH, DELETE | Modification et suppression d'une UE | DG |
| `/maquettes/institutionnelles/{id}/ues/{ue_id}/ecues/` | GET, POST | Liste et ajout des ECUE à une UE | DG |
| `/maquettes/institutionnelles/{id}/ues/{ue_id}/ecues/{ecue_id}/` | PATCH, DELETE | Modification et suppression d'un ECUE | DG |
| `/maquettes/campus/` | GET, POST | Liste et création des maquettes campus | Directeur |
| `/maquettes/campus/{id}/` | GET, PATCH, DELETE | Détail et modification d'une maquette campus | Directeur |
| `/maquettes/campus/{id}/activer/` | POST | Activation d'une maquette campus | Directeur |
| `/maquettes/campus/{id}/assigner-enseignant/` | POST | Assignation d'un enseignant à un ECUE | Directeur |
| `/maquettes/campus/ecues_disponibles/` | GET | Liste des ECUEs disponibles pour emploi du temps | Directeur, Enseignant, Scolarité |

### 1.4 NOTES - `/api/v1/notes/`

| URL | Méthodes | Description Fonctionnelle | Acteurs Concernés |
|-----|----------|---------------------------|-------------------|
| `/notes/` | GET, POST | Liste et création des notes | Enseignant, Scolarité, Directeur |
| `/notes/{id}/` | GET, PATCH | Détail et modification d'une note | Enseignant, Scolarité, Directeur |
| `/notes/saisie-bulk/` | POST | Saisie en masse des notes pour un ECUE | Enseignant, Scolarité |
| `/notes/soumettre-ecue/` | POST | Soumission des notes pour validation | Enseignant |
| `/notes/valider-ecue/` | POST | Validation de toutes les notes d'un ECUE | Directeur |
| `/notes/{id}/valider/` | POST | Validation d'une note individuelle | Directeur |
| `/notes/{id}/rejeter/` | POST | Rejet d'une note avec commentaire | Directeur |
| `/notes/mes-notes/` | GET | Notes de l'étudiant connecté | Étudiant |
| `/notes/notes-enfant/` | GET | Notes des enfants liés | Parent |

### 1.5 CRÉDITS ET INSCRIPTIONS - `/api/v1/credits/`

| URL | Méthodes | Description Fonctionnelle | Acteurs Concernés |
|-----|----------|---------------------------|-------------------|
| `/credits/dossiers/` | GET, POST | Liste et création des dossiers académiques | DG, Scolarité |
| `/credits/dossiers/{id}/` | GET | Détail d'un dossier académique | DG, Scolarité, Étudiant, Parent |
| `/credits/dossiers/mon-dossier/` | GET | Dossier académique de l'étudiant connecté | Étudiant |
| `/credits/dossiers/{id}/bilan/` | GET | Calcul temps réel des crédits et décision | DG, Scolarité, Étudiant |
| `/credits/dossiers/{id}/cloturer/` | POST | Clôture du dossier et capitalisation des crédits | Scolarité |
| `/credits/capitalises/` | GET | Liste des crédits capitalisés | Étudiant, Parent |
| `/credits/dettes/` | GET | Liste des dettes pédagogiques | Étudiant, Parent |
| `/credits/inscriptions/` | GET, POST | Liste et création des inscriptions | Scolarité |
| `/credits/inscriptions/inscrire-etudiant/` | POST | Inscription complète avec création du dossier | Scolarité |
| `/credits/fiches/` | GET, POST | Liste et création des fiches d'inscription | Scolarité |
| `/credits/fiches/{id}/valider/` | POST | Validation d'une fiche d'inscription | Scolarité |
| `/credits/fiches/{id}/refuser/` | POST | Refus d'une fiche d'inscription | Scolarité |

### 1.6 FINANCES - `/api/v1/finance/`

| URL | Méthodes | Description Fonctionnelle | Acteurs Concernés |
|-----|----------|---------------------------|-------------------|
| `/finance/frais/` | GET, POST | Liste et création des grilles tarifaires | DG |
| `/finance/frais/{id}/` | GET, PATCH, DELETE | Détail et modification d'une grille | DG |
| `/finance/dossiers/` | GET, POST | Liste et création des dossiers financiers | Scolarité |
| `/finance/dossiers/{id}/` | GET | Détail d'un dossier financier | Scolarité, Étudiant, Parent |
| `/finance/dossiers/{id}/exonerer/` | POST | Exonération d'un étudiant des frais | DG, Directeur |
| `/finance/dossiers/impayes/` | GET | Liste des impayés supérieurs à 35% | DG, Directeur, Scolarité |
| `/finance/paiements/` | GET, POST | Liste et enregistrement des paiements | Scolarité |
| `/finance/paiements/{id}/` | GET | Détail d'un paiement | Scolarité, Étudiant, Parent |
| `/finance/paiements/{id}/telecharger-recu/` | GET | Téléchargement du reçu de paiement | Étudiant, Parent |

### 1.7 REPORTING (BULLETINS ET PV) - `/api/v1/reporting/`

| URL | Méthodes | Description Fonctionnelle | Acteurs Concernés |
|-----|----------|---------------------------|-------------------|
| `/reporting/bulletins/` | GET, POST | Liste et génération des bulletins | Scolarité |
| `/reporting/bulletins/{id}/` | GET | Détail d'un bulletin | Scolarité, Directeur |
| `/reporting/bulletins/generer-semestre/` | POST | Génération des bulletins d'un semestre | Scolarité |
| `/reporting/bulletins/{id}/publier/` | POST | Publication des bulletins | Scolarité, Directeur |
| `/reporting/bulletins/{id}/telecharger/` | GET | Téléchargement du bulletin PDF | Étudiant, Parent, Scolarité |
| `/reporting/bulletins/mes-bulletins/` | GET | Bulletins de l'étudiant connecté | Étudiant |
| `/reporting/bulletins/bulletins-enfants/` | GET | Bulletins des enfants liés | Parent |
| `/reporting/bulletins/export-csv/` | GET | Export CSV des bulletins | DG, Scolarité |
| `/reporting/pv-jury/` | GET, POST | Liste et création des PV de jury | Scolarité |
| `/reporting/pv-jury/{id}/` | GET | Détail d'un PV de jury | Scolarité, Directeur |
| `/reporting/pv-jury/{id}/valider/` | POST | Validation d'un PV de jury | Directeur |
| `/reporting/pv-jury/{id}/publier/` | POST | Publication d'un PV de jury | Directeur |
| `/reporting/pv-jury/export-pdf/` | GET | Export PDF du PV | DG, Scolarité, Directeur |

### 1.8 EMPLOI DU TEMPS - `/api/v1/scheduling/`

| URL | Méthodes | Description Fonctionnelle | Acteurs Concernés |
|-----|----------|---------------------------|-------------------|
| `/scheduling/edt/` | GET, POST | Liste et création des créneaux d'emploi du temps | Directeur, Scolarité |
| `/scheduling/edt/{id}/` | GET, PATCH, DELETE | Détail et modification d'un créneau | Directeur, Scolarité |
| `/scheduling/edt/verifier-conflits/` | POST | Vérification des conflits avant création | Directeur, Scolarité |
| `/scheduling/edt/soumettre/` | POST | Soumission de l'emploi du temps pour validation | Directeur |
| `/scheduling/edt/valider-dg/` | POST | Validation de l'emploi du temps par le DG | DG |
| `/scheduling/edt/publier/` | POST | Publication de l'emploi du temps | DG |
| `/scheduling/edt/publier-par-filiere/` | POST | Publication par filière | DG |
| `/scheduling/edt/stats-statut/` | GET | Statistiques par statut | Directeur, DG |
| `/scheduling/edt/avec-indisponibilites/` | GET | Emploi du temps avec indisponibilités | Étudiant, Enseignant |
| `/scheduling/edt/mon-edt/` | GET | Emploi du temps de l'étudiant connecté | Étudiant |
| `/scheduling/edt/edt-enseignant/` | GET | Emploi du temps de l'enseignant connecté | Enseignant |
| `/scheduling/disponibilites/` | GET, POST | Liste et création des disponibilités enseignants | Enseignant |
| `/scheduling/disponibilites/{id}/` | DELETE | Suppression d'une disponibilité | Enseignant |

### 1.9 BIBLIOTHÈQUE DOCUMENTAIRE - `/api/v1/library/`

| URL | Méthodes | Description Fonctionnelle | Acteurs Concernés |
|-----|----------|---------------------------|-------------------|
| `/library/documents/` | GET, POST | Liste et upload des documents | DG, Directeur, Scolarité |
| `/library/documents/{id}/` | GET, PATCH, DELETE | Détail et modification d'un document | DG, Directeur, Scolarité |
| `/library/documents/{id}/publier/` | POST | Publication d'un document | DG, Directeur |
| `/library/documents/{id}/depublier/` | POST | Dépublication d'un document | DG, Directeur |
| `/library/documents/{id}/telecharger/` | POST | Téléchargement d'un document | Tous |

### 1.10 NOTIFICATIONS - `/api/v1/notifications/`

| URL | Méthodes | Description Fonctionnelle | Acteurs Concernés |
|-----|----------|---------------------------|-------------------|
| `/notifications/` | GET | Liste des notifications de l'utilisateur | Tous |
| `/notifications/non-lues/` | GET | Compteur de notifications non lues | Tous |
| `/notifications/{id}/marquer-lu/` | POST | Marquer une notification comme lue | Tous |
| `/notifications/marquer-tout-lu/` | POST | Marquer toutes les notifications comme lues | Tous |

### 1.11 AUDIT ET TRAÇABILITÉ - `/api/v1/audit/`

| URL | Méthodes | Description Fonctionnelle | Acteurs Concernés |
|-----|----------|---------------------------|-------------------|
| `/audit/logs/` | GET | Liste des logs d'audit | DG |
| `/audit/logs/{id}/` | GET | Détail d'une entrée d'audit | DG |
| `/audit/logs/export/` | GET | Export des logs | DG |

### 1.12 INFRASTRUCTURE (CORE) - `/api/v1/core/`

| URL | Méthodes | Description Fonctionnelle | Acteurs Concernés |
|-----|----------|---------------------------|-------------------|
| `/core/campus/` | GET, POST | Liste et création des campus | DG |
| `/core/campus/{id}/` | GET, PATCH, DELETE | Détail et modification d'un campus | DG |
| `/core/annees-academiques/` | GET, POST | Liste et création des années académiques | DG |
| `/core/annees-academiques/{id}/` | GET, PATCH, DELETE | Détail et modification d'une année | DG |
| `/core/salles/` | GET, POST | Liste et création des salles | DG, Directeur |
| `/core/salles/{id}/` | GET, PATCH, DELETE | Détail et modification d'une salle | DG, Directeur |
| `/core/salles/disponibilites/` | GET | Disponibilités des salles | Tous |

---

## 2. ÉCRANS À CRÉER PAR MODULE

### 2.1 AUTHENTIFICATION ET PROFILS

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Login** | Page de connexion avec identifiant et mot de passe | Tous | `/auth/login/`, `/auth/token/refresh/` |
| **Mon Profil** | Consultation et modification du profil utilisateur connecté | Tous | `/auth/me/`, `/auth/users/change-password/` |
| **Déconnexion** | Bouton de déconnexion accessible depuis le menu | Tous | `/auth/logout/` |

### 2.2 GESTION DES UTILISATEURS (DG ET DIRECTEUR)

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Liste des Utilisateurs** | Tableau avec recherche, filtres et pagination des utilisateurs | DG, Directeur | `/auth/users/`, `/auth/roles/` |
| **Création d'Utilisateur** | Formulaire de création avec choix du rôle | DG, Directeur | `/auth/users/`, `/auth/enseignants/`, `/auth/etudiants/` |
| **Détail Utilisateur** | Fiche détaillée avec historique et actions | DG, Directeur | `/auth/users/{id}/`, `/auth/users/{id}/toggle-active/` |
| **Gestion des Enseignants** | Liste des enseignants avec assignation aux ECUE | DG, Directeur | `/auth/enseignants/`, `/auth/enseignants/supprimer/` |
| **Gestion des Étudiants** | Liste des étudiants avec recherche avancée | DG, Directeur, Scolarité | `/auth/etudiants/`, `/auth/etudiants/search/` |
| **Liens Parents-Étudiants** | Gestion des associations parent-enfant | DG, Scolarité | `/auth/liens-parents/` |
| **Parrainage Étudiants** | Attribution et gestion des parrains | DG, Scolarité | `/auth/parrainages/`, `/auth/parrainages/attribuer-auto/` |

### 2.3 GESTION ACADÉMIQUE (FILIÈRES ET NIVEAUX) - DG

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Liste des Filières** | Tableau des filières avec statistiques | DG | `/academic/filieres/`, `/academic/filieres/stats-effectifs/` |
| **Création de Filière** | Formulaire avec objectifs pédagogiques et débouchés | DG | `/academic/filieres/` |
| **Détail Filière** | Fiche complète avec niveaux associés et campus | DG | `/academic/filieres/{id}/`, `/academic/filieres/{id}/etudiants/` |
| **Gestion des Niveaux** | Configuration des niveaux d'étude | DG | `/academic/niveaux/` |

### 2.4 MAQUETTES PÉDAGOGIQUES

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Maquettes Institutionnelles** | Liste des maquettes DG avec statuts | DG | `/maquettes/institutionnelles/`, `/maquettes/institutionnelles/{id}/publier/`, `/maquettes/institutionnelles/{id}/archiver/` |
| **Édition de Maquette** | Interface complète UE/ECUE avec drag-drop | DG | `/maquettes/institutionnelles/{id}/ues/`, `/maquettes/institutionnelles/{id}/ues/{ue_id}/ecues/` |
| **Maquettes Campus** | Adaptation des maquettes pour chaque campus | Directeur | `/maquettes/campus/`, `/maquettes/campus/{id}/activer/` |
| **Assignation des Enseignants** | Attribution des enseignants aux ECUE du campus | Directeur | `/maquettes/campus/{id}/assigner-enseignant/`, `/auth/enseignants/` |

### 2.5 GESTION DES NOTES

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Saisie des Notes (Enseignant)** | Interface de saisie par ECUE avec validation | Enseignant | `/notes/`, `/notes/saisie-bulk/`, `/notes/soumettre-ecue/` |
| **Saisie des Notes (Scolarité)** | Saisie et modification des notes avant validation | Scolarité | `/notes/`, `/notes/saisie-bulk/` |
| **Validation des Notes** | Tableau de validation avec rejet et commentaires | Directeur | `/notes/`, `/notes/valider-ecue/`, `/notes/{id}/valider/`, `/notes/{id}/rejeter/` |
| **Mes Notes (Étudiant)** | Consultation des notes publiées | Étudiant | `/notes/mes-notes/` |
| **Notes de Mon Enfant (Parent)** | Vue des notes des enfants liés | Parent | `/notes/notes-enfant/` |

### 2.6 CRÉDITS ET DOSSIERS ACADÉMIQUES

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Dossiers Académiques** | Liste des dossiers avec filtres et recherche | DG, Scolarité | `/credits/dossiers/` |
| **Détail Dossier Étudiant** | Fiche complète avec historique des crédits | DG, Scolarité, Étudiant, Parent | `/credits/dossiers/{id}/`, `/credits/dossiers/{id}/bilan/` |
| **Mon Dossier Académique** | Vue étudiant de son propre dossier | Étudiant | `/credits/dossiers/mon-dossier/`, `/credits/capitalises/`, `/credits/dettes/` |
| **Capitalisation des Crédits** | Interface de clôture et capitalisation | Scolarité | `/credits/dossiers/{id}/cloturer/` |

### 2.7 INSCRIPTIONS

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Inscriptions Étudiants** | Processus complet d'inscription | Scolarité | `/credits/inscriptions/`, `/credits/inscriptions/inscrire-etudiant/` |
| **Fiches d'Inscription** | Gestion des fiches avec validation/refus | Scolarité | `/credits/fiches/`, `/credits/fiches/{id}/valider/`, `/credits/fiches/{id}/refuser/` |
| **Nouvelle Inscription** | Wizard d'inscription pas à pas | Scolarité | `/auth/etudiants/`, `/credits/dossiers/`, `/finance/dossiers/` |

### 2.8 FINANCES

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Grilles Tarifaires** | Configuration des frais de scolarité | DG | `/finance/frais/` |
| **Dossiers Financiers** | Liste des dossiers avec indicateurs de solvabilité | Scolarité | `/finance/dossiers/`, `/finance/dossiers/impayes/` |
| **Détail Dossier Financier** | Historique des paiements et reste à payer | Scolarité, Étudiant, Parent | `/finance/dossiers/{id}/` |
| **Enregistrement de Paiement** | Formulaire de paiement avec génération de reçu | Scolarité | `/finance/paiements/` |
| **Mon Dossier Financier** | Vue étudiant de ses paiements | Étudiant | `/finance/dossiers/`, `/finance/paiements/` |
| **Finances de Mon Enfant** | Vue parent des finances | Parent | `/finance/dossiers/`, `/finance/paiements/` |
| **Téléchargement des Reçus** | Liste et téléchargement des reçus | Étudiant, Parent | `/finance/paiements/{id}/telecharger-recu/` |

### 2.9 REPORTING ET BULLETINS

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Génération des Bulletins** | Interface de génération par semestre | Scolarité | `/reporting/bulletins/`, `/reporting/bulletins/generer-semestre/` |
| **Validation et Publication** | Workflow de validation des bulletins | Directeur | `/reporting/bulletins/{id}/publier/` |
| **Consultation des Bulletins** | Liste des bulletins avec recherche | Scolarité, Directeur | `/reporting/bulletins/` |
| **Mon Bulletin** | Vue étudiant de ses bulletins | Étudiant | `/reporting/bulletins/mes-bulletins/`, `/reporting/bulletins/{id}/telecharger/` |
| **Bulletins de Mon Enfant** | Vue parent des bulletins | Parent | `/reporting/bulletins/bulletins-enfants/` |
| **PV de Jury** | Création et gestion des PV | Scolarité | `/reporting/pv-jury/` |
| **Validation PV** | Validation et publication des PV | Directeur | `/reporting/pv-jury/{id}/valider/`, `/reporting/pv-jury/{id}/publier/` |
| **Export des PV** | Téléchargement des PV en PDF | DG, Scolarité, Directeur | `/reporting/pv-jury/export-pdf/` |

### 2.10 EMPLOI DU TEMPS

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Édition de l'EDT** | Interface calendrier avec drag-drop | Directeur, Scolarité | `/scheduling/edt/`, `/scheduling/edt/verifier-conflits/` |
| **Soumission EDT** | Bouton de soumission pour validation | Directeur | `/scheduling/edt/soumettre/` |
| **Validation EDT par le DG** | Interface de validation avec aperçu | DG | `/scheduling/edt/valider-dg/`, `/scheduling/edt/publier/`, `/scheduling/edt/publier-par-filiere/` |
| **Mon EDT (Étudiant)** | Vue calendrier de l'emploi du temps | Étudiant | `/scheduling/edt/mon-edt/` |
| **Mon EDT (Enseignant)** | Vue calendrier des cours de l'enseignant | Enseignant | `/scheduling/edt/edt-enseignant/` |
| **Disponibilités Enseignant** | Déclaration des disponibilités | Enseignant | `/scheduling/disponibilites/` |
| **Disponibilités des Salles** | Consultation des salles disponibles | Tous | `/core/salles/disponibilites/` |

### 2.11 BIBLIOTHÈQUE DOCUMENTAIRE

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Liste des Documents** | Bibliothèque avec catégories et recherche | Tous | `/library/documents/` |
| **Upload de Documents** | Interface d'upload avec métadonnées | DG, Directeur, Scolarité | `/library/documents/` |
| **Gestion des Documents** | Publication/dépublication et suppression | DG, Directeur | `/library/documents/{id}/publier/`, `/library/documents/{id}/depublier/` |
| **Téléchargement** | Bouton de téléchargement avec compteur | Tous | `/library/documents/{id}/telecharger/` |

### 2.12 NOTIFICATIONS

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Centre de Notifications** | Liste des notifications avec marquage lu/non lu | Tous | `/notifications/`, `/notifications/{id}/marquer-lu/`, `/notifications/marquer-tout-lu/` |
| **Compteur Notifications** | Indicateur en temps réel dans le header | Tous | `/notifications/non-lues/` |

### 2.13 AUDIT ET ADMINISTRATION (DG)

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Logs d'Audit** | Journal des actions avec filtres | DG | `/audit/logs/` |
| **Export des Logs** | Téléchargement des logs | DG | `/audit/logs/export/` |

### 2.14 INFRASTRUCTURE ET CAMPUS (DG)

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Gestion des Campus** | Liste et configuration des campus | DG | `/core/campus/` |
| **Gestion des Années Académiques** | Configuration des années universitaires | DG | `/core/annees-academiques/` |
| **Gestion des Salles** | Inventaire des salles par campus | DG, Directeur | `/core/salles/` |

### 2.15 TABLEAUX DE BORD

| Écran | Description | Acteur | APIs Utilisées |
|-------|-------------|--------|----------------|
| **Dashboard DG** | Vue globale avec statistiques et alertes | DG | `/auth/users/statistics/`, `/finance/dossiers/impayes/`, `/audit/logs/` |
| **Dashboard Directeur** | Vue campus avec KPIs | Directeur | `/maquettes/campus/`, `/scheduling/edt/stats-statut/` |
| **Dashboard Scolarité** | Vue opérationnelle quotidienne | Scolarité | `/credits/inscriptions/`, `/finance/dossiers/impayes/`, `/reporting/bulletins/` |
| **Dashboard Enseignant** | Vue des cours et notes à saisir | Enseignant | `/scheduling/edt/edt-enseignant/`, `/notes/` |
| **Dashboard Étudiant** | Vue personnelle avec accès rapides | Étudiant | `/credits/dossiers/mon-dossier/`, `/reporting/bulletins/mes-bulletins/`, `/notes/mes-notes/` |
| **Espace Parent** | Vue consolidée des enfants liés | Parent | `/auth/liens-parents/`, `/notes/notes-enfant/`, `/reporting/bulletins/bulletins-enfants/`, `/finance/dossiers/` |

---

## 3. MATRICE ACTEURS ↔ ÉCRANS

| Écran | DG | Directeur | Scolarité | Enseignant | Étudiant | Parent |
|-------|:--:|:---------:|:---------:|:----------:|:--------:|:------:|
| **Login** | X | X | X | X | X | X |
| **Mon Profil** | X | X | X | X | X | X |
| **Dashboard** | X | X | X | X | X | X |
| **Liste Utilisateurs** | X | X | - | - | - | - |
| **Gestion Enseignants** | X | X | - | - | - | - |
| **Gestion Étudiants** | X | X | X | - | - | - |
| **Liens Parents-Étudiants** | X | - | X | - | - | - |
| **Parrainage** | X | - | X | - | - | - |
| **Filières** | X | - | - | - | - | - |
| **Maquettes Institutionnelles** | X | - | - | - | - | - |
| **Maquettes Campus** | - | X | - | - | - | - |
| **Assignation Enseignants** | - | X | - | - | - | - |
| **Saisie Notes** | - | - | X | X | - | - |
| **Validation Notes** | - | X | - | - | - | - |
| **Mes Notes** | - | - | - | - | X | - |
| **Notes Enfant** | - | - | - | - | - | X |
| **Dossiers Académiques** | X | - | X | - | - | - |
| **Mon Dossier** | - | - | - | - | X | - |
| **Inscriptions** | - | - | X | - | - | - |
| **Fiches d'Inscription** | - | - | X | - | - | - |
| **Grilles Tarifaires** | X | - | - | - | - | - |
| **Dossiers Financiers** | - | - | X | - | - | - |
| **Mon Dossier Financier** | - | - | - | - | X | X |
| **Enregistrement Paiement** | - | - | X | - | - | - |
| **Bulletins (Génération)** | - | - | X | - | - | - |
| **Bulletins (Validation)** | - | X | - | - | - | - |
| **Mon Bulletin** | - | - | - | - | X | - |
| **Bulletins Enfant** | - | - | - | - | - | X |
| **PV de Jury** | - | - | X | - | - | - |
| **Validation PV** | - | X | - | - | - | - |
| **Édition EDT** | - | X | X | - | - | - |
| **Validation EDT** | X | - | - | - | - | - |
| **Mon EDT** | - | - | - | - | X | X |
| **Disponibilités** | - | - | - | X | - | - |
| **Disponibilités Salles** | X | X | X | X | X | X |
| **Bibliothèque** | X | X | X | X | X | X |
| **Centre de Notifications** | X | X | X | X | X | X |
| **Logs d'Audit** | X | - | - | - | - | - |
| **Gestion Campus** | X | - | - | - | - | - |
| **Gestion Salles** | X | X | - | - | - | - |
| **Espace Parent** | - | - | - | - | - | X |

---

## LÉGENDE

- **X** : Accès autorisé
- **-** : Accès non autorisé

---

*Document généré automatiquement à partir de l'analyse du backend Campus UIST*
