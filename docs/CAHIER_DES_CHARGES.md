# CAHIER DES CHARGES - CAMPUS UIST

## VERSION 1.0 - 2026

---

## 1. PRESENTATION DU PROJET

### 1.1 Contexte
Le Campus UIST est un etablissement d'enseignement superieur qui necessite un systeme de gestion universitaire complet pour gerer ses operations quotidiennes.

### 1.2 Objectifs
- Digitaliser la gestion administrative
- Automatiser les processus académiques
- Faciliter la communication entre acteurs
- Securiser les donnees sensibles

### 1.3 Portee du projet
Le systeme couvre l'ensemble des activites du campus : gestion des etudiants, enseignants, notes, finances, scolarite et reporting.

---

## 2. ACTEURS DU SYSTEME

### 2.1 Directeur General (DG)
**Responsabilites :**
- Vision globale de tous les campus
- Validation des decisions strategiques
- Consultation des rapports financiers
- Gestion des filieres institutionnelles
- Publication des maquettes pedagogiques

**Actions autorisees :**
- Creer/modifier des filieres
- Creer des maquettes institutionnelles
- Consulter tous les rapports
- Voir les statistiques globales
- Gerer les utilisateurs

### 2.2 Directeur d'Etablissement
**Responsabilites :**
- Gestion d'un campus specifique
- Supervision des enseignants
- Validation des notes
- Gestion des salles et emplois du temps

**Actions autorisees :**
- Valider les notes des etudiants
- Generer les bulletins
- Consulter les statistiques de son campus
- Gerer les disponibilites des salles

### 2.3 Scolarite
**Responsabilites :**
- Gestion des inscriptions
- Suivi des dossiers etudiants
- Edition des attestations
- Gestion des notes et bulletins

**Actions autorisees :**
- Saisir les notes
- Generer les PV de jury
- Consulter les dossiers académiques
- Editer les documents officiels

### 2.4 Enseignant
**Responsabilites :**
- Enseignement et evaluation
- Saisie des notes
- Suivi des etudiants

**Actions autorisees :**
- Saisir les notes de ses ECUE
- Voir ses emplois du temps
- Consulter la liste de ses etudiants

### 2.5 Etudiant
**Responsabilites :**
- Consultation de ses informations
- Suivi de ses notes et credits
- Paiement des frais

**Actions autorisees :**
- Voir ses notes publiees
- Consulter son dossier financier
- Telecharger son bulletin
- Voir son emploi du temps

### 2.6 Parent
**Responsabilites :**
- Suivi de la scolarite de son enfant
- Consultation des notes et bulletins

**Actions autorisees :**
- Voir les notes de son enfant
- Consulter les bulletins
- Recevoir les notifications

---

## 3. FONCTIONNALITES PRINCIPALES

### 3.1 Gestion des Utilisateurs

#### Creation de compte
- **DG** : Cree par Super Admin
- **Directeur** : Cree par le DG
- **Scolarite** : Creee par le DG ou Directeur
- **Enseignant** : Cree par le DG ou Directeur
- **Etudiant** : Cree lors de l'inscription
- **Parent** : Cree par liaison avec l'etudiant

#### Profils utilisateurs
Chaque utilisateur possede :
- Identifiant unique (matricule)
- Photo de profil
- Coordonnees (email, telephone)
- Informations personnelles
- Role et permissions

### 3.2 Gestion Academique

#### Filières
**Attributs :**
- Code unique (ex: DAWM)
- Nom complet
- Grade (LICENCE, MASTER, BTS)
- Objectifs pedagogiques
- Debouches professionnels
- Niveaux associes (L1, L2, L3, etc.)
- Campus concernes

**Workflow :**
1. Le DG cree la filiere
2. Il associe les niveaux disponibles
3. Il assigne les campus

#### Maquettes Institutionnelles
**Attributs :**
- Code unique
- Nom
- Filiere associee
- Niveau (L1, L2, etc.)
- Version
- Statut (BROUILLON, PUBLIEE, ARCHIVEE)
- Unites d'Enseignement (UE)
- Elements Constitutifs (ECUE)

**Workflow :**
1. Le DG cree la maquette en brouillon
2. Il ajoute les UE et ECUE
3. Il valide et publie la maquette
4. Les directeurs peuvent l'adapter a leur campus

#### Unites d'Enseignement (UE)
**Attributs :**
- Code UE
- Intitule
- Semestre (1 ou 2)
- Credits ECTS
- Coefficient
- Caractere (obligatoire/facultatif)
- ECUE associes

#### Elements Constitutifs (ECUE)
**Attributs :**
- Code ECUE
- Intitule
- Credits
- Heures (CM, TD, TP)
- Enseignant responsable

### 3.3 Gestion des Notes

#### Saisie des Notes
**Roles :**
- Enseignant : Saisie des notes de ses ECUE
- Scolarite : Saisie et modification avant validation

**Etats d'une note :**
1. **SAISIE** : Note en cours de saisie
2. **VALIDEE** : Note validee par le directeur
3. **PUBLIEE** : Note visible par l'etudiant

