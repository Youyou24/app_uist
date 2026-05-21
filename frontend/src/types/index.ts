// ============================================
// TYPES UIST-2ITS - Conformes à l'architecture-v2
// ============================================

export interface User {
  id: string
  matricule: string
  username: string
  email: string
  first_name: string
  last_name: string
  full_name: string
  role: Role
  role_display: string
  campus: Campus | null
  photo: string | null
  est_actif: boolean
}

export type Role =
  | 'SUPER_ADMIN' | 'DG' | 'DIRECTEUR' | 'SCOLARITE'
  | 'COMPTABILITE' | 'COMMUNICATION' | 'RH'
  | 'ENSEIGNANT' | 'ETUDIANT' | 'PARENT'

export interface Campus {
  id: string
  code: string
  nom: string
  ville: string
}

export interface AnneeAcademique {
  id: string
  libelle: string
  campus: string
  campus_nom: string
  est_active: boolean
  est_cloturee: boolean
  semestre_actuel: number
}

export interface Filiere {
  id: string
  code: string
  nom: string
  grade: 'LICENCE' | 'MASTER' | 'BTS'
  grade_display: string
  est_active: boolean
}

// ============================================
// MAQUETTES
// ============================================

export interface MaquetteInstitutionnelle {
  id: string
  code: string
  nom: string
  filiere: string
  filiere_code: string
  niveau: string
  grade: string
  version: number
  statut: 'BROUILLON' | 'PUBLIEE' | 'ARCHIVEE'
  total_credits_s1: number
  total_credits_s2: number
  ues?: UEMaquette[]
}

export interface UEMaquette {
  id: string
  code_ue: string
  intitule: string
  semestre: 1 | 2
  credits: number
  coefficient: number
  ecues?: ECUEMaquette[]
}

export interface ECUEMaquette {
  id: string
  code_ecue: string
  intitule: string
  credits: number
  heures_cm: number
  heures_td: number
  heures_tp: number
}

export interface MaquetteCampus {
  id: string
  maquette_institutionnelle: string
  maquette_code: string
  campus: string
  campus_nom: string
  annee_academique: string
  annee_libelle: string
  statut: 'BROUILLON' | 'ACTIVE' | 'CLOTUREE'
  date_activation: string | null
  ues?: UE[]
}

export interface UE {
  id: string
  code_ue: string
  intitule: string
  semestre: 1 | 2
  credits: number
  coefficient: number
  enseignant_responsable: string | null
  enseignant_responsable_nom: string | null
  ecues?: ECUE[]
}

export interface ECUE {
  id: string
  code_ecue: string
  intitule: string
  credits: number
  enseignant: string | null
  enseignant_nom: string | null
}

// ============================================
// CRÉDITS (CAMES Côte d'Ivoire)
// - 30 crédits/semestre (CECT)
// - Licence : 180 crédits (6 sem × 30)
// - Master  : 120 crédits suppl. (4 sem × 30)
// - BTS     : 120 crédits (4 sem × 30)
// ============================================

export const CREDITS_MIN_SEMESTRE = 30
export const CREDITS_LICENCE = 180
export const CREDITS_MASTER = 120
export const CREDITS_BTS = 120
export const TAUX_PASSAGE_DETTES = 0.80
// Seuil d'ajournement : < 48 crédits annuels (sur 60) = Ajourné
export const SEUIL_AJOURNEMENT_ANNUEL = 48

// Mentions CAMES Côte d'Ivoire
export const MENTIONS_CAMES = [
  { seuil: 20, label: 'Excellente' },
  { seuil: 16, label: 'Très Bien' },
  { seuil: 14, label: 'Bien' },
  { seuil: 12, label: 'Assez Bien' },
  { seuil: 10, label: 'Passable' },
  { seuil: 0,  label: 'Ajourné' },
] as const

export type Decision = 'EN_COURS' | 'PASSAGE_DEFINITIF' | 'PASSAGE_AVEC_DETTES' | 'REDOUBLEMENT' | 'EXCLUSION'

export interface DossierAcademique {
  id: string
  etudiant: string
  etudiant_matricule: string
  etudiant_nom: string
  annee_academique: string
  annee_libelle: string
  maquette_campus: string
  // S1
  credits_total_s1: number
  credits_acquis_s1: number
  moyenne_s1: number | null
  s1_valide: boolean
  // S2
  credits_total_s2: number
  credits_acquis_s2: number
  moyenne_s2: number | null
  s2_valide: boolean
  // Annuel
  moyenne_annuelle: number | null
  total_credits_valides: number
  total_credits_requis: number
  decision: Decision
  decision_display: string
  mention: string
  taux_reussite: number
  passage_definitif: boolean
  passage_avec_dettes: boolean
  statut: 'ACTIF' | 'CLOTURE'
}

export interface CreditCapitalise {
  id: string
  ecue_code: string
  ecue_intitule: string
  annee_libelle: string
  note_acquisition: number
  credits: number
  code_ue: string
  intitule_ue: string
}

export interface DettePedagogique {
  id: string
  ecue_code: string
  ecue_intitule: string
  annee_echec_libelle: string
  note_echec: number
  statut: 'ACTIVE' | 'EN_COURS' | 'REGLEE' | 'ABANDONNEE'
  statut_display: string
}

// ============================================
// NOTES
// ============================================

export type StatutNote = 'BROUILLON' | 'SOUMISE' | 'VALIDEE' | 'REJETEE'

export interface Note {
  id: string
  etudiant: string
  etudiant_matricule: string
  etudiant_nom: string
  ecue: string
  ecue_code: string
  ecue_intitule: string
  ecue_credits: number
  dossier_academique: string
  valeur: number
  type_evaluation: string
  coefficient: number
  statut: StatutNote
  statut_display: string
  saisie_par_nom: string
  validee_par_nom: string | null
  date_saisie: string
  date_validation: string | null
}

// ============================================
// FINANCE
// ============================================

export interface DossierFinancier {
  id: string
  etudiant: string
  etudiant_matricule: string
  etudiant_nom: string
  annee_libelle: string
  montant_du: number
  montant_paye: number
  solde_restant: number
  taux_paiement: number
  statut: 'EN_REGLE' | 'PARTIEL' | 'IMPAYE' | 'EXONERE'
  statut_display: string
  paiements?: Paiement[]
}

export interface Paiement {
  id: string
  numero_recu: string
  montant: number
  mode_paiement: string
  mode_display: string
  date_paiement: string
}

// ============================================
// NOTIFICATIONS
// ============================================

export interface Notification {
  id: string
  type_notification: string
  type_display: string
  titre: string
  message: string
  lien: string
  est_lue: boolean
  date_creation: string
}

// ============================================
// AUTH
// ============================================

export interface AuthTokens {
  access: string
  refresh: string
  user: User
}

export interface ApiError {
  detail?: string
  [key: string]: unknown
}

// ============================================
// PAGINATION
// ============================================

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}
