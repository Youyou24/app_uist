# CAS D'UTILISATION, SÉQUENCES ET ACTIVITÉS - UIST-2ITS
## Document final pré-déploiement — 26/04/2026 06:00 UTC+00

---

## 1. ARCHITECTURE RÔLES (10 rôles)

```
┌─────────────────────────────────────────────────────────────┐
│  SUPER_ADMIN  │ Infrastructure technique (pas de données métier) │
├─────────────────────────────────────────────────────────────┤
│  DG           │ Multi-campus lecture, validation maquettes globales │
├─────────────────────────────────────────────────────────────┤
│  DIRECTEUR    │ Son campus complet (scolarité, finances, bulletins) │
├─────────────────────────────────────────────────────────────┤
│  SCOLARITÉ    │ Inscriptions, notes, étudiants, fiches                │
├─────────────────────────────────────────────────────────────┤
│  COMPTABILITÉ │ Paiements, reçus, finances étudiants               │
├─────────────────────────────────────────────────────────────┤
│  COMMUNICATION│ Annonces, notifications générales                   │
├─────────────────────────────────────────────────────────────┤
│  RH           │ Enseignants, disponibilités                         │
├─────────────────────────────────────────────────────────────┤
│  ENSEIGNANT   │ Saisie notes, disponibilités, documents cours       │
├─────────────────────────────────────────────────────────────┤
│  ÉTUDIANT     │ Notes, EDT, crédits, bulletins, bibliothèque         │
├─────────────────────────────────────────────────────────────┤
│  PARENT       │ Notes enfants, bulletins, finances, EDT              │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. CAS D'UTILISATION PAR RÔLE

### 2.1 SCOLARITÉ — Inscrire un nouvel étudiant

**Acteurs:** Scolarité, Étudiant (futur), Système  
**Préconditions:** Année académique active, Filière existante, Grille frais validée

```
Séquence:
1. Scolarité crée compte utilisateur (ETUDIANT)
   → POST /api/v1/auth/users/
   → Système génère matricule auto (ex: KB-2026-DAWM-0001)

2. Scolarité crée Inscription
   → POST /api/v1/credits/inscriptions/
   → Système crée DossierAcademique lié

3. Scolarité crée FicheInscription (8 sections)
   → POST /api/v1/credits/fiches/
   → Système valide: nom, contact, tuteur, parcours, médical, docs

4. Scolarité valide la fiche
   → POST /api/v1/credits/fiches/{id}/valider/
   → Système: statut → VALIDEE, immuable

5. Si tuteur = PÈRE/MÈRE et a email → Scolarité crée compte PARENT
   → POST /api/v1/auth/users/ (role=PARENT)
   → POST /api/v1/auth/liens-parents/ (lie parent ↔ étudiant)

6. Attribution parrainage automatique (si L1/M1/BTS1)
   → POST /api/v1/auth/parrainages/attribuer-auto/
   → Système: cherche parrain L2+ même filière, max 5 filleuls

7. Notification envoyée à étudiant + parent
   → WebSocket /notifications/
```

**Règles métier:**
- ✅ Matricule unique et immuable
- ✅ Une fiche par inscription (OneToOne)
- ✅ Fiche VALIDEE = immuable (sauf commentaire_scolarite)
- ✅ Parrain niveau > filleul niveau
- ✅ Max 5 filleuls par parrain

---

### 2.2 DIRECTEUR — Publier un bulletin semestriel

**Acteurs:** Directeur, Enseignants (préalables), Système  
**Préconditions:** Notes toutes validées pour le semestre

```
Séquence:
1. Enseignants saisissent notes ECUE
   → POST /api/v1/notes/saisie-bulk/
   → Status: BROUILLON → SOUMISE

2. Enseignants soumettent ECUE pour validation
   → POST /api/v1/notes/soumettre-ecue/
   → Système vérifie: toutes les notes saisies

3. Directeur valide notes ECUE
   → POST /api/v1/notes/valider-ecue/
   → Système: statut → VALIDEE, recalcule crédits
   → Màj DossierAcademique automatique

4. Directeur génère bulletins batch
   → POST /api/v1/reporting/bulletins/generer-semestre/
   → Système: créer Bulletin pour chaque étudiant
   → Calcul moyenne, rang, mention, crédits
   → Génère PDF WeasyPrint
   → Status: BROUILLON → GENERE

