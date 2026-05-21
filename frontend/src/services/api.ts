/**
 * Services API centralisés - UIST-2ITS
 * Basé sur architecture-v2.md et epics-v2.md
 */

import api from '@/lib/axios'
import type {
  MaquetteInstitutionnelle, UEMaquette, ECUEMaquette,
  MaquetteCampus, UE, ECUE,
  DossierAcademique, CreditCapitalise, DettePedagogique,
  Note, Filiere, PaginatedResponse
} from '@/types'

// ============================================
// MAQUETTES
// ============================================

export const maquettesAPI = {
  // Institutionnelles (DG)
  listInstitutionnelles: (params?: Record<string, string>) =>
    api.get<PaginatedResponse<MaquetteInstitutionnelle>>('/maquettes/institutionnelles/', { params }),

  getInstitutionnelle: (id: string) =>
    api.get<MaquetteInstitutionnelle>(`/maquettes/institutionnelles/${id}/`),

  createInstitutionnelle: (data: Partial<MaquetteInstitutionnelle>) =>
    api.post<MaquetteInstitutionnelle>('/maquettes/institutionnelles/', data),

  updateInstitutionnelle: (id: string, data: Partial<MaquetteInstitutionnelle>) =>
    api.patch<MaquetteInstitutionnelle>(`/maquettes/institutionnelles/${id}/`, data),

  publierInstitutionnelle: (id: string) =>
    api.post(`/maquettes/institutionnelles/${id}/publier/`),

  archiverInstitutionnelle: (id: string) =>
    api.post(`/maquettes/institutionnelles/${id}/archiver/`),

  // UEs d'une maquette institutionnelle
  listUEsMaquette: (maquetteId: string) =>
    api.get<PaginatedResponse<UEMaquette>>(`/maquettes/institutionnelles/${maquetteId}/ues/`),

  createUEMaquette: (maquetteId: string, data: Partial<UEMaquette>) =>
    api.post<UEMaquette>(`/maquettes/institutionnelles/${maquetteId}/ues/`, data),

  updateUEMaquette: (maquetteId: string, ueId: string, data: Partial<UEMaquette>) =>
    api.patch<UEMaquette>(`/maquettes/institutionnelles/${maquetteId}/ues/${ueId}/`, data),

  deleteUEMaquette: (maquetteId: string, ueId: string) =>
    api.delete(`/maquettes/institutionnelles/${maquetteId}/ues/${ueId}/`),

  // ECUEs d'une UE
  listECUEsMaquette: (maquetteId: string, ueId: string) =>
    api.get<PaginatedResponse<ECUEMaquette>>(`/maquettes/institutionnelles/${maquetteId}/ues/${ueId}/ecues/`),

  createECUEMaquette: (maquetteId: string, ueId: string, data: Partial<ECUEMaquette>) =>
    api.post<ECUEMaquette>(`/maquettes/institutionnelles/${maquetteId}/ues/${ueId}/ecues/`, data),

  updateECUEMaquette: (maquetteId: string, ueId: string, ecueId: string, data: Partial<ECUEMaquette>) =>
    api.patch<ECUEMaquette>(`/maquettes/institutionnelles/${maquetteId}/ues/${ueId}/ecues/${ecueId}/`, data),

  deleteECUEMaquette: (maquetteId: string, ueId: string, ecueId: string) =>
    api.delete(`/maquettes/institutionnelles/${maquetteId}/ues/${ueId}/ecues/${ecueId}/`),

  // Campus (Directeur)
  listCampus: (params?: Record<string, string>) =>
    api.get<PaginatedResponse<MaquetteCampus>>('/maquettes/campus/', { params }),

  getCampus: (id: string) =>
    api.get<MaquetteCampus>(`/maquettes/campus/${id}/`),

  createCampus: (data: Partial<MaquetteCampus>) =>
    api.post<MaquetteCampus>('/maquettes/campus/', data),

  activerCampus: (id: string) =>
    api.post(`/maquettes/campus/${id}/activer/`),

  assignerEnseignant: (id: string, ecueId: string, enseignantId: string) =>
    api.post(`/maquettes/campus/${id}/assigner-enseignant/`, { ecue_id: ecueId, enseignant_id: enseignantId }),
}

// ============================================
// NOTES
// ============================================

