/**
 * Emploi du Temps - Directeur
 * Story 5.2: Créer/gérer l'EDT campus — grille semaine
 * Format: jours en colonnes, créneaux horaires en lignes
 * Chaque cellule: ECUE + Enseignant + Salle + Type (CM/TD/TP)
 * Workflow: BROUILLON → SOUMIS → VALIDE_DG → PUBLIE
 */

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, AlertTriangle, Calendar, Send, CheckCircle, Globe, Lock } from 'lucide-react'
import api from '@/lib/axios'
import { useAuthStore } from '@/stores/authStore'
import { Modal } from '@/components/ui/Modal'
import { FormField, Select, Input } from '@/components/ui/FormField'
import toast from 'react-hot-toast'

// ─── Types ────────────────────────────────────────────────────────────────────

interface EDTItem {
  id: string
  ecue: string
  ecue_code: string
  ecue_intitule: string
  filiere_code: string
  annee_academique: string
  jour: string
  jour_display: string
  heure_debut: string
  heure_fin: string
  type_cours: string
  type_cours_display: string
  salle: string | null
  salle_code: string | null
  enseignant: string | null
  enseignant_nom: string | null
  est_recurrent: boolean
  statut: string
  statut_display: string
  conflits?: { type: string; message: string }[]
}

interface ECUECampus {
  id: string
  code_ecue: string
  intitule: string
  credits: number
  enseignant: string | null
  enseignant_nom: string | null
  heures_cm_maquette?: number
  heures_td_maquette?: number
  heures_tp_maquette?: number
}

interface Salle { id: string; code_salle: string; nom_salle: string; capacite: number }
interface AnneeAcademique { id: string; libelle: string; est_active: boolean }

// ─── Constantes ───────────────────────────────────────────────────────────────

const JOURS = ['LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI']
const JOURS_LABELS: Record<string, string> = {
  LUNDI: 'Lundi', MARDI: 'Mardi', MERCREDI: 'Mercredi',
  JEUDI: 'Jeudi', VENDREDI: 'Vendredi', SAMEDI: 'Samedi',
}

// Créneaux horaires (07h30 → 20h00, pas de 30min)
const CRENEAUX = [
  '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00',
  '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00',
  '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00',
]

const TYPES_COURS = [
  { value: 'CM', label: 'CM — Cours Magistral' },
  { value: 'TD', label: 'TD — Travaux Dirigés' },
  { value: 'TP', label: 'TP — Travaux Pratiques' },
  { value: 'EXAMEN', label: 'Examen' },
  { value: 'RATTRAPAGE', label: 'Rattrapage' },
]

const TYPE_COLORS: Record<string, string> = {
  CM: 'bg-blue-500',
  TD: 'bg-green-500',
  TP: 'bg-purple-500',
  EXAMEN: 'bg-red-500',
  RATTRAPAGE: 'bg-orange-500',
}

const TYPE_BG: Record<string, string> = {
  CM: 'bg-blue-50 border-blue-200 text-blue-800',
  TD: 'bg-green-50 border-green-200 text-green-800',
  TP: 'bg-purple-50 border-purple-200 text-purple-800',
  EXAMEN: 'bg-red-50 border-red-200 text-red-800',
  RATTRAPAGE: 'bg-orange-50 border-orange-200 text-orange-800',
}

const STATUT_COLORS: Record<string, { bg: string; text: string; icon: React.ElementType }> = {
  BROUILLON: { bg: 'bg-gray-100', text: 'text-gray-600', icon: Lock },
  SOUMIS: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: Send },
  VALIDE_DG: { bg: 'bg-green-100', text: 'text-green-700', icon: CheckCircle },
  PUBLIE: { bg: 'bg-blue-100', text: 'text-blue-700', icon: Globe },
}

// ─── Formulaire création créneau ──────────────────────────────────────────────