5. Directeur publie bulletins
   → POST /api/v1/reporting/bulletins/{id}/publier/
   → Status: GENERE → PUBLIE
   → Notification envoyée: "Bulletin disponible"

6. Étudiants consultent bulletins
   → GET /api/v1/reporting/bulletins/mes-bulletins/
   → Uniquement statut=PUBLIE

7. Parents consultent bulletins enfants
   → GET /api/v1/reporting/bulletins/bulletins-enfants/
   → Filtré par LienParentEtudiant + PUBLIE
```

**Éléments non CRUDables (calculés par système):**
- ❌ Moyenne (calculée depuis notes)
- ❌ Rang (calculé par percentile)
- ❌ Mention (dérivée moyenne)
- ❌ Crédits acquis (calculés depuis ECUE ≥ 10)
- ❌ Fichier PDF (généré système)

---

### 2.3 ENSEIGNANT — Saisir notes

**Acteurs:** Enseignant, Système  
**Préconditions:** ECUE assignée, Maquette campus active

```
Séquence:
1. Enseignant consulte ses ECUE
   → GET /api/v1/maquettes/campus/{id}/ecues_disponibles/

2. Enseignant saisit notes en masse
   → POST /api/v1/notes/saisie-bulk/
   Body: { ecue_id, type_evaluation, coefficient, notes: [{etudiant_id, valeur}] }

3. Enseignant soumet ECUE pour validation
   → POST /api/v1/notes/soumettre-ecue/
   → Système: vérifie toutes notes saisies, statut → SOUMISE

4. Directeur valide
   → POST /api/v1/notes/valider-ecue/
   → Système: recalcule crédits, màj dossiers

5. Enseignant ne peut plus modifier
   → PUT/PATCH /api/v1/notes/{id}/ → 403 si VALIDEE
```

**Contraintes:**
- ✅ Note: 0.00 - 20.00
- ✅ Une note par (étudiant, ecue, type_evaluation)
- ✅ Types: DS1, DS2, EXAMEN, TP, RATTRAPAGE...

---

### 2.4 ÉTUDIANT — Consulter son parcours

**Acteurs:** Étudiant  
**Préconditions:** Inscription validée

```
Séquence:
1. Connexion JWT
   → POST /api/v1/auth/login/
   → Reçoit: access_token, refresh_token, user

2. Dashboard étudiant
   → GET /api/v1/auth/me/ (infos perso)
   → GET /api/v1/credits/dossiers/mon-dossier/ (crédits, moyennes)
   → GET /api/v1/notes/?etudiant={id} (notes validées)
   → GET /api/v1/scheduling/edt/?etudiant={id} (emploi du temps)
   → GET /api/v1/notifications/non-lues/ (alertes)

3. Voir bulletin publié
   → GET /api/v1/reporting/bulletins/mes-bulletins/
   → Télécharger PDF: GET /api/v1/reporting/bulletins/{id}/telecharger/

4. Voir parrain
   → GET /api/v1/auth/parrainages/?filleul={id}
```

---

### 2.5 PARENT — Suivre ses enfants

**Acteurs:** Parent  
**Préconditions:** LienParentEtudiant actif créé par scolarité

```
Séquence:
1. Connexion JWT (compte PARENT)

2. Liste enfants
   → GET /api/v1/auth/liens-parents/
   → Reçoit: enfants liés avec filière, niveau, photo

3. Sélectionner enfant → voir:
   a. Notes validées
      → GET /api/v1/notes/?etudiant={id}&statut=VALIDEE
   
   b. Crédits et décision
      → GET /api/v1/credits/dossiers/?etudiant={id}
   
   c. Emploi du temps
      → GET /api/v1/scheduling/edt/?etudiant={id}
   
   d. Finances (scolarité)
      → GET /api/v1/finance/dossiers/?etudiant={id}
   
   e. Bulletins publiés
      → GET /api/v1/reporting/bulletins/bulletins-enfants/
      → Télécharger: GET /api/v1/reporting/bulletins/{id}/telecharger/

4. Parent NE PEUT PAS:
   ❌ Modifier notes
   ❌ Modifier fiche inscription
   ❌ Voir bulletins non publiés
   ❌ Voir notes en BROUILLON/SOUMISE
