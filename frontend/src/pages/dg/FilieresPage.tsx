/**
 * Gestion Filières - DG
 * E01-S04: CRUD filières (DAWM, DROIT, GEC...) avec campus autorisés
 * Basé sur epics-v2.md E01-S04 et stories-completes.md
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, BookOpen, Power, Trash2 } from 'lucide-react'
import { filieresAPI } from '@/services/api'
import api from '@/lib/axios'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { Badge } from '@/components/ui/Badge'
import type { Filiere } from '@/types'
import toast from 'react-hot-toast'

const GRADES = [
  { value: 'LICENCE', label: 'Licence (L1-L3)' },
  { value: 'MASTER', label: 'Master (M1-M2)' },
  { value: 'BTS', label: 'BTS' },
]

const GRADE_LABEL_FRAIS: Record<string, string> = {
  LICENCE: 'Frais scolarité annuels — Licence (FCFA)',
  MASTER: 'Frais scolarité annuels — Master (FCFA)',
  BTS: 'Frais scolarité annuels — BTS (FCFA)',
}

const GRADE_PLACEHOLDER_FRAIS: Record<string, string> = {
  LICENCE: '750000',
  MASTER: '1200000',
  BTS: '600000',
}

interface Campus { id: string; code: string; nom: string }

function FormFiliere({
  initial, onClose, onSuccess
}: {
  initial?: Partial<Filiere>
  onClose: () => void
  onSuccess: () => void
}) {
  const isEdit = !!initial?.id
  const [form, setForm] = useState({
    code: initial?.code ?? '',
    nom: initial?.nom ?? '',
    grade: initial?.grade ?? 'LICENCE',
    frais_scolarite_annuel: String((initial as Filiere & { frais_scolarite_annuel?: number })?.frais_scolarite_annuel ?? ''),
    est_active: initial?.est_active !== false,
  })
  const [campusSelectionnes, setCampusSelectionnes] = useState<string[]>(
    Array.isArray((initial as any)?.campus) ? ((initial as any).campus as Campus[]).map(c => c.id) : []
  )

  const [niveauxSelectionnes, setNiveauxSelectionnes] = useState<string[]>(
    // backend attend `niveaux` (liste d'IDs NiveauEtude)
    Array.isArray((initial as any)?.niveaux) ? ((initial as any).niveaux as { id: string }[]).map(n => n.id) : []
  )

  const { data: campusList } = useQuery({
    queryKey: ['campus-list'],
    queryFn: () => api.get('/core/campus/').then((r: { data: { results: Campus[] } }) => r.data.results),
  })

  const { data: niveauxList } = useQuery({
    queryKey: ['niveaux'],
    queryFn: () => api.get('/academic/niveaux/').then((r: { data: { results: any[] } }) => r.data.results),
  })

  const niveauxOptions = (niveauxList ?? []).filter(n => {
    if (form.grade === 'LICENCE') return n.diplome === 'LICENCE'
    if (form.grade === 'MASTER') return n.diplome === 'MASTER'
    if (form.grade === 'BTS') return n.diplome === 'BTS'
    return true
  })

  const toggleNiveau = (id: string) =>
    setNiveauxSelectionnes(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])


  const mutation = useMutation({
    mutationFn: () => {
      const data = {
        code: form.code.toUpperCase(),
        nom: form.nom,
        grade: form.grade,
        frais_scolarite_annuel: Number(form.frais_scolarite_annuel) || 0,
        est_active: form.est_active,
        campus: campusSelectionnes,
        niveaux: niveauxSelectionnes,
      }
      return isEdit
        ? filieresAPI.update(initial!.id!, data)
        : filieresAPI.create(data)
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Filière mise à jour' : 'Filière créée')
      onSuccess()
      onClose()
    },
    onError: (e: { response?: { data?: Record<string, string[]> } }) => {
      const msg = Object.values(e.response?.data ?? {}).flat()[0] ?? 'Erreur'
      toast.error(String(msg))
    },
  })

  const toggleCampus = (id: string) =>
    setCampusSelectionnes(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Code filière" required hint="Ex: DAWM, DRT, GEC">
          <Input value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))}
            placeholder="DAWM" maxLength={10} disabled={isEdit} />
        </FormField>
        <FormField label="Grade" required>
          <Select value={form.grade} onChange={e => setForm(p => ({ ...p, grade: e.target.value as 'LICENCE' | 'MASTER' | 'BTS' }))}
            options={GRADES} />
        </FormField>
      </div>
      <FormField label="Nom complet" required>
        <Input value={form.nom} onChange={e => setForm(p => ({ ...p, nom: e.target.value }))}
          placeholder="Ex: Développement d'Applications Web et Mobile" />
      </FormField>
      <FormField
        label={GRADE_LABEL_FRAIS[form.grade] ?? 'Frais scolarité annuels (FCFA)'}
        hint="Montant appliqué selon le grade — modifiable par campus">
        <Input type="number" min="0" value={form.frais_scolarite_annuel}
          onChange={e => setForm(p => ({ ...p, frais_scolarite_annuel: e.target.value }))}
          placeholder={GRADE_PLACEHOLDER_FRAIS[form.grade] ?? '750000'} />
      </FormField>

      {/* Campus autorisés */}
      <FormField label="Campus autorisés" required hint="Sélectionnez au moins un campus">
        <div className="space-y-2 mt-1">
          {(campusList ?? []).map((c: Campus) => (
            <label key={c.id} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={campusSelectionnes.includes(c.id)}
                onChange={() => toggleCampus(c.id)}
                className="rounded border-gray-300 text-blue-600" />
              <span className="text-sm text-gray-700">
                <span className="font-mono text-blue-600">{c.code}</span> — {c.nom}
              </span>
            </label>
          ))}
          {(campusList ?? []).length === 0 && (
            <p className="text-xs text-gray-400">Aucun campus disponible</p>
          )}
          {campusSelectionnes.length === 0 && (campusList ?? []).length > 0 && (
            <p className="text-xs text-red-500">Au moins un campus doit être sélectionné</p>
          )}
        </div>
      </FormField>

      <div className="flex items-center gap-2">
        <input type="checkbox" id="est_active" checked={form.est_active}
          onChange={e => setForm(p => ({ ...p, est_active: e.target.checked }))}
          className="rounded border-gray-300 text-blue-600" />
        <label htmlFor="est_active" className="text-sm text-gray-700">Filière active</label>
      </div>

      <div className="flex gap-2 pt-2">
        <button onClick={onClose} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          Annuler
        </button>
        <button onClick={() => mutation.mutate()}
          disabled={!form.code || !form.nom || campusSelectionnes.length === 0 || mutation.isPending}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
          {mutation.isPending ? '...' : isEdit ? 'Enregistrer' : 'Créer la filière'}
        </button>
      </div>
    </div>
  )
}

