/**
 * Grilles tarifaires - DG / Super Admin
 * Configuration des frais de scolarité par (campus, filière, année, niveau)
 * Modèle backend : FraisScolarite (montant_total, montant_inscription, nb_tranches)
 */

import { useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { DollarSign, Plus, Pencil, Trash2 } from 'lucide-react'
import api from '@/lib/axios'
import { financeAPI } from '@/services/api'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { Badge } from '@/components/ui/Badge'
import toast from 'react-hot-toast'

interface Campus { id: string; code: string; nom: string }
interface AnneeAcademique { id: string; libelle: string; est_active: boolean }
interface Filiere { id: string; code: string; nom: string; grade: 'LICENCE' | 'MASTER' | 'BTS' }
interface FraisScolarite {
  id: string
  campus: string
  campus_nom?: string
  filiere: string
  filiere_code?: string
  annee_academique: string
  annee_libelle?: string
  niveau: string
  montant_total: number | string
  montant_inscription: number | string
  nb_tranches: number
  est_active: boolean
}

const NIVEAUX_PAR_GRADE: Record<string, string[]> = {
  LICENCE: ['L1', 'L2', 'L3'],
  MASTER: ['M1', 'M2'],
  BTS: ['BTS1', 'BTS2'],
}

interface FormState {
  campus: string
  filiere: string
  annee_academique: string
  niveau: string
  montant_total: string
  montant_inscription: string
  nb_tranches: string
  est_active: boolean
}

const EMPTY_FORM: FormState = {
  campus: '',
  filiere: '',
  annee_academique: '',
  niveau: '',
  montant_total: '',
  montant_inscription: '0',
  nb_tranches: '1',
  est_active: true,
}

function FormFrais({
  initial,
  onClose,
  onSuccess,
}: {
  initial?: FraisScolarite | null
  onClose: () => void
  onSuccess: () => void
}) {
  const isEdit = !!initial?.id
  const [form, setForm] = useState<FormState>(
    initial
      ? {
          campus: initial.campus,
          filiere: initial.filiere,
          annee_academique: initial.annee_academique,
          niveau: initial.niveau,
          montant_total: String(initial.montant_total ?? ''),
          montant_inscription: String(initial.montant_inscription ?? '0'),
          nb_tranches: String(initial.nb_tranches ?? 1),
          est_active: initial.est_active,
        }
      : EMPTY_FORM,
  )

  const { data: campusList } = useQuery({
    queryKey: ['campus-list'],
    queryFn: () => api.get('/core/campus/').then(r => (r.data.results ?? r.data) as Campus[]),
  })

  const { data: anneesList } = useQuery({
    queryKey: ['annees-list'],
    queryFn: () => api.get('/core/annees-academiques/').then(r => (r.data.results ?? r.data) as AnneeAcademique[]),
  })

  const { data: filieresList } = useQuery({
    queryKey: ['filieres-list'],
    queryFn: () => api.get('/academic/filieres/').then(r => (r.data.results ?? r.data) as Filiere[]),
  })

  const filiereSelected = useMemo(
    () => filieresList?.find(f => f.id === form.filiere) ?? null,
    [filieresList, form.filiere],
  )
  const niveauxDispo = filiereSelected ? NIVEAUX_PAR_GRADE[filiereSelected.grade] ?? [] : []

  const mutation = useMutation({
    mutationFn: () => {
      const data = {
        campus: form.campus,
        filiere: form.filiere,
        annee_academique: form.annee_academique,
        niveau: form.niveau,
        montant_total: Number(form.montant_total) || 0,
        montant_inscription: Number(form.montant_inscription) || 0,
        nb_tranches: Number(form.nb_tranches) || 1,
        est_active: form.est_active,
      }
      return isEdit
        ? financeAPI.updateFrais(initial!.id, data)
        : financeAPI.createFrais(data)
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Grille mise à jour' : 'Grille créée')
      onSuccess()
      onClose()
    },
    onError: (e: { response?: { data?: Record<string, unknown> } }) => {
      const errors = e.response?.data ?? {}
      const messages = Object.entries(errors).map(([key, val]) => {
        const text = Array.isArray(val) ? val.join(', ') : String(val)
        return `${key} : ${text}`
      })
      toast.error(messages.join(' | ') || 'Erreur lors de l\'enregistrement')
    },
  })

  const isValid =
    form.campus && form.filiere && form.annee_academique && form.niveau && Number(form.montant_total) > 0

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Campus" required>
          <Select
            value={form.campus}
            onChange={e => setForm(p => ({ ...p, campus: e.target.value }))}
            options={[
              { value: '', label: 'Sélectionner...' },
              ...(campusList ?? []).map(c => ({ value: c.id, label: `${c.code} — ${c.nom}` })),
            ]}
          />
        </FormField>
        <FormField label="Année académique" required>
          <Select
            value={form.annee_academique}
            onChange={e => setForm(p => ({ ...p, annee_academique: e.target.value }))}
            options={[
              { value: '', label: 'Sélectionner...' },
              ...(anneesList ?? []).map(a => ({
                value: a.id,
                label: a.est_active ? `${a.libelle} (active)` : a.libelle,
              })),
            ]}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Filière" required>
          <Select
            value={form.filiere}
            onChange={e => setForm(p => ({ ...p, filiere: e.target.value, niveau: '' }))}
            options={[
              { value: '', label: 'Sélectionner...' },
              ...(filieresList ?? []).map(f => ({ value: f.id, label: `${f.code} — ${f.nom}` })),
            ]}
          />
        </FormField>
        <FormField label="Niveau" required hint={filiereSelected ? `Grade : ${filiereSelected.grade}` : 'Choisir une filière d\'abord'}>
          <Select
            value={form.niveau}
            onChange={e => setForm(p => ({ ...p, niveau: e.target.value }))}
            options={[
              { value: '', label: 'Sélectionner...' },
              ...niveauxDispo.map(n => ({ value: n, label: n })),
            ]}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <FormField label="Montant total (FCFA)" required>
          <Input
            type="number"
            min="0"
            value={form.montant_total}
            onChange={e => setForm(p => ({ ...p, montant_total: e.target.value }))}
            placeholder="750000"
          />
        </FormField>
        <FormField label="Inscription (FCFA)" hint="Inclus dans le total">
          <Input
            type="number"
            min="0"
            value={form.montant_inscription}
            onChange={e => setForm(p => ({ ...p, montant_inscription: e.target.value }))}
            placeholder="50000"
          />
        </FormField>
        <FormField label="Nb tranches">
          <Input
            type="number"
            min="1"
            value={form.nb_tranches}
            onChange={e => setForm(p => ({ ...p, nb_tranches: e.target.value }))}
          />
        </FormField>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="frais_actif"
          checked={form.est_active}
          onChange={e => setForm(p => ({ ...p, est_active: e.target.checked }))}
          className="rounded border-gray-300 text-blue-600"
        />
        <label htmlFor="frais_actif" className="text-sm text-gray-700">Grille active</label>
      </div>

      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={!isValid || mutation.isPending}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {mutation.isPending ? '...' : isEdit ? 'Enregistrer' : 'Créer la grille'}
        </button>
      </div>
    </div>
  )
}