export const notesAPI = {
  list: (params?: Record<string, string>) =>
    api.get<PaginatedResponse<Note>>('/notes/', { params }),

  saisirBulk: (data: {
    ecue_id: string
    type_evaluation: string
    coefficient: number
    notes: { etudiant_id: string; valeur: number }[]
  }) => api.post('/notes/saisie-bulk/', data),

  soumettreECUE: (ecueId: string, typeEval: string) =>
    api.post('/notes/soumettre-ecue/', { ecue_id: ecueId, type_evaluation: typeEval }),

  valider: (id: string) =>
    api.post(`/notes/${id}/valider/`),

  validerECUE: (ecueId: string, typeEval: string) =>
    api.post('/notes/valider-ecue/', { ecue_id: ecueId, type_evaluation: typeEval }),

  rejeter: (id: string, commentaire: string) =>
    api.post(`/notes/${id}/rejeter/`, { commentaire }),
}

// ============================================
// CRÉDITS
// ============================================

export const creditsAPI = {
  listDossiers: (params?: Record<string, string>) =>
    api.get<PaginatedResponse<DossierAcademique>>('/credits/dossiers/', { params }),

  getDossier: (id: string) =>
    api.get<DossierAcademique>(`/credits/dossiers/${id}/`),

  monDossier: () =>
    api.get<DossierAcademique>('/credits/dossiers/mon-dossier/'),

  bilan: (dossierId: string) =>
    api.get(`/credits/dossiers/${dossierId}/bilan/`),

  cloturer: (dossierId: string) =>
    api.post(`/credits/dossiers/${dossierId}/cloturer/`),

  listCapitalises: (params?: Record<string, string>) =>
    api.get<PaginatedResponse<CreditCapitalise>>('/credits/capitalises/', { params }),

  listDettes: (params?: Record<string, string>) =>
    api.get<PaginatedResponse<DettePedagogique>>('/credits/dettes/', { params }),
}

// ============================================
// FILIÈRES
// ============================================

export const filieresAPI = {
  list: (params?: Record<string, string>) =>
    api.get<PaginatedResponse<Filiere>>('/academic/filieres/', { params }),

  get: (id: string) =>
    api.get<Filiere>(`/academic/filieres/${id}/`),

  create: (data: Partial<Filiere>) =>
    api.post<Filiere>('/academic/filieres/', data),

  update: (id: string, data: Partial<Filiere>) =>
    api.patch<Filiere>(`/academic/filieres/${id}/`, data),

  delete: (id: string) =>
    api.delete<void>(`/academic/filieres/${id}/`),

  toggleActive: (id: string, est_active: boolean) =>
    api.patch<Filiere>(`/academic/filieres/${id}/`, { est_active }),
}

// ============================================
// UTILISATEURS
// ============================================

export const usersAPI = {
  listEnseignants: (campusId?: string) =>
    api.get('/auth/enseignants/', { params: campusId ? { campus: campusId } : {} }),

  listEtudiants: (params?: Record<string, string>) =>
    api.get('/auth/etudiants/', { params }),

  me: () => api.get('/auth/me/'),
}

// ============================================
// FINANCE
// ============================================

export const financeAPI = {
  listDossiers: (params?: Record<string, string>) =>
    api.get('/finance/dossiers/', { params }),

  getDossier: (id: string) =>
    api.get(`/finance/dossiers/${id}/`),

  createDossier: (data: any) =>
    api.post('/finance/dossiers/', data),

  exonerer: (id: string, data: any) =>
    api.post(`/finance/dossiers/${id}/exonerer/`, data),

  listImpayes: (params?: Record<string, string>) =>
    api.get('/finance/dossiers/impayes/', { params }),

  enregistrerPaiement: (data: {
    dossier_financier: string
    montant: number
    mode_paiement: string
    reference_transaction?: string
    commentaire?: string
  }) => api.post('/finance/paiements/', data),

  getPaiement: (id: string) =>
    api.get(`/finance/paiements/${id}/`),

  telechargerRecu: (id: string) =>
    api.get(`/finance/paiements/${id}/telecharger-recu/`, { responseType: 'blob' }),

  listFrais: (params?: Record<string, string>) =>
    api.get('/finance/frais/', { params }),

  createFrais: (data: any) =>
    api.post('/finance/frais/', data),

  updateFrais: (id: string, data: any) =>
    api.patch(`/finance/frais/${id}/`, data),

  deleteFrais: (id: string) =>
    api.delete(`/finance/frais/${id}/`),
}

// ============================================
// REPORTING (BULLETINS ET PV)
// ============================================