```

---

### 2.6 COMPTABILITÉ — Enregistrer un paiement

**Acteurs:** Comptable, Étudiant (présent ou non)  
**Préconditions:** DossierFinancier existant

```
Séquence:
1. Comptable consulte dossiers impayés
   → GET /api/v1/finance/dossiers/?statut=IMPAYE|PARTIEL

2. Enregistre paiement
   → POST /api/v1/finance/paiements/
   Body: { dossier_financier, montant, mode_paiement, reference_transaction }
   → Système: génère numéro reçu (REC-2026-000001)
   → Système: màj solde, statut dossier
   → Système: génère PDF reçu (WeasyPrint)

3. Étudiant reçoit notification
   → WebSocket: "Paiement reçu: X FCFA"

4. Parent reçoit notification (si lié)
```

**Modes de paiement acceptés:**
- ✅ Espèces (comptoir)
- ✅ Wave
- ✅ Orange Money
- ✅ MTN Money
- ✅ Virement bancaire
- ✅ Chèque

**Modes NON acceptés (non configurés):**
- ❌ CinetPay (pas installé)
- ❌ Stripe (pas adapté CI)
- ❌ PayPal (pas adapté CI)

---

### 2.7 DG — Valider une maquette institutionnelle

**Acteurs:** DG  
**Préconditions:** Maquette créée par Directeur ou Scolarité

```
Séquence:
1. DG consulte maquettes en attente
   → GET /api/v1/maquettes/institutionnelles/?statut=BROUILLON

2. DG examine UE et ECUE
   → GET /api/v1/maquettes/institutionnelles/{id}/ues/
   → GET /api/v1/maquettes/institutionnelles/{id}/ues/{ue_id}/ecues/

3. DG publie la maquette
   → POST /api/v1/maquettes/institutionnelles/{id}/publier/
   → Système: statut → PUBLIEE (immuables UE/ECUE)

4. Directeurs peuvent adapter au campus
   → POST /api/v1/maquettes/campus/
   → POST /api/v1/maquettes/campus/{id}/activer/
```

---

## 3. FLUX DE DONNÉES CLÉS

### 3.1 Cycle de vie d'une note
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  BROUILLON  │───→│   SOUMISE   │───→│   VALIDEE   │───→│  IMMUABLE   │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
       │                  │                  │                  │
  Enseignant        Enseignant          Directeur          Système
  saisit            soumet ECUE          valide ECUE        recalcule
  notes             pour validation      déclenche          crédits
                                                         màj dossier
```

### 3.2 Cycle de vie d'un bulletin
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  BROUILLON  │───→│   GENERE    │───→│   PUBLIE    │
└─────────────┘    └─────────────┘    └─────────────┘
       │                  │                  │
  Système crée      Calcul auto:         Visible:
  dossier vide      moyenne, rang        - Étudiant
                    mention, crédits     - Parent
                    PDF généré           - Directeur
```

### 3.3 Cycle de vie inscription
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  BROUILLON  │───→│  COMPLETE   │───→│   VALIDEE   │
└─────────────┘    └─────────────┘    └─────────────┘
       │                  │                  │
  Étudiant/         Scolarité vérifie    Fiche immuable
  Scolarité         documents           Inscription confirmée
  remplit           → valide              Dossier académique créé
```

### 3.4 Flux Parent → Enfant
```
Parent se connecte
       │
       ▼
LienParentEtudiant → liste enfants actifs
       │
       ├──→ Pour chaque enfant:
       │         ├──→ GET /notes/?etudiant=X&statut=VALIDEE
       │         ├──→ GET /credits/dossiers/?etudiant=X
       │         ├──→ GET /reporting/bulletins/bulletins-enfants/
       │         ├──→ GET /finance/dossiers/?etudiant=X
       │         └──→ GET /scheduling/edt/?etudiant=X
       │
       ▼
  Dashboard Parent (lecture seule)
```

---

## 4. SÉQUENCES D'ACTIVITÉS ANNUELLES

### 4.1 Rentrée (Septembre-Octobre)
```
Semaine 1-2:  DG publie maquettes institutionnelles
              ↓
Semaine 2-3:  Directeurs adaptent maquettes campus + activent
              ↓
Semaine 3-4:  Scolarité ouvre inscriptions
              ↓
Continu:     Scolarité crée fiches inscription → valide
              ↓
              Attribution parrainage auto (L1/M1/BTS1)
              ↓
              Comptabilité enregistre paiements
```

