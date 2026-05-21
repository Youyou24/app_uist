/**
 * Assignation Cours → Enseignant + Emploi du Temps
 * Directeur: assigne un cours (ECUE) à un enseignant et planifie les créneaux EDT
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { UserCheck, Calendar, AlertTriangle, CheckCircle } from 'lucide-react'
import api from '@/lib/axios'
import { useAuthStore } from '@/stores/authStore'
import { Modal } from '@/components/ui/Modal'
import { FormField, Select } from '@/components/ui/FormField'
import { Badge } from '@/components/ui/Badge'
import toast from 'react-hot-toast'

interface ECUECampus {
  id: string
  code_ecue: string
  intitule: string
  credits: number
  semestre: number
  ue_code: string
  filiere_code: string
  maquette_campus_id: string
  maquette_statut: string
  enseignant: string | null
  enseignant_nom: string | null
  heures_cm: number
  heures_td: number
  heures_tp: number
}

interface Enseignant {
  id: string
  full_name: string
  matricule: string
}

const JOURS = [
  { value: 'LUNDI', label: 'Lundi' },
  { value: 'MARDI', label: 'Mardi' },
  { value: 'MERCREDI', label: 'Mercredi' },
  { value: 'JEUDI', label: 'Jeudi' },
  { value: 'VENDREDI', label: 'Vendredi' },
  { value: 'SAMEDI', label: 'Samedi' },
]

const TYPES_COURS = [
  { value: 'CM', label: 'CM — Cours Magistral' },
  { value: 'TD', label: 'TD — Travaux Dirigés' },
  { value: 'TP', label: 'TP — Travaux Pratiques' },
  { value: 'EXAMEN', label: 'Examen' },
  { value: 'RATTRAPAGE', label: 'Rattrapage' },
]

const CRENEAUX = [
  '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00',
  '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00',
  '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00',
]

function FormAssignation({
  ecue, anneeId, maquetteId, onClose, onSuccess,
}: {
  ecue: ECUECampus
  anneeId: string
  maquetteId: string
  onClose: () => void
  onSuccess: () => void
}) {
  const qc = useQueryClient()
  const [enseignantId, setEnseignantId] = useState(ecue.enseignant ?? '')
  const [ajouterCreneau, setAjouterCreneau] = useState(false)
  const [creneau, setCreneau] = useState({
    jour: 'LUNDI', heure_debut: '08:00', heure_fin: '10:00',
    type_cours: 'CM', salle: '', est_recurrent: true,
  })
  const [conflits, setConflits] = useState<{ type: string; message: string }[]>([])

  const { data: enseignants } = useQuery({
    queryKey: ['enseignants-users'],
    queryFn: async () => {
      const r = await api.get('/auth/users/', { params: { role: 'ENSEIGNANT' } })
      return (r.data as { results: Enseignant[] }).results ?? []
    },
  })

  const { data: salles } = useQuery({
    queryKey: ['salles-campus'],
    queryFn: async () => {
      const r = await api.get('/core/salles/')
      return (r.data as { results: { id: string; code_salle: string; nom_salle: string; capacite: number }[] }).results ?? []
    },
  })

  const assignerMutation = useMutation({
    mutationFn: () =>
      api.post(`/maquettes/campus/${maquetteId}/assigner-enseignant/`, {
        ecue_id: ecue.id,
        enseignant_id: enseignantId,
      }),
    onSuccess: () => {
      toast.success(`Enseignant assigné à ${ecue.code_ecue}`)
      qc.invalidateQueries({ queryKey: ['ecues-campus-edt'] })
      qc.invalidateQueries({ queryKey: ['ecues-campus-assignation'] })
    },
    onError: (e: { response?: { data?: { error?: string } } }) =>
      toast.error(e.response?.data?.error ?? 'Erreur assignation'),
  })

  const creneauMutation = useMutation({
    mutationFn: () =>
      api.post('/scheduling/edt/', {
        ecue: ecue.id, annee_academique: anneeId,
        jour: creneau.jour, heure_debut: creneau.heure_debut, heure_fin: creneau.heure_fin,
        type_cours: creneau.type_cours, salle: creneau.salle || null,
        est_recurrent: creneau.est_recurrent,
      }),
    onSuccess: () => {
      toast.success('Créneau EDT créé')
      setConflits([])
      qc.invalidateQueries({ queryKey: ['edt-campus'] })
      onSuccess()
      onClose()
    },
    onError: (e: { response?: { data?: { conflits?: { type: string; message: string }[]; error?: string } } }) => {
      const d = e.response?.data
      if (d?.conflits?.length) { setConflits(d.conflits); toast.error('Conflit détecté') }
      else toast.error(d?.error ?? 'Erreur création créneau')
    },
  })

  const handleSave = async () => {
    if (enseignantId && enseignantId !== ecue.enseignant) {
      await assignerMutation.mutateAsync().catch(() => null)
    }
    if (ajouterCreneau) {
      creneauMutation.mutate()
    } else {
      onSuccess()
      onClose()
    }
  }

  const enseignantOptions = (enseignants ?? []).map(e => ({
    value: e.id, label: `${e.full_name} (${e.matricule})`,
  }))
  const salleOptions = (salles ?? []).map(s => ({
    value: s.id, label: `${s.code_salle} — ${s.nom_salle} (${s.capacite} pl.)`,
  }))
  const heureFinOptions = CRENEAUX.filter(h => h > creneau.heure_debut).map(h => ({ value: h, label: h }))

  return (
    <div className="space-y-4">
      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm">
        <div className="flex items-center justify-between">
          <div>
            <span className="font-mono font-bold text-blue-700">{ecue.code_ecue}</span>
            <span className="text-gray-700 ml-2">{ecue.intitule}</span>
          </div>
          <Badge variant="blue">{ecue.credits} cr.</Badge>
        </div>
        <p className="text-xs text-gray-500 mt-1">
          {ecue.filiere_code} · S{ecue.semestre} · CM:{ecue.heures_cm}h TD:{ecue.heures_td}h TP:{ecue.heures_tp}h
        </p>
      </div>

      <FormField label="Enseignant responsable" required>
        <Select value={enseignantId} onChange={e => setEnseignantId(e.target.value)}
          options={enseignantOptions} placeholder="Sélectionner un enseignant..." />
      </FormField>

      {ecue.enseignant_nom && (
        <div className="flex items-center gap-2 text-sm text-green-600">
          <CheckCircle size={14} />
          <span>Actuellement : {ecue.enseignant_nom}</span>
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        <input type="checkbox" id="ajouter-creneau" checked={ajouterCreneau}
          onChange={e => setAjouterCreneau(e.target.checked)}
          className="rounded border-gray-300 text-blue-600" />
        <label htmlFor="ajouter-creneau" className="text-sm text-gray-700 flex items-center gap-1">
          <Calendar size={14} /> Ajouter aussi un créneau à l'emploi du temps
        </label>
      </div>

      {ajouterCreneau && (
        <div className="space-y-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Jour" required>
              <Select value={creneau.jour} onChange={e => setCreneau(p => ({ ...p, jour: e.target.value }))} options={JOURS} />
            </FormField>
            <FormField label="Type de cours" required>
              <Select value={creneau.type_cours} onChange={e => setCreneau(p => ({ ...p, type_cours: e.target.value }))} options={TYPES_COURS} />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Heure début" required>
              <Select value={creneau.heure_debut}
                onChange={e => setCreneau(p => ({ ...p, heure_debut: e.target.value, heure_fin: CRENEAUX.find(h => h > e.target.value) ?? e.target.value }))}
                options={CRENEAUX.map(h => ({ value: h, label: h }))} />
            </FormField>
            <FormField label="Heure fin" required>
              <Select value={creneau.heure_fin} onChange={e => setCreneau(p => ({ ...p, heure_fin: e.target.value }))} options={heureFinOptions} />
            </FormField>
          </div>
          <FormField label="Salle">
            <Select value={creneau.salle} onChange={e => setCreneau(p => ({ ...p, salle: e.target.value }))}
              options={salleOptions} placeholder="Sélectionner une salle (optionnel)..." />
          </FormField>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="recurrent" checked={creneau.est_recurrent}
              onChange={e => setCreneau(p => ({ ...p, est_recurrent: e.target.checked }))}
              className="rounded border-gray-300 text-blue-600" />
            <label htmlFor="recurrent" className="text-sm text-gray-700">Cours récurrent (toutes les semaines)</label>
          </div>
          {conflits.length > 0 && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg space-y-1">
              {conflits.map((c, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-red-700">
                  <AlertTriangle size={14} /><span>{c.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2 pt-2">
        <button onClick={onClose} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
        <button onClick={handleSave} disabled={!enseignantId || assignerMutation.isPending || creneauMutation.isPending}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
          {assignerMutation.isPending || creneauMutation.isPending ? 'Enregistrement...' : 'Enregistrer'}
        </button>
      </div>
    </div>
  )
}

export default function AssignationCoursEnseignant() {
  const qc = useQueryClient()
  const { user } = useAuthStore()
  const [selected, setSelected] = useState<ECUECampus | null>(null)
  const [filterFiliere, setFilterFiliere] = useState('')
  const [filterSemestre, setFilterSemestre] = useState('')

  const { data: annees } = useQuery({
    queryKey: ['annees-actives'],
    queryFn: async () => {
      const r = await api.get('/core/annees-academiques/', { params: { est_active: 'true' } })
      return (r.data as { results: { id: string; libelle: string }[] }).results ?? []
    },
  })
  const anneeActive = annees?.[0]

  const { data: ecues, isLoading, refetch } = useQuery({
    queryKey: ['ecues-campus-assignation'],
    queryFn: async () => {
      const r = await api.get('/maquettes/campus/ecues_disponibles/')
      return (r.data as { results: ECUECampus[] }).results ?? []
    },
  })

  const liste = (ecues ?? []).filter(e => {
    if (filterFiliere && e.filiere_code !== filterFiliere) return false
    if (filterSemestre && String(e.semestre) !== filterSemestre) return false
    return true
  })

  const filieres = [...new Set((ecues ?? []).map(e => e.filiere_code))]
  const nbSansEnseignant = (ecues ?? []).filter(e => !e.enseignant).length

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <UserCheck size={22} className="text-blue-600" />
            Assignation Cours — Enseignants
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {user?.campus?.nom} — Assignez les enseignants aux cours et planifiez l'EDT
          </p>
        </div>
      </div>

      {nbSansEnseignant > 0 && (
        <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-700">
          <AlertTriangle size={16} />
          {nbSansEnseignant} cours sans enseignant assigné
        </div>
      )}

      {!anneeActive && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          Aucune année académique active. Créez-en une dans les paramètres.
        </div>
      )}

      <div className="flex gap-2 flex-wrap">
        <button onClick={() => setFilterFiliere('')}
          className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${!filterFiliere ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
          Toutes filières
        </button>
        {filieres.map(f => (
          <button key={f} onClick={() => setFilterFiliere(f)}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${filterFiliere === f ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
            {f}
          </button>
        ))}
        <div className="ml-auto flex gap-2">
          {['', '1', '2'].map(s => (
            <button key={s} onClick={() => setFilterSemestre(s)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${filterSemestre === s ? 'bg-gray-700 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              {s === '' ? 'S1+S2' : `S${s}`}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-400">Chargement...</div>
        ) : liste.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <p>Aucun cours disponible.</p>
            <p className="text-xs mt-1">Créez d'abord une maquette campus depuis une maquette institutionnelle publiée par le DG.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Code', 'Cours', 'Filière', 'Sem.', 'Heures', 'Enseignant', 'Action'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {liste.map(ecue => (
                <tr key={ecue.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs text-blue-600">{ecue.code_ecue}</td>
                  <td className="px-4 py-3">
                    <p className="text-gray-800">{ecue.intitule}</p>
                    <p className="text-xs text-gray-400">{ecue.ue_code}</p>
                  </td>
                  <td className="px-4 py-3"><Badge variant="blue">{ecue.filiere_code}</Badge></td>
                  <td className="px-4 py-3 text-center"><Badge variant="purple">S{ecue.semestre}</Badge></td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    CM:{ecue.heures_cm}h TD:{ecue.heures_td}h TP:{ecue.heures_tp}h
                  </td>
                  <td className="px-4 py-3">
                    {ecue.enseignant_nom ? (
                      <span className="flex items-center gap-1 text-sm text-green-600">
                        <CheckCircle size={14} /> {ecue.enseignant_nom}
                      </span>
                    ) : (
                      <span className="text-sm text-orange-500">Non assigné</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => setSelected(ecue)}
                      className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 px-2 py-1 border border-blue-200 rounded-lg">
                      <UserCheck size={12} />
                      {ecue.enseignant_nom ? 'Modifier' : 'Assigner'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selected && (
        <Modal open={!!selected} onClose={() => setSelected(null)}
          title={`Assigner — ${selected.code_ecue}`} size="lg">
          <FormAssignation
            ecue={selected}
            anneeId={anneeActive?.id ?? ''}
            maquetteId={selected.maquette_campus_id}
            onClose={() => setSelected(null)}
            onSuccess={() => { refetch(); setSelected(null) }}
          />
        </Modal>
      )}
    </div>
  )
}