export const reportingAPI = {
  listBulletins: (params?: Record<string, string>) =>
    api.get('/reporting/bulletins/', { params }),

  getBulletin: (id: string) =>
    api.get(`/reporting/bulletins/${id}/`),

  createBulletin: (data: any) =>
    api.post('/reporting/bulletins/', data),

  genererSemestre: (data: {
    semestre: number
    annee_academique: string
    maquette_campus: string
  }) => api.post('/reporting/bulletins/generer-semestre/', data),

  publierBulletin: (id: string) =>
    api.post(`/reporting/bulletins/${id}/publier/`),

  telechargerBulletin: (id: string) =>
    api.get(`/reporting/bulletins/${id}/telecharger/`, { responseType: 'blob' }),

  mesBulletins: (params?: Record<string, string>) =>
    api.get('/reporting/bulletins/mes-bulletins/', { params }),

  bulletinsEnfants: (params?: Record<string, string>) =>
    api.get('/reporting/bulletins/bulletins-enfants/', { params }),

  exportCSV: (params?: Record<string, string>) =>
    api.get('/reporting/bulletins/export-csv/', { params, responseType: 'blob' }),

  // PV de Jury
  listPV: (params?: Record<string, string>) =>
    api.get('/reporting/pv-jury/', { params }),

  createPV: (data: any) =>
    api.post('/reporting/pv-jury/', data),

  getPV: (id: string) =>
    api.get(`/reporting/pv-jury/${id}/`),

  validerPV: (id: string) =>
    api.post(`/reporting/pv-jury/${id}/valider/`),

  publierPV: (id: string) =>
    api.post(`/reporting/pv-jury/${id}/publier/`),

  exportPDFPV: (params?: Record<string, string>) =>
    api.get('/reporting/pv-jury/export-pdf/', { params, responseType: 'blob' }),
}

// ============================================
// INSCRIPTIONS
// ============================================

export const inscriptionsAPI = {
  list: (params?: Record<string, string>) =>
    api.get('/credits/inscriptions/', { params }),

  create: (data: any) =>
    api.post('/credits/inscriptions/', data),

  inscrireEtudiant: (data: {
    etudiant_id: string
    filiere_code: string
    niveau_code: string
    annee_academique: string
    campus_id: string
  }) => api.post('/credits/inscriptions/inscrire-etudiant/', data),

  // Fiches d'inscription
  listFiches: (params?: Record<string, string>) =>
    api.get('/credits/fiches/', { params }),

  createFiche: (data: any) =>
    api.post('/credits/fiches/', data),

  getFiche: (id: string) =>
    api.get(`/credits/fiches/${id}/`),

  validerFiche: (id: string) =>
    api.post(`/credits/fiches/${id}/valider/`),

  refuserFiche: (id: string, data: { motif: string }) =>
    api.post(`/credits/fiches/${id}/refuser/`, data),
}

// ============================================
// CORE (INFRASTRUCTURE)
// ============================================

export const coreAPI = {
  // Campus
  listCampus: (params?: Record<string, string>) =>
    api.get('/core/campus/', { params }),

  createCampus: (data: any) =>
    api.post('/core/campus/', data),

  getCampus: (id: string) =>
    api.get(`/core/campus/${id}/`),

  updateCampus: (id: string, data: any) =>
    api.patch(`/core/campus/${id}/`, data),

  deleteCampus: (id: string) =>
    api.delete(`/core/campus/${id}/`),

  assignDirecteurToCampus: (campusId: string, directeurId: string) =>
    api.post(`/core/campus/${campusId}/set_directeur/`, { directeur_id: directeurId }),

  // Années Académiques
  listAnnees: (params?: Record<string, string>) =>
    api.get('/core/annees-academiques/', { params }),

  createAnnee: (data: any) =>
    api.post('/core/annees-academiques/', data),

  getAnnee: (id: string) =>
    api.get(`/core/annees-academiques/${id}/`),

  updateAnnee: (id: string, data: any) =>
    api.patch(`/core/annees-academiques/${id}/`, data),

  deleteAnnee: (id: string) =>
    api.delete(`/core/annees-academiques/${id}/`),

  // Salles
  listSalles: (params?: Record<string, string>) =>
    api.get('/core/salles/', { params }),

  createSalle: (data: any) =>
    api.post('/core/salles/', data),

  getSalle: (id: string) =>
    api.get(`/core/salles/${id}/`),

  updateSalle: (id: string, data: any) =>
    api.patch(`/core/salles/${id}/`, data),

  deleteSalle: (id: string) =>
    api.delete(`/core/salles/${id}/`),

  disponibilitesSalles: (params?: Record<string, string>) =>
    api.get('/core/salles/disponibilites/', { params }),
}

// ============================================
// NIVEAUX ACADÉMIQUES
// ============================================