### 4.2 Semestre 1 (Octobre-Janvier)
```
Hebdo:       Enseignants saisissent notes
              ↓
Fin S1:      Enseignants soumettent ECUE
              ↓
              Directeur valide notes
              ↓
              Système recalcule crédits S1
              ↓
              Directeur génère bulletins S1
              ↓
              Directeur publie bulletins S1
              ↓
              Étudiants/Parents consultent
```

### 4.3 Semestre 2 (Février-Juin)
```
Même flux que S1
              ↓
Fin année:   Directeur clôture dossiers
              ↓
              Système:
              - Capitalise crédits ECUE ≥ 10
              - Crée dettes ECUE < 10
              - Calcule décision annuelle:
                * PASSAGE_DEFINITIF (S1≥30 ET S2≥30)
                * PASSAGE_AVEC_DETTES (total≥48/60)
                * REDOUBLEMENT (total<48)
              ↓
              Bulletins annuels publiés
              ↓
              Parrainages terminés
```

---

## 5. ENDPOINTS API PAR MODULE

### Auth (/api/v1/auth/)
| Endpoint | Méthode | Rôles | Usage |
|----------|---------|-------|-------|
| `/login/` | POST | Tous | JWT + user |
| `/logout/` | POST | Tous | Blacklist token |
| `/token/refresh/` | POST | Tous | Nouveau access |
| `/me/` | GET | Tous | Profil connecté |
| `/users/` | CRUD | Admin/DG/Directeur | Gestion comptes |
| `/etudiants/` | GET | Scolarité/Directeur | Liste étudiants |
| `/enseignants/` | GET | Directeur/Scolarité | Liste enseignants |
| `/liens-parents/` | CRUD | Scolarité | Liens parent-enfant |
| `/parrainages/` | GET | Tous | Liste parrainages |
| `/parrainages/attribuer-auto/` | POST | Scolarité/Directeur | Attribution batch |

### Core (/api/v1/core/)
| Endpoint | Usage |
|----------|-------|
| `/campus/` | Liste campus |
| `/annees-academiques/` | Années actives |
| `/salles/` | Salles de cours |

### Maquettes (/api/v1/maquettes/)
| Endpoint | Usage |
|----------|-------|
| `/institutionnelles/` | Maquettes globales (DG) |
| `/institutionnelles/{id}/publier/` | Publier maquette |
| `/institutionnelles/{id}/ues/` | UEs imbriquées |
| `/institutionnelles/{id}/ues/{ue_id}/ecues/` | ECUEs imbriquées |
| `/campus/` | Maquettes campus (Directeur) |
| `/campus/{id}/activer/` | Activer maquette campus |
| `/campus/{id}/assigner-enseignant/` | Assigner enseignant ECUE |

### Notes (/api/v1/notes/)
| Endpoint | Usage |
|----------|-------|
| `/` | CRUD notes |
| `/saisie-bulk/` | Saisie en masse |
| `/soumettre-ecue/` | Soumettre ECUE |
| `/valider-ecue/` | Valider ECUE (Directeur) |
| `/{id}/valider/` | Valider note individuelle |
| `/{id}/rejeter/` | Rejeter note |

### Credits (/api/v1/credits/)
| Endpoint | Usage |
|----------|-------|
| `/dossiers/` | Dossiers académiques |
| `/dossiers/mon-dossier/` | Mon dossier (étudiant) |
| `/dossiers/{id}/bilan/` | Bilan calcul temps réel |
| `/dossiers/{id}/cloturer/` | Clôturer année (Directeur) |
| `/capitalises/` | Crédits capitalisés |
| `/dettes/` | Dettes pédagogiques |
| `/inscriptions/` | Inscriptions |
| `/inscriptions/inscrire-etudiant/` | Inscrire (Scolarité) |
| `/fiches/` | Fiches inscription |
| `/fiches/{id}/valider/` | Valider fiche |
| `/fiches/{id}/refuser/` | Refuser fiche |

### Reporting (/api/v1/reporting/)
| Endpoint | Usage |
|----------|-------|
| `/bulletins/` | CRUD bulletins |
| `/bulletins/generer-semestre/` | Génération batch |
| `/bulletins/{id}/publier/` | Publier bulletin |
| `/bulletins/{id}/telecharger/` | Télécharger PDF |
| `/bulletins/mes-bulletins/` | Mes bulletins (étudiant) |
| `/bulletins/bulletins-enfants/` | Bulletins enfants (parent) |
| `/pv-jury/` | PV jury |