#### Workflow de validation
1. Enseignant saisit les notes
2. Scolarite verifie et soumet
3. Directeur valide
4. Systeme publie automatiquement

#### Calcul des moyennes
- Moyenne UE = Somme(Note ECUE × Coefficient) / Somme Coefficients
- Moyenne Semestre = Somme(Moyenne UE × Credits) / Somme Credits
- Moyenne Annuelle = (Moyenne S1 + Moyenne S2) / 2

### 3.4 Gestion des Credits

#### Systeme ECTS
- Credits par semestre : 30 ECTS
- Credits annuels : 60 ECTS

#### Validation d'annee
- **Admis** : Moyenne >= 10 et tous les credits obtenus
- **Ajourné** : Moyenne < 10 ou credits insuffisants
- **Autorise a passer avec dettes** : Moyenne >= 10 mais credits manquants

#### Dossier Académique
- Historique des credits
- Semestres valides
- Dettes eventuelles
- Decision de jury

### 3.5 Gestion Financiere

#### Frais de Scolarite
**Types :**
- Inscription : X FCFA
- Scolarite semestrielle : X FCFA
- Frais annexes : X FCFA

#### Paiements
**Modes :**
- Espece
- Virement
- Mobile Money
- Carte bancaire

**Workflow :**
1. Scolarite enregistre le paiement
2. Comptabilite valide
3. Systeme emet un recu
4. Etudiant peut telecharger son recu

#### Dossier Financier
- Historique des paiements
- Reste a payer
- Echeances
- Penalites de retard

### 3.6 Reporting et Bulletins

#### Generation des Bulletins
**Types :**
- Bulletin semestriel
- Bulletin annuel
- Releve de notes

**Contenu :**
- Identite de l'etudiant
- Filiere et niveau
- Notes par UE et ECUE
- Credits obtenus
- Moyennes et mentions
- Decision du jury

#### PV de Jury
**Types :**
- Semestriel
- D'admissibilite
- D'admission
- Derogatoire

**Processus :**
1. Scolarite genere le PV
2. Directeur valide
3. Systeme archive le document

### 3.7 Emploi du Temps

#### Gestion des Salles
**Types de salles :**
- Amphitheatre
- Salle de TD
- Laboratoire informatique
- Laboratoire scientifique
- Salle d'examen

#### Disponibilites
- Enseignants indiquent leurs disponibilites
- Systeme suggere les creneaux optimaux 
- Scolarite valide l'emploi du temps

#### Consultation
- Etudiants : Emploi de leur classe
- Enseignants : Leurs cours
- Tous : Disponibilite des salles

---

## 4. CONTRAINTES TECHNIQUES

### 4.1 Architecture
- **Backend** : Django REST Framework (Python)
- **Frontend** : React + TypeScript
- **Base de donnees** : MySQL
- **Authentification** : JWT (JSON Web Tokens)
- **Real-time** : WebSocket (Channels)

### 4.2 Securite
- Authentification forte
- Autorisation basee sur les roles (RBAC)
- Chiffrement des donnees sensibles
- Journalisation des actions (audit trail)
- Protection contre les attaques courantes

### 4.3 Performances
- Temps de reponse < 2 secondes
- Support de 500 utilisateurs simultanes
- Sauvegardes automatiques quotidiennes
- Archivage des donnees historiques

### 4.4 Accessibilite
- Interface responsive (mobile, tablette, desktop)
- Compatible Chrome, Firefox, Safari, Edge
- Temps d'apprentissage < 30 minutes

---

## 5. LIVRABLES

### 5.1 Code Source
- Backend complet avec documentation
- Frontend complet avec documentation
- Scripts de deploiement
- Fichiers de configuration

### 5.2 Documentation
- Cahier des charges (ce document)
- Manuel d'installation
- Guide utilisateur par role
- Documentation technique API
- Guide de deploiement

### 5.3 Formation
- Session de formation DG/Directeur (4h)
- Session de formation Scolarite (4h)
- Session de formation Enseignant (2h)
- Support post-formation (1 mois)

---

## 6. PLANNING

### Phase 1 : Mise en place (2 semaines)
- Installation et configuration
- Import des donnees initiales
- Tests de base

### Phase 2 : Formation (1 semaine)
- Formation des administrateurs
- Formation des utilisateurs finaux
- Ajustements selon retours

### Phase 3 : Deploiement (1 semaine)
- Mise en production
- Support utilisateur
- Corrections de bugs eventuels

---

## 7. MAINTENANCE ET SUPPORT

### 7.1 Support Niveau 1
- Hotline utilisateur
- Resolution des problemes courants
- Reinitialisation des mots de passe

### 7.2 Maintenance corrective
- Corrections de bugs
- Duree de reponse : 48h
- Duree de resolution : selon criticite

### 7.3 Maintenance evolutive
- Ajout de fonctionnalites
- Adaptations demandees
- Planification sur devis

---

## 8. ANNEXES

### Annexe A : Glossaire
- **ECUE** : Element Constitutif d'Unite d'Enseignement
- **ECTS** : European Credit Transfer System
- **PV** : Proces-Verbal
- **RBAC** : Role-Based Access Control
