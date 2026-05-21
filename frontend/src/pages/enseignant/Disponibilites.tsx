/**
 * Disponibilités - Enseignant
 * Story 5.1: Déclarer ses disponibilités pour le planning EDT
 * Grille semaine Lundi-Samedi, créneaux 2h, 07h-19h
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Calendar, Plus, Trash2, Clock } from 'lucide-react'
import api from '@/lib/axios'
import { Modal } from '@/components/ui/Modal'
import { FormField, Select, Input } from '@/components/ui/FormField'
import { Badge } from '@/components/ui/Badge'
import { ErrorState, parseApiError } from '@/components/ui/ErrorState'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'
import toast from 'react-hot-toast'

interface Disponibilite {
  id: string
  enseignant: string
  enseignant_nom: string
  annee_academique: string
  jour: string
  jour_display: string
  heure_debut: string
  heure_fin: string
  type_disponibilite: string
  type_display: string
  motif: string
  date_creation: string
}

interface AnneeAcademique { id: string; libelle: string; est_active: boolean }

const JOURS = ['LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI']
const JOURS_LABELS: Record<string, string> = {
  LUNDI: 'Lundi', MARDI: 'Mardi', MERCREDI: 'Mercredi',
  JEUDI: 'Jeudi', VENDREDI: 'Vendredi', SAMEDI: 'Samedi',
}

const TYPE_DISPO = [
  { value: 'DISPONIBLE', label: 'Disponible', color: 'bg-green-100 text-green-700 border-green-200' },
  { value: 'INDISPONIBLE', label: 'Indisponible', color: 'bg-red-100 text-red-700 border-red-200' },
  { value: 'PREFERE', label: 'Préféré', color: 'bg-blue-100 text-blue-700 border-blue-200' },
]

const CRENEAUX = [
  '07:00', '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00', '17:00', '18:00',
]

function FormDispo({
  onClose, onSuccess, annees,
}: {
  onClose: () => void
  onSuccess: () => void
  annees: AnneeAcademique[]
}) {
  const anneeActive = annees.find(a => a.est_active)
  const [form, setForm] = useState({
    jour: 'LUNDI',
    heure_debut: '08:00',
    heure_fin: '10:00',
    type_disponibilite: 'DISPONIBLE',
    motif: '',
    annee_academique: anneeActive?.id ?? '',
  })

  const mutation = useMutation({
    mutationFn: () => api.post('/scheduling/disponibilites/', form),
    onSuccess: () => { toast.success('Disponibilité enregistrée'); onSuccess(); onClose() },
    onError: (e: { response?: { data?: Record<string, string[]> } }) => {
      const msg = Object.values(e.response?.data ?? {}).flat()[0] ?? 'Erreur'
      toast.error(String(msg))
    },
  })

  const anneeOptions = annees.map(a => ({ value: a.id, label: a.libelle }))
  const jourOptions = JOURS.map(j => ({ value: j, label: JOURS_LABELS[j] }))
  const heureOptions = CRENEAUX.map(h => ({ value: h, label: h }))
  const typeOptions = TYPE_DISPO.map(t => ({ value: t.value, label: t.label }))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Jour" required>
          <Select value={form.jour} onChange={e => setForm(p => ({ ...p, jour: e.target.value }))}
            options={jourOptions} />
        </FormField>
        <FormField label="Type" required>
          <Select value={form.type_disponibilite}
            onChange={e => setForm(p => ({ ...p, type_disponibilite: e.target.value }))}
            options={typeOptions} />
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Heure début" required>
          <Select value={form.heure_debut}
            onChange={e => setForm(p => ({ ...p, heure_debut: e.target.value }))}
            options={heureOptions} />
        </FormField>
        <FormField label="Heure fin" required>
          <Select value={form.heure_fin}
            onChange={e => setForm(p => ({ ...p, heure_fin: e.target.value }))}
            options={CRENEAUX.filter(h => h > form.heure_debut).map(h => ({ value: h, label: h }))} />
        </FormField>
      </div>
      <FormField label="Année académique" required>
        <Select value={form.annee_academique}
          onChange={e => setForm(p => ({ ...p, annee_academique: e.target.value }))}
          options={anneeOptions} placeholder="Sélectionner..." />
      </FormField>
      <FormField label="Motif (optionnel)" hint="Ex: Cours à l'université voisine">
        <Input value={form.motif} onChange={e => setForm(p => ({ ...p, motif: e.target.value }))}
          placeholder="Motif optionnel..." />
      </FormField>
      <div className="flex gap-2 pt-2">
        <button onClick={onClose}
          className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          Annuler
        </button>
        <button onClick={() => mutation.mutate()}
          disabled={!form.annee_academique || mutation.isPending}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
          {mutation.isPending ? '...' : 'Enregistrer'}
        </button>
      </div>
    </div>
  )
}

export default function Disponibilites() {
  const qc = useQueryClient()
  const [modalCreate, setModalCreate] = useState(false)
  const [filterJour, setFilterJour] = useState('')

  const { data: dispos, isLoading } = useQuery({
    queryKey: ['mes-dispos', filterJour],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (filterJour) params.jour = filterJour
      const r = await api.get('/scheduling/disponibilites/', { params })
      return (r.data as { results: Disponibilite[] }).results ?? []
    },
  })

  const { data: annees } = useQuery({
    queryKey: ['annees-academiques'],
    queryFn: async () => {
      const r = await api.get('/core/annees-academiques/')
      return (r.data as { results: AnneeAcademique[] }).results ?? []
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/scheduling/disponibilites/${id}/`),
    onSuccess: () => { toast.success('Disponibilité supprimée'); qc.invalidateQueries({ queryKey: ['mes-dispos'] }) },
    onError: () => toast.error('Erreur lors de la suppression'),
  })

  const liste = dispos ?? []
  const anneesList = annees ?? []

  // Grouper par jour
  const parJour = JOURS.reduce((acc, j) => {
    acc[j] = liste.filter(d => d.jour === j).sort((a, b) => a.heure_debut.localeCompare(b.heure_debut))
    return acc
  }, {} as Record<string, Disponibilite[]>)

  const joursAfficher = filterJour ? [filterJour] : JOURS

  const getTypeStyle = (type: string) =>
    TYPE_DISPO.find(t => t.value === type)?.color ?? 'bg-gray-100 text-gray-600 border-gray-200'

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Calendar size={22} className="text-blue-600" />
            Mes Disponibilités
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Déclarez vos disponibilités pour la planification de l'EDT
          </p>
        </div>
        <button onClick={() => setModalCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> Ajouter
        </button>
      </div>

      {/* Légende */}
      <div className="flex gap-3 flex-wrap">
        {TYPE_DISPO.map(t => (
          <span key={t.value} className={`text-xs px-3 py-1 rounded-full border font-medium ${t.color}`}>
            {t.label}
          </span>
        ))}
      </div>

      {/* Filtres jours */}
      <div className="flex gap-2 flex-wrap">
        <button onClick={() => setFilterJour('')}
          className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
            !filterJour ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}>
          Toute la semaine
        </button>
        {JOURS.map(j => (
          <button key={j} onClick={() => setFilterJour(j === filterJour ? '' : j)}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              filterJour === j ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}>
            {JOURS_LABELS[j]}
            {parJour[j]?.length > 0 && (
              <span className="ml-1.5 text-xs opacity-70">({parJour[j].length})</span>
            )}
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingState rows={3} message="Chargement des disponibilités..." />
      ) : liste.length === 0 ? (
        <EmptyState
          variant="edt"
          title="Aucune disponibilité déclarée"
          description="Déclarez vos créneaux disponibles pour que le Directeur puisse planifier l'EDT."
          action={
            <button onClick={() => setModalCreate(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
              Déclarer une disponibilité
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {joursAfficher.map(jour => {
            const items = parJour[jour] ?? []
            if (!filterJour && items.length === 0) return null
            return (
              <div key={jour} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="px-5 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                  <h3 className="font-semibold text-gray-800">{JOURS_LABELS[jour]}</h3>
                  <span className="text-xs text-gray-500">{items.length} créneau(x)</span>
                </div>
                {items.length === 0 ? (
                  <div className="px-5 py-4 text-sm text-gray-400 italic">Aucune disponibilité</div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {items.map(d => (
                      <div key={d.id} className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50">
                        <div className="flex items-center gap-1.5 text-sm text-gray-600 w-28 shrink-0">
                          <Clock size={14} className="text-gray-400" />
                          {d.heure_debut.slice(0, 5)} – {d.heure_fin.slice(0, 5)}
                        </div>
                        <div className="flex-1">
                          <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${getTypeStyle(d.type_disponibilite)}`}>
                            {d.type_display}
                          </span>
                          {d.motif && (
                            <span className="ml-2 text-xs text-gray-500">{d.motif}</span>
                          )}
                        </div>
                        <span className="text-xs text-gray-400 shrink-0">{d.annee_academique}</span>
                        <button onClick={() => {
                          if (confirm('Supprimer cette disponibilité ?')) deleteMutation.mutate(d.id)
                        }}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 shrink-0">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <Modal open={modalCreate} onClose={() => setModalCreate(false)} title="Déclarer une disponibilité">
        <FormDispo
          onClose={() => setModalCreate(false)}
          onSuccess={() => qc.invalidateQueries({ queryKey: ['mes-dispos'] })}
          annees={anneesList}
        />
      </Modal>
    </div>
  )
}