export default function GrillesTarifaires() {
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<FraisScolarite | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<FraisScolarite | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['frais'],
    queryFn: () => financeAPI.listFrais({}).then(r => r.data),
  })

  const grilles: FraisScolarite[] = data?.results ?? data ?? []

  const deleteMutation = useMutation({
    mutationFn: (id: string) => financeAPI.deleteFrais(id),
    onSuccess: () => {
      toast.success('Grille supprimée')
      setConfirmDelete(null)
      queryClient.invalidateQueries({ queryKey: ['frais'] })
    },
    onError: (e: { response?: { data?: { detail?: string } } }) => {
      toast.error(e.response?.data?.detail ?? 'Suppression impossible (dossiers liés)')
    },
  })

  const openCreate = () => {
    setEditing(null)
    setShowModal(true)
  }

  const openEdit = (frais: FraisScolarite) => {
    setEditing(frais)
    setShowModal(true)
  }

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-blue-600" />
            Grilles Tarifaires
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Configuration des frais de scolarité par campus / filière / niveau — {grilles.length} grille(s)
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Nouvelle grille
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        {isLoading ? (
          <div className="p-8 text-center text-gray-400">Chargement...</div>
        ) : grilles.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <DollarSign size={40} className="mx-auto mb-3 opacity-30" />
            <p>Aucune grille tarifaire</p>
            <button type="button" onClick={openCreate} className="mt-2 text-blue-600 text-sm hover:underline">
              Créer la première grille
            </button>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Campus</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Filière</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Année</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Niveau</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Inscription</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Tranches</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Statut</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {grilles.map(f => (
                <tr key={f.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-700">{f.campus_nom ?? '—'}</td>
                  <td className="px-4 py-3 font-mono text-blue-700">{f.filiere_code ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{f.annee_libelle ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{f.niveau}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">
                    {Number(f.montant_total).toLocaleString()} FCFA
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600">
                    {Number(f.montant_inscription).toLocaleString()} FCFA
                  </td>
                  <td className="px-4 py-3 text-center text-gray-600">{f.nb_tranches}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={f.est_active ? 'green' : 'gray'}>
                      {f.est_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(f)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Modifier"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(f)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editing ? 'Modifier la grille' : 'Nouvelle grille tarifaire'}
        size="lg"
      >
        <FormFrais
          initial={editing}
          onClose={() => setShowModal(false)}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ['frais'] })}
        />
      </Modal>

      {confirmDelete && (
        <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Supprimer la grille" size="md">
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
              <Trash2 className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
              <div className="text-sm text-red-800">
                <p className="font-medium">
                  Confirmer la suppression de la grille{' '}
                  <span className="font-mono">
                    {confirmDelete.filiere_code} {confirmDelete.niveau}
                  </span>{' '}
                  ({confirmDelete.annee_libelle}) ?
                </p>
                <p className="mt-1 text-red-700">
                  Action irréversible. La suppression échouera si des dossiers étudiants y sont rattachés.
                  Préférez la <strong>désactivation</strong> si la grille a un historique.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(confirmDelete.id)}
                disabled={deleteMutation.isPending}
                className="flex-1 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Suppression…' : 'Supprimer définitivement'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