export const niveauxAPI = {
  list: (params?: Record<string, string>) =>
    api.get('/academic/niveaux/', { params }),

  create: (data: any) =>
    api.post('/academic/niveaux/', data),

  get: (id: string) =>
    api.get(`/academic/niveaux/${id}/`),

  update: (id: string, data: any) =>
    api.patch(`/academic/niveaux/${id}/`, data),

  delete: (id: string) =>
    api.delete(`/academic/niveaux/${id}/`),
}

// ============================================
// PARRAINAGE
// ============================================

export const parrainageAPI = {
  list: (params?: Record<string, string>) =>
    api.get('/auth/parrainages/', { params }),

  create: (data: any) =>
    api.post('/auth/parrainages/', data),

  attribuerAuto: (data: { filiere_code?: string; niveau_code?: string }) =>
    api.post('/auth/parrainages/attribuer-auto/', data),
}

// ============================================
// AUDIT
// ============================================

export const auditAPI = {
  listLogs: (params?: Record<string, string>) =>
    api.get('/audit/logs/', { params }),

  getLog: (id: string) =>
    api.get(`/audit/logs/${id}/`),

  exportLogs: (params?: Record<string, string>) =>
    api.get('/audit/logs/export/', { params, responseType: 'blob' }),
}

// ============================================
// BIBLIOTHÈQUE
// ============================================

export const bibliothequeAPI = {
  listDocuments: (params?: Record<string, string>) =>
    api.get('/library/documents/', { params }),

  createDocument: (data: FormData) =>
    api.post('/library/documents/', data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),

  getDocument: (id: string) =>
    api.get(`/library/documents/${id}/`),

  updateDocument: (id: string, data: any) =>
    api.patch(`/library/documents/${id}/`, data),

  deleteDocument: (id: string) =>
    api.delete(`/library/documents/${id}/`),

  publierDocument: (id: string) =>
    api.post(`/library/documents/${id}/publier/`),

  depublierDocument: (id: string) =>
    api.post(`/library/documents/${id}/depublier/`),

  telechargerDocument: (id: string) =>
    api.post(`/library/documents/${id}/telecharger/`, {}, { responseType: 'blob' }),
}

// ============================================
// NOTIFICATIONS
// ============================================

export const notificationsAPI = {
  list: (params?: Record<string, string>) =>
    api.get('/notifications/', { params }),

  getNonLues: () =>
    api.get('/notifications/non-lues/'),

  marquerLu: (id: string) =>
    api.post(`/notifications/${id}/marquer-lu/`),

  marquerToutLu: () =>
    api.post('/notifications/marquer-tout-lu/'),
}

// ============================================
// EMPLOI DU TEMPS
// ============================================

export const edtAPI = {
  list: (params?: Record<string, string>) =>
    api.get('/scheduling/edt/', { params }),

  create: (data: any) =>
    api.post('/scheduling/edt/', data),

  get: (id: string) =>
    api.get(`/scheduling/edt/${id}/`),

  update: (id: string, data: any) =>
    api.patch(`/scheduling/edt/${id}/`, data),

  delete: (id: string) =>
    api.delete(`/scheduling/edt/${id}/`),

  verifierConflits: (data: any) =>
    api.post('/scheduling/edt/verifier-conflits/', data),

  soumettre: () =>
    api.post('/scheduling/edt/soumettre/'),

  validerDG: () =>
    api.post('/scheduling/edt/valider-dg/'),

  publier: (data?: { filiere_code?: string }) =>
    api.post('/scheduling/edt/publier/', data),

  publierParFiliere: (filiereCode: string) =>
    api.post('/scheduling/edt/publier-par-filiere/', { filiere_code: filiereCode }),

  statsStatut: () =>
    api.get('/scheduling/edt/stats-statut/'),

  avecIndisponibilites: (params?: Record<string, string>) =>
    api.get('/scheduling/edt/avec-indisponibilites/', { params }),

  monEDT: (params?: Record<string, string>) =>
    api.get('/scheduling/edt/mon-edt/', { params }),

  edtEnseignant: (params?: Record<string, string>) =>
    api.get('/scheduling/edt/edt-enseignant/', { params }),

  // Disponibilités enseignants
  listDisponibilites: (params?: Record<string, string>) =>
    api.get('/scheduling/disponibilites/', { params }),

  createDisponibilite: (data: any) =>
    api.post('/scheduling/disponibilites/', data),

  deleteDisponibilite: (id: string) =>
    api.delete(`/scheduling/disponibilites/${id}/`),
}