function FormCreneau({
  onClose, onSuccess, anneeId,
}: {
  onClose: () => void
  onSuccess: () => void
  anneeId: string
}) {
  const [form, setForm] = useState({
    ecue: '',
    jour: 'LUNDI',
    heure_debut: '08:00',
    heure_fin: '10:00',
    type_cours: 'CM',
    salle: '',
    annee_academique: anneeId,
    est_recurrent: true,
  })
  const [conflits, setConflits] = useState<{ type: string; message: string }[]>([])

  // Sync anneeId quand il arrive (chargement async)
  useEffect(() => {
    if (anneeId) setForm(p => ({ ...p, annee_academique: anneeId }))
  }, [anneeId])

  // Charger les ECUE via l'endpoint dédié (campus ou institutionnelles en fallback)
  const { data: ecues, isLoading: loadingEcues } = useQuery({
    queryKey: ['ecues-campus-edt'],
    queryFn: async () => {
      const r = await api.get('/maquettes/campus/ecues_disponibles/')
      return (r.data as {
        results: {
          id: string
          code_ecue: string
          intitule: string
          credits: number
          semestre: number
          ue_code: string
          filiere_code: string
          maquette_statut: string
          enseignant: string | null
          enseignant_nom: string | null
          heures_cm: number
          heures_td: number
          heures_tp: number
          source: string
        }[]
      }).results ?? []
    },
  })

  const { data: salles } = useQuery({
    queryKey: ['salles-campus'],
    queryFn: async () => {
      const r = await api.get('/core/salles/')
      return (r.data as { results: Salle[] }).results ?? []
    },
  })

  const mutation = useMutation({
    mutationFn: () => api.post('/scheduling/edt/', {
      ...form,
      salle: form.salle || null,
      est_recurrent: form.est_recurrent,
    }),
    onSuccess: () => {
      toast.success('Créneau créé')
      onSuccess()
      onClose()
    },
    onError: (e: { response?: { data?: Record<string, unknown> } }) => {
      const d = e.response?.data
      if (!d) { toast.error('Erreur réseau'); return }
      // Conflits EDT
      if (Array.isArray((d as { conflits?: unknown[] }).conflits)) {
        setConflits((d as { conflits: { type: string; message: string }[] }).conflits)
        toast.error('Conflit détecté — vérifiez les détails')
        return
      }
      // Erreur champ spécifique
      const firstError = Object.values(d).flat()[0]
      toast.error(String(firstError ?? 'Erreur lors de la création'))
    },
  })

  const ecueOptions = (ecues ?? []).map(e => ({
    value: e.id,
    label: `[${e.filiere_code}] ${e.code_ecue} — ${e.intitule}${e.enseignant_nom ? ` · ${e.enseignant_nom}` : ' ⚠️ sans enseignant'}`,
  }))

  const salleOptions = (salles ?? []).map(s => ({
    value: s.id,
    label: `${s.code_salle} — ${s.nom_salle} (${s.capacite} places)`,
  }))

  const heureFinOptions = CRENEAUX
    .filter(h => h > form.heure_debut)
    .map(h => ({ value: h, label: h }))

  return (
    <div className="space-y-4">
      <FormField label="ECUE" required hint="ECUEs des maquettes campus ou institutionnelles publiées">
        {loadingEcues ? (
          <div className="py-2 px-3 text-sm text-gray-400 border border-gray-200 rounded-lg">Chargement des ECUEs...</div>
        ) : (ecues ?? []).length === 0 ? (
          <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg text-xs text-orange-700">
            Aucune ECUE disponible. Le DG doit d'abord ajouter des ECUEs aux UEs dans les maquettes institutionnelles.
          </div>
        ) : (
          <Select value={form.ecue} onChange={e => setForm(p => ({ ...p, ecue: e.target.value }))}
            options={ecueOptions} placeholder="Sélectionner une ECUE..." />
        )}
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Jour" required>
          <Select value={form.jour} onChange={e => setForm(p => ({ ...p, jour: e.target.value }))}
            options={JOURS.map(j => ({ value: j, label: JOURS_LABELS[j] }))} />
        </FormField>
        <FormField label="Type de cours" required>
          <Select value={form.type_cours} onChange={e => setForm(p => ({ ...p, type_cours: e.target.value }))}
            options={TYPES_COURS} />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Heure début" required>
          <Select value={form.heure_debut}
            onChange={e => setForm(p => ({ ...p, heure_debut: e.target.value, heure_fin: CRENEAUX.find(h => h > e.target.value) ?? e.target.value }))}
            options={CRENEAUX.map(h => ({ value: h, label: h }))} />
        </FormField>
        <FormField label="Heure fin" required>
          <Select value={form.heure_fin}
            onChange={e => setForm(p => ({ ...p, heure_fin: e.target.value }))}
            options={heureFinOptions} />
        </FormField>
      </div>

      <FormField label="Salle">
        <Select value={form.salle} onChange={e => setForm(p => ({ ...p, salle: e.target.value }))}
          options={salleOptions} placeholder="Sélectionner une salle (optionnel)..." />
      </FormField>

      <div className="flex items-center gap-2">
        <input type="checkbox" id="recurrent" checked={form.est_recurrent}
          onChange={e => setForm(p => ({ ...p, est_recurrent: e.target.checked }))}
          className="rounded border-gray-300 text-blue-600" />
        <label htmlFor="recurrent" className="text-sm text-gray-700">Cours récurrent (toutes les semaines)</label>
      </div>

      {/* Conflits */}
      {conflits.length > 0 && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg space-y-1">
          {conflits.map((c, i) => (
            <div key={i} className="flex items-center gap-2 text-sm text-red-700">
              <AlertTriangle size={14} />
              <span>{c.message}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2 pt-2">
        <button onClick={onClose}
          className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          Annuler
        </button>
        <button onClick={() => mutation.mutate()}
          disabled={!form.ecue || !form.annee_academique || mutation.isPending}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
          {mutation.isPending ? 'Création...' : !form.annee_academique ? 'Année non définie' : 'Créer le créneau'}
        </button>
      </div>
    </div>
  )
}

// ─── Cellule EDT ──────────────────────────────────────────────────────────────

function CelluleEDT({ item, onDelete, readonly = false }: { item: EDTItem; onDelete: (id: string) => void; readonly?: boolean }) {
  const bg = TYPE_BG[item.type_cours] ?? 'bg-gray-50 border-gray-200 text-gray-800'
  const dot = TYPE_COLORS[item.type_cours] ?? 'bg-gray-400'
  const statutConfig = STATUT_COLORS[item.statut] ?? STATUT_COLORS.BROUILLON
  const StatutIcon = statutConfig.icon

  return (
    <div className={`rounded-lg border p-2 text-xs ${bg} group relative`}>
      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 mb-0.5">
            <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
            <span className="font-bold font-mono truncate">{item.ecue_code}</span>
            <span className="shrink-0 opacity-70">{item.type_cours}</span>
          </div>
          <p className="truncate opacity-80 leading-tight">{item.ecue_intitule}</p>
          {item.enseignant_nom && (
            <p className="truncate opacity-70 leading-tight mt-0.5">{item.enseignant_nom}</p>
          )}
          {item.salle_code && (
            <p className="opacity-60 leading-tight">Salle {item.salle_code}</p>
          )}
          <p className="opacity-60 leading-tight mt-0.5">
            {item.heure_debut.slice(0, 5)}–{item.heure_fin.slice(0, 5)}
          </p>
          <div className={`mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded ${statutConfig.bg} ${statutConfig.text}`}>
            <StatutIcon size={10} />
            <span className="text-[10px] font-medium">{item.statut_display}</span>
          </div>
        </div>
        {!readonly && item.statut === 'BROUILLON' && (
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            aria-label={`Supprimer le créneau ${item.ecue_code} ${item.heure_debut}`}
            title="Supprimer le créneau"
            className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-600 transition-opacity shrink-0">
            <Trash2 size={12} />
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Page principale ──────────────────────────────────────────────────────────

export default function EDTDirecteur() {
  const qc = useQueryClient()
  const { user } = useAuthStore()
  const [modalCreate, setModalCreate] = useState(false)
  const [filterFiliere, setFilterFiliere] = useState('')

  // Année académique active du campus
  const { data: annees } = useQuery({
    queryKey: ['annees-campus'],
    queryFn: async () => {
      const r = await api.get('/core/annees-academiques/', { params: { est_active: 'true' } })
      return (r.data as { results: AnneeAcademique[] }).results ?? []
    },
  })
  const anneeActive = annees?.[0]

  const { data: edt, isLoading, refetch } = useQuery({
    queryKey: ['edt-campus', anneeActive?.id, filterFiliere],
    queryFn: async () => {
      if (!anneeActive?.id) return []
      const params: Record<string, string> = { annee_academique: anneeActive.id }
      if (filterFiliere) params.filiere_code = filterFiliere
      const r = await api.get('/scheduling/edt/', { params })
      return (r.data as { results: EDTItem[] }).results ?? []
    },
    enabled: !!anneeActive?.id,
  })

  // Stats par statut
  const { data: statsStatut } = useQuery({
    queryKey: ['edt-stats', anneeActive?.id],
    queryFn: async () => {
      if (!anneeActive?.id) return {}
      const r = await api.get('/scheduling/edt/stats-statut/', { params: { annee_academique: anneeActive.id } })
      return r.data as Record<string, number>
    },
    enabled: !!anneeActive?.id,
  })

  // Workflow mutations
  const soumettreMutation = useMutation({
    mutationFn: () => api.post('/scheduling/edt/soumettre/', { annee_academique: anneeActive?.id }),
    onSuccess: (r: any) => { toast.success(r.data.message); refetch() },
    onError: () => toast.error('Erreur lors de la soumission'),
  })

  const publierMutation = useMutation({
    mutationFn: () => api.post('/scheduling/edt/publier/', { annee_academique: anneeActive?.id }),
    onSuccess: (r: any) => { toast.success(r.data.message); refetch() },
    onError: () => toast.error('Erreur lors de la publication'),
  })

  // Filières disponibles dans l'EDT
  const { data: filieres } = useQuery({
    queryKey: ['filieres-campus'],
    queryFn: async () => {
      const r = await api.get('/academic/filieres/')
      return (r.data as { results: { id: string; code: string; nom: string }[] }).results ?? []
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/scheduling/edt/${id}/`),
    onSuccess: () => { toast.success('Créneau supprimé'); refetch() },
    onError: () => toast.error('Erreur lors de la suppression'),
  })

  const items = edt ?? []

  // Construire la grille: pour chaque créneau, quels cours par jour
  // On groupe par heure_debut pour les lignes
  const heuresUtilisees = [...new Set(items.map(i => i.heure_debut))].sort()

  // Pour chaque cellule (jour, heure_debut) → liste des cours
  const grille: Record<string, Record<string, EDTItem[]>> = {}
  JOURS.forEach(j => { grille[j] = {} })
  items.forEach(item => {
    if (!grille[item.jour][item.heure_debut]) grille[item.jour][item.heure_debut] = []
    grille[item.jour][item.heure_debut].push(item)
  })

  // Stats
  const nbCours = items.length
  const nbSansEnseignant = items.filter(i => !i.enseignant).length

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Calendar size={22} className="text-blue-600" />
            Emploi du Temps
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {user?.campus?.nom}
            {anneeActive && ` — ${anneeActive.libelle}`}
            {nbCours > 0 && ` — ${nbCours} cours planifié(s)`}
          </p>
        </div>
        <button onClick={() => setModalCreate(true)}
          disabled={!anneeActive}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          title={!anneeActive ? 'Aucune année académique active' : 'Ajouter un cours'}>
          <Plus size={16} /> Ajouter un cours
        </button>
      </div>

      {/* Workflow Stats */}
      {statsStatut && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { key: 'BROUILLON', label: 'Brouillon', color: 'gray' },
            { key: 'SOUMIS', label: 'Soumis', color: 'yellow' },
            { key: 'VALIDE_DG', label: 'Validé DG', color: 'green' },
            { key: 'PUBLIE', label: 'Publié', color: 'blue' },
          ].map(({ key, label, color }) => {
            const count = statsStatut[key] ?? 0
            return (
              <div key={key} className={`bg-${color}-50 border border-${color}-200 rounded-lg p-3`}>
                <p className={`text-2xl font-bold text-${color}-600`}>{count}</p>
                <p className={`text-sm text-${color}-700`}>{label}</p>
              </div>
            )
          })}
        </div>
      )}

      {/* Workflow Actions */}
      <div className="flex gap-2 flex-wrap">
        {(statsStatut?.BROUILLON ?? 0) > 0 && (
          <button onClick={() => soumettreMutation.mutate()}
            disabled={soumettreMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-lg text-sm font-medium hover:bg-yellow-700 disabled:opacity-50">
            <Send size={16} />
            {soumettreMutation.isPending ? 'Envoi...' : 'Soumettre au DG'}
          </button>
        )}
        {(statsStatut?.VALIDE_DG ?? 0) > 0 && (
          <button onClick={() => publierMutation.mutate()}
            disabled={publierMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50">
            <Globe size={16} />
            {publierMutation.isPending ? 'Publication...' : 'Publier (rendre accessible)'}
          </button>
        )}
      </div>

      {/* Alertes */}
      {nbSansEnseignant > 0 && (
        <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-700">
          <AlertTriangle size={16} />
          {nbSansEnseignant} cours sans enseignant assigné — assignez les enseignants dans "Maquettes Campus"
        </div>
      )}

      {!anneeActive && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          Aucune année académique active. Créez-en une dans les paramètres.
        </div>
      )}

      {/* Légende types */}
      <div className="flex gap-3 flex-wrap">
        {TYPES_COURS.map(t => (
          <div key={t.value} className="flex items-center gap-1.5 text-xs text-gray-600">
            <span className={`w-3 h-3 rounded-sm ${TYPE_COLORS[t.value]}`} />
            {t.label.split(' — ')[0]}
          </div>
        ))}
      </div>

      {/* Filtre filière */}
      {(filieres ?? []).length > 0 && (
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setFilterFiliere('')}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              !filterFiliere ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}>
            Toutes filières
          </button>
          {(filieres ?? []).map(f => (
            <button key={f.id} onClick={() => setFilterFiliere(f.code)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                filterFiliere === f.code ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}>
              {f.code}
            </button>
          ))}
        </div>
      )}

      {/* Grille EDT */}
      {isLoading ? (
        <div className="text-center py-12 text-gray-400">Chargement...</div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[900px]">
              {/* En-tête jours */}
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-200 px-3 py-3 text-xs font-semibold text-gray-500 w-20 text-center">
                    Horaire
                  </th>
                  {JOURS.map(j => (
                    <th key={j} className="border border-gray-200 px-3 py-3 text-sm font-semibold text-gray-700 text-center">
                      {JOURS_LABELS[j]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {heuresUtilisees.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="border border-gray-200 px-4 py-16 text-center text-gray-400">
                      <Calendar size={40} className="mx-auto mb-3 opacity-30" />
                      <p>Aucun cours planifié</p>
                      <button onClick={() => setModalCreate(true)}
                        className="mt-2 text-blue-600 text-sm hover:underline">
                        Ajouter le premier cours
                      </button>
                    </td>
                  </tr>
                ) : (
                  heuresUtilisees.map(heure => (
                    <tr key={heure} className="hover:bg-gray-50/50">
                      {/* Colonne horaire */}
                      <td className="border border-gray-200 px-2 py-2 text-xs text-gray-500 text-center font-mono bg-gray-50 w-20">
                        {heure.slice(0, 5)}
                      </td>
                      {/* Colonnes jours */}
                      {JOURS.map(jour => {
                        const cours = grille[jour][heure] ?? []
                        return (
                          <td key={jour} className="border border-gray-200 px-2 py-2 align-top min-h-[80px] min-w-[130px]">
                            <div className="space-y-1">
                              {cours.map(item => (
                                <CelluleEDT
                                  key={item.id}
                                  item={item}
                                  onDelete={id => {
                                    if (confirm('Supprimer ce créneau ?')) deleteMutation.mutate(id)
                                  }}
                                />
                              ))}
                            </div>
                          </td>
                        )
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal création */}
      <Modal open={modalCreate} onClose={() => setModalCreate(false)} title="Ajouter un cours à l'EDT" size="lg">
        <FormCreneau
          onClose={() => setModalCreate(false)}
          onSuccess={() => qc.invalidateQueries({ queryKey: ['edt-campus'] })}
          anneeId={anneeActive?.id ?? ''}
        />
      </Modal>
    </div>
  )
}
