/**
 * Gestion des Inscriptions - Directeur
 * Permet d'inscrire les étudiants et créer les dossiers académiques
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { UserPlus, Search, CheckCircle, AlertCircle, GraduationCap } from 'lucide-react'
import api from '@/lib/axios'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { FormField, Select } from '@/components/ui/FormField'
import toast from 'react-hot-toast'

interface Etudiant {
  id: string
  matricule: string
  first_name: string
  last_name: string
  email: string
  filiere_code?: string
  niveau?: string
}

interface MaquetteCampus {
  id: string
  maquette_code: string
  annee_libelle: string
  statut: string
  filiere_code: string
  niveau: string
}

interface AnneeAcademique {
  id: string
  libelle: string
  est_active: boolean
}

interface Inscription {
  id: string
  etudiant_matricule: string
  type_inscription: string
  type_display: string
  annee_libelle: string
  montant_scolarite: number
  solde_restant: number
  date_inscription: string
}

const TYPES_INSCRIPTION = [
  { value: 'NOUVEAU', label: 'Nouveau bachelier' },
  { value: 'REINSCRIPTION', label: 'Ré-inscription' },
  { value: 'REINSCRIPTION_DETTES', label: 'Ré-inscription avec dettes' },
  { value: 'TRANSFERT', label: 'Transfert externe' },
]

export default function InscriptionsDirecteur() {
  const qc = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [modalInscrire, setModalInscrire] = useState(false)
  const [etudiantSelectionne, setEtudiantSelectionne] = useState<Etudiant | null>(null)
  const [formInscription, setFormInscription] = useState({
    etudiant_id: '',
    maquette_campus_id: '',
    annee_academique_id: '',
    type_inscription: 'NOUVEAU',
    montant_scolarite: '',
  })

  const { data: etudiants, isLoading: loadingEtudiants } = useQuery({
    queryKey: ['etudiants-campus', searchTerm],
    queryFn: async () => {
      const params: Record<string, string> = { role: 'ETUDIANT' }
      if (searchTerm) params.search = searchTerm
      const r = await api.get('/auth/users/', { params })
      return (r.data as { results: Etudiant[] }).results ?? []
    },
  })

  const { data: maquettes } = useQuery({
    queryKey: ['maquettes-campus-inscription'],
    queryFn: async () => {
      const r = await api.get('/maquettes/campus/')
      return (r.data as { results: MaquetteCampus[] }).results ?? []
    },
  })

  const { data: annees } = useQuery({
    queryKey: ['annees-academiques'],
    queryFn: async () => {
      const r = await api.get('/core/annees-academiques/')
      return (r.data as { results: AnneeAcademique[] }).results ?? []
    },
  })

  const { data: inscriptions, isLoading: loadingInscriptions } = useQuery({
    queryKey: ['inscriptions'],
    queryFn: async () => {
      const r = await api.get('/credits/inscriptions/')
      return (r.data as { results: Inscription[] }).results ?? []
    },
  })

  const inscrireMutation = useMutation({
    mutationFn: () => api.post('/credits/inscriptions/inscrire-etudiant/', formInscription),
    onSuccess: (r: { data: { status: string; inscription_id: string } }) => {
      toast.success(r.data.status)
      setModalInscrire(false)
      setEtudiantSelectionne(null)
      setFormInscription({
        etudiant_id: '',
        maquette_campus_id: '',
        annee_academique_id: '',
        type_inscription: 'NOUVEAU',
        montant_scolarite: '',
      })
      qc.invalidateQueries({ queryKey: ['inscriptions'] })
      qc.invalidateQueries({ queryKey: ['dossiers'] })
    },
    onError: (error: { response?: { data?: { error?: string; help?: string } } }) => {
      const msg = error.response?.data?.error || 'Erreur lors de l\'inscription'
      toast.error(msg)
    },
  })

  const ouvrirModalInscription = (etudiant: Etudiant) => {
    setEtudiantSelectionne(etudiant)
    setFormInscription(prev => ({
      ...prev,
      etudiant_id: etudiant.id,
    }))
    setModalInscrire(true)
  }

  const maquetteOptions = (maquettes ?? [])
    .filter((m: MaquetteCampus) => m.statut === 'ACTIVE')
    .map((m: MaquetteCampus) => ({
      value: m.id,
      label: `${m.maquette_code} - ${m.annee_libelle}`
    }))

  const anneeOptions = (annees ?? [])
    .filter((a: AnneeAcademique) => a.est_active)
    .map((a: AnneeAcademique) => ({
      value: a.id,
      label: a.libelle
    }))

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Inscriptions Étudiants</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Inscrivez les étudiants et créez leurs dossiers académiques
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Étudiants inscrits', value: inscriptions?.length || 0, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Maquettes actives', value: maquettes?.filter((m: MaquetteCampus) => m.statut === 'ACTIVE').length || 0, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Années actives', value: annees?.filter((a: AnneeAcademique) => a.est_active).length || 0, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'À inscrire', value: (etudiants?.length || 0) - (inscriptions?.length || 0), color: 'text-orange-600', bg: 'bg-orange-50' },
        ].map(s => (
          <div key={s.label} className={`${s.bg} rounded-xl p-4 border border-gray-100`}>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-sm text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Liste des étudiants */}
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <Search size={18} className="text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher un étudiant..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1 outline-none text-sm"
              />
            </div>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {loadingEtudiants ? (
              <div className="p-8 text-center text-gray-400">Chargement...</div>
            ) : etudiants?.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                <GraduationCap size={40} className="mx-auto mb-2 opacity-30" />
                <p>Aucun étudiant trouvé</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {etudiants?.map((etudiant: Etudiant) => {
                  const dejaInscrit = inscriptions?.some((i: Inscription) => i.etudiant_matricule === etudiant.matricule)
                  return (
                    <div key={etudiant.id} className="p-3 flex items-center justify-between hover:bg-gray-50">
                      <div>
                        <p className="font-medium text-gray-800">{etudiant.first_name} {etudiant.last_name}</p>
                        <p className="text-xs text-gray-500">{etudiant.matricule} • {etudiant.email}</p>
                        {etudiant.filiere_code && (
                          <p className="text-xs text-blue-600">{etudiant.filiere_code} {etudiant.niveau}</p>
                        )}
                      </div>
                      {dejaInscrit ? (
                        <Badge variant="green"><CheckCircle size={12} className="mr-1" /> Inscrit</Badge>
                      ) : (
                        <button
                          onClick={() => ouvrirModalInscription(etudiant)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                        >
                          <UserPlus size={14} /> Inscrire
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Liste des inscriptions */}
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="p-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-800">Inscriptions récentes</h3>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {loadingInscriptions ? (
              <div className="p-8 text-center text-gray-400">Chargement...</div>
            ) : inscriptions?.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                <AlertCircle size={40} className="mx-auto mb-2 opacity-30" />
                <p>Aucune inscription</p>
                <p className="text-xs mt-1">Les inscriptions apparaîtront ici</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {inscriptions?.map((inscription: Inscription) => (
                  <div key={inscription.id} className="p-3 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-gray-800">{inscription.etudiant_matricule}</p>
                      <Badge variant="blue">{inscription.type_display}</Badge>
                    </div>
                    <p className="text-xs text-gray-500">{inscription.annee_libelle}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Solde: {inscription.solde_restant.toLocaleString()} FCFA
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal inscription */}
      <Modal open={modalInscrire} onClose={() => setModalInscrire(false)} title={`Inscrire ${etudiantSelectionne?.first_name} ${etudiantSelectionne?.last_name}`}>
        <div className="space-y-4">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
            L'inscription créera automatiquement un dossier académique lié à la maquette sélectionnée.
          </div>

          <FormField label="Maquette Campus" required>
            <Select
              value={formInscription.maquette_campus_id}
              onChange={(e) => setFormInscription(p => ({ ...p, maquette_campus_id: e.target.value }))}
              options={maquetteOptions}
              placeholder="Sélectionner une maquette ACTIVE..."
            />
          </FormField>

          <FormField label="Année Académique" required>
            <Select
              value={formInscription.annee_academique_id}
              onChange={(e) => setFormInscription(p => ({ ...p, annee_academique_id: e.target.value }))}
              options={anneeOptions}
              placeholder="Sélectionner l'année..."
            />
          </FormField>

          <FormField label="Type d'inscription" required>
            <Select
              value={formInscription.type_inscription}
              onChange={(e) => setFormInscription(p => ({ ...p, type_inscription: e.target.value }))}
              options={TYPES_INSCRIPTION}
            />
          </FormField>

          <FormField label="Montant scolarité (FCFA)" required>
            <input
              type="number"
              value={formInscription.montant_scolarite}
              onChange={(e) => setFormInscription(p => ({ ...p, montant_scolarite: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Ex: 500000"
            />
          </FormField>

          <div className="flex gap-2 pt-2">
            <button
              onClick={() => setModalInscrire(false)}
              className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
            >
              Annuler
            </button>
            <button
              onClick={() => inscrireMutation.mutate()}
              disabled={!formInscription.maquette_campus_id || !formInscription.annee_academique_id || !formInscription.montant_scolarite || inscrireMutation.isPending}
              className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {inscrireMutation.isPending ? 'Inscription...' : 'Inscrire'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