export default function FilieresPage() {
  const qc = useQueryClient()
  const [modalCreate, setModalCreate] = useState(false)
  const [editFiliere, setEditFiliere] = useState<Filiere | null>(null)
  const [deleteFiliere, setDeleteFiliere] = useState<Filiere | null>(null)
  const [filterGrade, setFilterGrade] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['filieres', filterGrade],
    queryFn: () => filieresAPI.list(filterGrade ? { grade: filterGrade } : {})
      .then((r: { data: { results: Filiere[] } }) => r.data.results),
  })

  const filieres = data ?? []

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, est_active }: { id: string; est_active: boolean }) =>
      filieresAPI.toggleActive(id, est_active),
    onSuccess: (_, vars) => {
      toast.success(vars.est_active ? 'Filière activée' : 'Filière désactivée')
      qc.invalidateQueries({ queryKey: ['filieres'] })
    },
    onError: () => toast.error('Impossible de changer le statut'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => filieresAPI.delete(id),
    onSuccess: () => {
      toast.success('Filière supprimée')
      setDeleteFiliere(null)
      qc.invalidateQueries({ queryKey: ['filieres'] })
    },
    onError: (e: { response?: { data?: { detail?: string } } }) => {
      toast.error(e.response?.data?.detail ?? 'Suppression impossible (étudiants ou dépendances liés)')
    },
  })

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Filières</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Gestion des filières institutionnelles — {filieres.length} filière(s)
          </p>
        </div>
        <button onClick={() => setModalCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> Nouvelle filière
        </button>
      </div>

      {/* Filtres grade */}
      <div className="flex gap-2">
        {[{ val: '', label: 'Toutes' }, ...GRADES.map(g => ({ val: g.value, label: g.label }))].map(f => (
          <button key={f.val} onClick={() => setFilterGrade(f.val)}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              filterGrade === f.val ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Grille filières */}
      {isLoading && <p className="text-gray-400 text-sm">Chargement...</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filieres.map(f => (
          <div key={f.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:border-gray-300 transition-colors">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <BookOpen size={18} className="text-blue-600" />
                </div>
                <div>
                  <p className="font-bold text-blue-700 font-mono">{f.code}</p>
                  <p className="text-xs text-gray-500">{f.grade_display}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Badge variant={f.est_active ? 'green' : 'gray'}>
                  {f.est_active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </div>

            <p className="text-sm text-gray-700 font-medium mb-3">{f.nom}</p>

            <div className="pt-3 border-t border-gray-100">
              <p className="text-xs text-gray-500 mb-2">
                {(f as Filiere & { nb_etudiants?: number }).nb_etudiants ?? 0} étudiant(s)
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <button type="button" onClick={() => setEditFiliere(f)}
                  title="Modifier"
                  className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600 transition-colors">
                  <Pencil size={14} /> Modifier
                </button>
                <button type="button"
                  onClick={() => toggleActiveMutation.mutate({ id: f.id, est_active: !f.est_active })}
                  disabled={toggleActiveMutation.isPending}
                  title={f.est_active ? 'Désactiver la filière' : 'Activer la filière'}
                  className={`inline-flex items-center gap-1 text-xs transition-colors disabled:opacity-50 ${
                    f.est_active ? 'text-gray-500 hover:text-orange-600' : 'text-gray-500 hover:text-green-600'
                  }`}>
                  <Power size={14} /> {f.est_active ? 'Désactiver' : 'Activer'}
                </button>
                <button type="button" onClick={() => setDeleteFiliere(f)}
                  title="Supprimer la filière"
                  className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-red-600 transition-colors">
                  <Trash2 size={14} /> Supprimer
                </button>
              </div>
            </div>
          </div>
        ))}

        {filieres.length === 0 && !isLoading && (
          <div className="col-span-3 text-center py-12 text-gray-400">
            <BookOpen size={40} className="mx-auto mb-3 opacity-30" />
            <p>Aucune filière créée</p>
            <button onClick={() => setModalCreate(true)} className="mt-2 text-blue-600 text-sm hover:underline">
              Créer la première filière
            </button>
          </div>
        )}
      </div>

      <Modal open={modalCreate} onClose={() => setModalCreate(false)} title="Nouvelle filière" size="lg">
        <FormFiliere onClose={() => setModalCreate(false)}
          onSuccess={() => qc.invalidateQueries({ queryKey: ['filieres'] })} />
      </Modal>

      {editFiliere && (
        <Modal open={!!editFiliere} onClose={() => setEditFiliere(null)} title="Modifier la filière" size="lg">
          <FormFiliere initial={editFiliere} onClose={() => setEditFiliere(null)}
            onSuccess={() => { qc.invalidateQueries({ queryKey: ['filieres'] }); setEditFiliere(null) }} />
        </Modal>
      )}

      {deleteFiliere && (
        <Modal open={!!deleteFiliere} onClose={() => setDeleteFiliere(null)} title="Supprimer la filière" size="md">
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
              <Trash2 className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
              <div className="text-sm text-red-800">
                <p className="font-medium">Confirmer la suppression de <span className="font-mono">{deleteFiliere.code}</span> ?</p>
                <p className="mt-1 text-red-700">
                  Cette action est irréversible. La suppression échouera si des étudiants, maquettes ou notes y sont rattachés.
                  Préférez la <strong>désactivation</strong> si la filière a un historique.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setDeleteFiliere(null)}
                className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
                Annuler
              </button>
              <button type="button"
                onClick={() => deleteMutation.mutate(deleteFiliere.id)}
                disabled={deleteMutation.isPending}
                className="flex-1 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50">
                {deleteMutation.isPending ? 'Suppression…' : 'Supprimer définitivement'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