### Finance (/api/v1/finance/)
| Endpoint | Usage |
|----------|-------|
| `/frais/` | Grilles frais scolarité |
| `/dossiers/` | Dossiers financiers |
| `/paiements/` | Paiements (comptable) |

### Scheduling (/api/v1/scheduling/)
| Endpoint | Usage |
|----------|-------|
| `/edt/` | Emploi du temps |
| `/disponibilites/` | Disponibilités enseignants |

### Library (/api/v1/library/)
| Endpoint | Usage |
|----------|-------|
| `/documents/` | Documents pédagogiques |

### Notifications (/api/v1/notifications/)
| Endpoint | Usage |
|----------|-------|
| `/` | Liste notifications |
| `/non-lues/` | Compte non lues (FIXÉ: pas de 404) |
| `/{id}/marquer-lu/` | Marquer lue |
| `/marquer-tout-lu/` | Tout marquer lu |

---

## 6. RÈGLES DE SÉCURITÉ CRITIQUES

### 6.1 Permissions par rôle
```python
# Étudiant: lecture seule de SES données
queryset.filter(etudiant=request.user)

# Parent: lecture des données de SES enfants
enfants_ids = LienParentEtudiant.objects.filter(parent=user, est_actif=True)
queryset.filter(etudiant_id__in=enfants_ids)

# Directeur: données de SON campus
queryset.filter(campus=user.campus)

# DG: toutes les données (lecture)
queryset.all()

# Scolarité/Comptable: CRUD sur leur scope
```

### 6.2 Éléments IMMUABLES
| Élément | Quand | Qui peut modifier |
|---------|-------|-------------------|
| Note (valeur) | Après VALIDEE | Personne |
| Bulletin (moyenne, rang) | Toujours | Système uniquement |
| Paiement (montant, mode) | Toujours | Personne (erreur = nouvelle ligne) |
| Fiche inscription | Après VALIDEE | Commentaire scolarité uniquement |
| Maquette institutionnelle | Après PUBLIEE | Personne (archiver seulement) |
| Maquette campus | Après ACTIVE | Personne (crédits figés) |
| Matricule | Toujours | Jamais (même si redoublement) |

### 6.3 Données sensibles (RGPD)
| Donnée | Niveau protection | Accès |
|--------|-----------------|-------|
| Groupe sanguin | Sensible | Étudiant, Scolarité, Directeur |
| Allergies | Sensible | Étudiant, Scolarité, Directeur |
| Maladies chroniques | Sensible | Étudiant, Scolarité, Directeur |
| Photo identité | Normal | Public (dans fiche) |
| CNI | Normal | Scolarité, Directeur |
| Contact urgence | Normal | Scolarité, Directeur |

---

## 7. DÉPLOIEMENT - CHECKLIST FINALE

### Backend (Hostinger)
```bash
# 1. Migrations OK
python manage.py migrate
# Résultat: credits.0005_ficheinscription OK, users.0002_parrainage OK

# 2. Static files
collectstatic

# 3. Super admin
python manage.py createsuperuser

# 4. Fixtures minimum
# - Campus, Filière, Année académique
# - Utilisateurs test (Directeur, Scolarité, Enseignant, Étudiant, Parent)
# - LienParentEtudiant
```

### Frontend (Vercel)
```bash
# 1. Variables d'environnement
VITE_API_URL=https://api.votre-domaine.com/api/v1

# 2. Build
npm run build

# 3. Vérifier pas d'erreurs TypeScript
```

### Tests rapides (avant 6h)
```bash
# Test 1: Auth
curl -X POST $API/auth/login/ -d '{"username":"admin","password":"xxx"}'

# Test 2: Notifications (404 fix)
curl -H "Authorization: Bearer $TOKEN" $API/notifications/non-lues/

# Test 3: Parrainage
curl -H "Authorization: Bearer $TOKEN" $API/auth/parrainages/

# Test 4: Fiche inscription
curl -H "Authorization: Bearer $TOKEN" $API/credits/fiches/

# Test 5: Parent bulletins
curl -H "Authorization: Bearer $PARENT_TOKEN" $API/reporting/bulletins/bulletins-enfants/
```

---

**Document finalisé:** 26/04/2026  
**Version:** 2.0 — Prêt pour déploiement 06:00 UTC+00
