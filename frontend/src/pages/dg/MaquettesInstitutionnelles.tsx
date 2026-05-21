/**
 * Maquettes Institutionnelles - DG
 * E01-S01: Créer/modifier maquettes, UE, ECUE — vérif exacte crédits CAMES
 * Règle CAMES Côte d'Ivoire : total S1 = 30, total S2 = 30 (ni plus, ni moins)
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight, AlertTriangle, CheckCircle, Lock } from 'lucide-react'
import { maquettesAPI, filieresAPI } from '@/services/api'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { Badge, statutMaquetteBadge } from '@/components/ui/Badge'
import { CreditBar } from '@/components/ui/CreditBar'
import { ErrorState, parseApiError } from '@/components/ui/ErrorState'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'
import type { MaquetteInstitutionnelle, UEMaquette } from '@/types'
import toast from 'react-hot-toast'

const NIVEAUX = ['L1', 'L2', 'L3', 'M1', 'M2', 'BTS1', 'BTS2']
const GRADES = [
  { value: 'LICENCE', label: 'Licence' },
  { value: 'MASTER', label: 'Master' },
  { value: 'BTS', label: 'BTS' },
]

type ErrResponse = { response?: { data?: Record<string, string | string[]> | { error?: string } } }
function extractError(e: ErrResponse): string {
  const d = e.response?.data
  if (!d) return 'Erreur inconnue'
  if ('error' in d && d.error) return String(d.error)
  const vals = Object.values(d as Record<string, string | string[]>).flat()
  return String(vals[0] ?? 'Erreur')
}

// ── Formulaire Maquette (création + édition) ──────────────────────────────
function FormMaquette({
  initial, onClose, onSuccess
}: {
  initial?: Partial<MaquetteInstitutionnelle>
  onClose: () => void
  onSuccess: () => void
}) {
  // STOCKER LE CODE DIRECTEMENT - pas l ID
  const [form, setForm] = useState({
    nom: initial?.nom ?? '',
    filiere_code: '',  // On stocke le code directement (DAWM, etc.)
    niveau: initial?.niveau ?? 'L1',
    grade: initial?.grade ?? 'LICENCE',
    description: (initial as MaquetteInstitutionnelle & { description?: string })?.description ?? '',
  })

  const { data: filieres } = useQuery({
    queryKey: ['filieres'],
    queryFn: () => filieresAPI.list().then((r: { data: { results: { id: string; code: string; nom: string }[] } }) => r.data.results),
  })

  const isEdit = !!initial?.id
  
  const mutation = useMutation({
    mutationFn: () => {
      // Debug
      console.log('=== DEBUG CREATION MAQUETTE ===')
      console.log('filiere_code:', form.filiere_code)
      console.log('niveau:', form.niveau)
      console.log('nom:', form.nom)
      
      // Validation simple
      if (!form.filiere_code) {
        throw new Error('Veuillez selectionner une filiere')
      }
      if (!form.nom) {
        throw new Error('Veuillez saisir un nom de maquette')
      }
      
      // Envoi direct avec les codes
      const dataToSend = {
        nom: form.nom,
        description: form.description,
        filiere_by_code: form.filiere_code,  // Code direct (DAWM)
        niveau_by_code: form.niveau,         // Code direct (L1)
        grade: form.grade,
      }
      
      console.log('dataToSend:', dataToSend)
      
      return isEdit
        ? maquettesAPI.updateInstitutionnelle(initial!.id!, dataToSend)
        : maquettesAPI.createInstitutionnelle(dataToSend)
    },
    onSuccess: () => { toast.success(isEdit ? 'Maquette mise a jour' : 'Maquette creee'); onSuccess(); onClose() },
    onError: (e: ErrResponse) => {
      console.error('ERREUR:', e)
      toast.error(extractError(e))
    },
  })

  // Options avec le CODE comme value (pas l ID)
  const filiereOptions = (filieres ?? []).map((f: { id: string; code: string; nom: string }) => ({
    value: f.code, label: `${f.code} — ${f.nom}`  // value = code (DAWM)
  }))

  return (
    <div className="space-y-4">
      <FormField label="Nom de la maquette" required>
        <Input value={form.nom} onChange={e => setForm(p => ({ ...p, nom: e.target.value }))}
          placeholder="Ex: Maquette DAWM L1 2025-2026" />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Filière" required>
          <Select value={form.filiere_code} onChange={e => setForm(p => ({ ...p, filiere_code: e.target.value }))}
            options={filiereOptions} placeholder="Sélectionner..." />
        </FormField>
        <FormField label="Niveau" required>
          <Select value={form.niveau} onChange={e => setForm(p => ({ ...p, niveau: e.target.value }))}
            options={NIVEAUX.map(n => ({ value: n, label: n }))} />
        </FormField>
      </div>
      <FormField label="Grade">
        <Select value={form.grade} onChange={e => setForm(p => ({ ...p, grade: e.target.value }))} options={GRADES} />
      </FormField>
      <FormField label="Description">
        <Input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
          placeholder="Description optionnelle" />
      </FormField>
      <div className="flex gap-2 pt-2">
        <button onClick={onClose} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
        <button onClick={() => mutation.mutate()} disabled={!form.nom || !form.filiere_code || mutation.isPending}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
          {mutation.isPending ? '...' : isEdit ? 'Enregistrer' : 'Créer'}
        </button>
      </div>
    </div>
  )
}

// ── Formulaire UE (création + édition) ───────────────────────────────────
function FormUE({
  maquetteId, initial, onClose, onSuccess
}: {
  maquetteId: string
  initial?: Partial<UEMaquette>
  onClose: () => void
  onSuccess: () => void
}) {
  const isEdit = !!initial?.id
  const [form, setForm] = useState({
    code_ue: initial?.code_ue ?? '',
    intitule: initial?.intitule ?? '',
    semestre: String(initial?.semestre ?? '1'),
    credits: String(initial?.credits ?? ''),
    coefficient: String(initial?.coefficient ?? '1.00'),
  })

  const mutation = useMutation({
    mutationFn: () => {
      const data = {
        code_ue: form.code_ue,
        intitule: form.intitule,
        semestre: Number(form.semestre) as 1 | 2,
        credits: Number(form.credits),
        coefficient: Number(form.coefficient),
      }
      return isEdit
        ? maquettesAPI.updateUEMaquette(maquetteId, initial!.id!, data)
        : maquettesAPI.createUEMaquette(maquetteId, data)
    },
    onSuccess: () => { toast.success(isEdit ? 'UE mise à jour' : 'UE ajoutée'); onSuccess(); onClose() },
    onError: (e: ErrResponse) => toast.error(extractError(e)),
  })

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Code UE" required hint="Ex: UE101">
          <Input value={form.code_ue} onChange={e => setForm(p => ({ ...p, code_ue: e.target.value }))} placeholder="UE101" />
        </FormField>
        <FormField label="Semestre" required>
          <Select value={form.semestre} onChange={e => setForm(p => ({ ...p, semestre: e.target.value }))}
            options={[{ value: '1', label: 'Semestre 1' }, { value: '2', label: 'Semestre 2' }]} />
        </FormField>
      </div>
      <FormField label="Intitulé" required>
        <Input value={form.intitule} onChange={e => setForm(p => ({ ...p, intitule: e.target.value }))} placeholder="Ex: Mathématiques" />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Crédits" required hint="4-6 crédits typiquement">
          <Input type="number" min="1" max="20" value={form.credits}
            onChange={e => setForm(p => ({ ...p, credits: e.target.value }))} placeholder="6" />
        </FormField>
        <FormField label="Coefficient">
          <Input type="number" step="0.25" min="0.5" max="5" value={form.coefficient}
            onChange={e => setForm(p => ({ ...p, coefficient: e.target.value }))} />
        </FormField>
      </div>
      <div className="flex gap-2 pt-2">
        <button onClick={onClose} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
        <button onClick={() => mutation.mutate()} disabled={!form.code_ue || !form.intitule || !form.credits || mutation.isPending}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
          {mutation.isPending ? '...' : isEdit ? 'Enregistrer' : 'Ajouter UE'}
        </button>
      </div>
    </div>
  )
}

// ── Formulaire ECUE (création + édition) ─────────────────────────────────
interface ECUEData { id?: string; code_ecue?: string; intitule?: string; credits?: number; heures_cm?: number; heures_td?: number; heures_tp?: number }

function FormECUE({
  maquetteId, ueId, ueCredits, initial, onClose, onSuccess
}: {
  maquetteId: string; ueId: string; ueCredits: number
  initial?: ECUEData; onClose: () => void; onSuccess: () => void
}) {
  const isEdit = !!initial?.id
  const [form, setForm] = useState({
    code_ecue: initial?.code_ecue ?? '',
    intitule: initial?.intitule ?? '',
    credits: String(initial?.credits ?? ''),
    heures_cm: String(initial?.heures_cm ?? '0'),
    heures_td: String(initial?.heures_td ?? '0'),
    heures_tp: String(initial?.heures_tp ?? '0'),
  })

  const mutation = useMutation({
    mutationFn: () => {
      const data = {
        code_ecue: form.code_ecue, intitule: form.intitule,
        credits: Number(form.credits),
        heures_cm: Number(form.heures_cm), heures_td: Number(form.heures_td), heures_tp: Number(form.heures_tp),
      }
      return isEdit
        ? maquettesAPI.updateECUEMaquette(maquetteId, ueId, initial!.id!, data)
        : maquettesAPI.createECUEMaquette(maquetteId, ueId, data)
    },
    onSuccess: () => { toast.success(isEdit ? 'ECUE mise à jour' : 'ECUE ajoutée'); onSuccess(); onClose() },
    onError: (e: ErrResponse) => toast.error(extractError(e)),
  })

  return (
    <div className="space-y-4">
      <div className="p-3 bg-blue-50 rounded-lg text-sm text-blue-700">
        Crédits UE: <strong>{ueCredits}</strong> — La somme des crédits ECUE doit égaler les crédits UE.
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Code ECUE" required hint="Ex: ECUE101.1">
          <Input value={form.code_ecue} onChange={e => setForm(p => ({ ...p, code_ecue: e.target.value }))} placeholder="ECUE101.1" />
        </FormField>
        <FormField label="Crédits" required>
          <Input type="number" min="1" max={ueCredits} value={form.credits}
            onChange={e => setForm(p => ({ ...p, credits: e.target.value }))} />
        </FormField>
      </div>
      <FormField label="Intitulé" required>
        <Input value={form.intitule} onChange={e => setForm(p => ({ ...p, intitule: e.target.value }))} placeholder="Ex: Analyse mathématique" />
      </FormField>
      <div className="grid grid-cols-3 gap-3">
        {(['heures_cm', 'heures_td', 'heures_tp'] as const).map((key, i) => (
          <FormField key={key} label={['CM (h)', 'TD (h)', 'TP (h)'][i]}>
            <Input type="number" min="0" value={form[key]}
              onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))} />
          </FormField>
        ))}
      </div>
      <div className="flex gap-2 pt-2">
        <button onClick={onClose} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
        <button onClick={() => mutation.mutate()} disabled={!form.code_ecue || !form.intitule || !form.credits || mutation.isPending}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
          {mutation.isPending ? '...' : isEdit ? 'Enregistrer' : 'Ajouter ECUE'}
        </button>
      </div>
    </div>
  )
}

// ── Liste ECUEs avec edit/delete ──────────────────────────────────────────
function ECUEList({
  maquetteId, ue, canEdit, onAddECUE, onRefresh
}: {
  maquetteId: string; ue: UEMaquette; canEdit: boolean
  onAddECUE: () => void; onRefresh: () => void
}) {
  const qc = useQueryClient()
  const [editECUE, setEditECUE] = useState<ECUEData | null>(null)

  const { data } = useQuery({
    queryKey: ['ecues-maquette', maquetteId, ue.id],
    queryFn: () => maquettesAPI.listECUEsMaquette(maquetteId, ue.id)
      .then((r: { data: { results: ECUEData[] } }) => r.data.results),
  })

  const deleteECUE = useMutation({
    mutationFn: (ecueId: string) => maquettesAPI.deleteECUEMaquette(maquetteId, ue.id, ecueId),
    onSuccess: () => {
      toast.success('ECUE supprimée')
      qc.invalidateQueries({ queryKey: ['ecues-maquette', maquetteId, ue.id] })
      onRefresh()
    },
    onError: (e: ErrResponse) => toast.error(extractError(e)),
  })

  const ecues = data ?? []
  const totalECUE = ecues.reduce((s, e) => s + (e.credits ?? 0), 0)
  const diff = totalECUE - ue.credits

  return (
    <div className="mt-2 space-y-1">
      {ecues.length === 0 && <p className="text-xs text-gray-400 italic">Aucune ECUE — ajoutez-en ci-dessous</p>}
      {ecues.map(ecue => (
        <div key={ecue.id} className="flex items-center justify-between py-1.5 px-3 bg-white rounded border border-gray-100 text-sm group">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs text-purple-600 shrink-0">{ecue.code_ecue}</span>
            <span className="text-gray-700 truncate">{ecue.intitule}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-gray-400">
              CM:{ecue.heures_cm}h TD:{ecue.heures_td}h TP:{ecue.heures_tp}h
            </span>
            <Badge variant="purple">{ecue.credits} cr.</Badge>
            {canEdit && (
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => setEditECUE(ecue)}
                  className="p-1 text-gray-400 hover:text-blue-600 rounded">
                  <Pencil size={12} />
                </button>
                <button onClick={() => {
                  if (confirm(`Supprimer ${ecue.code_ecue} ?`)) deleteECUE.mutate(ecue.id!)
                }} className="p-1 text-gray-400 hover:text-red-600 rounded">
                  <Trash2 size={12} />
                </button>
              </div>
            )}
          </div>
        </div>
      ))}

      {/* Bilan crédits ECUE vs UE */}
      <div className={`flex items-center justify-between pt-1 text-xs font-medium ${
        diff === 0 ? 'text-green-600' : diff > 0 ? 'text-red-600' : 'text-orange-600'
      }`}>
        <span>
          Total ECUE: {totalECUE}/{ue.credits} crédits
          {diff > 0 && ` ⛔ dépasse de ${diff}`}
          {diff < 0 && ` ⚠️ manque ${-diff}`}
          {diff === 0 && totalECUE > 0 && ' ✅'}
        </span>
        {canEdit && (
          <button onClick={onAddECUE} className="flex items-center gap-1 text-blue-600 hover:text-blue-700">
            <Plus size={12} /> ECUE
          </button>
        )}
      </div>

      {/* Modal édition ECUE */}
      {editECUE && (
        <Modal open={!!editECUE} onClose={() => setEditECUE(null)} title="Modifier l'ECUE">
          <FormECUE maquetteId={maquetteId} ueId={ue.id} ueCredits={ue.credits}
            initial={editECUE} onClose={() => setEditECUE(null)}
            onSuccess={() => {
              qc.invalidateQueries({ queryKey: ['ecues-maquette', maquetteId, ue.id] })
              onRefresh()
            }} />
        </Modal>
      )}
    </div>
  )
}

// ── Détail maquette avec UE/ECUE + edit/delete ────────────────────────────
function DetailMaquette({ maquette, onMaquetteUpdated }: {
  maquette: MaquetteInstitutionnelle; onMaquetteUpdated: () => void
}) {
  const qc = useQueryClient()
  const [expandedUE, setExpandedUE] = useState<string[]>([])
  const [modalAddUE, setModalAddUE] = useState(false)
  const [editUE, setEditUE] = useState<UEMaquette | null>(null)
  const [modalECUE, setModalECUE] = useState<{ ueId: string; ueCredits: number } | null>(null)

  const { data: uesData, refetch } = useQuery({
    queryKey: ['ues-maquette', maquette.id],
    queryFn: () => maquettesAPI.listUEsMaquette(maquette.id)
      .then((r: { data: { results: UEMaquette[] } }) => r.data.results),
  })

  const deleteUE = useMutation({
    mutationFn: (ueId: string) => maquettesAPI.deleteUEMaquette(maquette.id, ueId),
    onSuccess: () => { toast.success('UE supprimée'); refetch(); onMaquetteUpdated() },
    onError: (e: ErrResponse) => toast.error(extractError(e)),
  })

  const publier = useMutation({
    mutationFn: () => maquettesAPI.publierInstitutionnelle(maquette.id),
    onSuccess: () => { toast.success('Maquette publiée aux Directeurs'); onMaquetteUpdated() },
    onError: (e: ErrResponse) => toast.error(extractError(e)),
  })

  const ues = uesData ?? []
  const s1 = ues.filter(u => u.semestre === 1)
  const s2 = ues.filter(u => u.semestre === 2)
  const totalS1 = s1.reduce((s, u) => s + u.credits, 0)
  const totalS2 = s2.reduce((s, u) => s + u.credits, 0)

  // Règle CAMES Côte d'Ivoire: exactement 30 crédits par semestre (CECT)
  const s1OK = totalS1 === 30
  const s2OK = totalS2 === 30
  const peutPublier = s1OK && s2OK

  // Maquette modifiable si pas archivée et pas encore activée sur un campus
  const estModifiable = maquette.statut !== 'ARCHIVEE'

  const toggleUE = (id: string) =>
    setExpandedUE(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])

  return (
    <div className="space-y-4">
      {/* Bilan crédits par semestre — règle CAMES exacte */}
      <div className="grid grid-cols-2 gap-4">
        {[
          { label: 'Semestre 1', total: totalS1, ok: s1OK },
          { label: 'Semestre 2', total: totalS2, ok: s2OK },
        ].map(s => (
          <div key={s.label} className={`p-3 rounded-lg border ${
            s.ok ? 'bg-green-50 border-green-200' :
            s.total > 30 ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200'
          }`}>
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium text-gray-700">{s.label}</span>
              <span className={`font-bold ${s.ok ? 'text-green-700' : s.total > 30 ? 'text-red-700' : 'text-orange-700'}`}>
                {s.total}/30 crédits
                {s.ok && ' ✅'}
                {s.total > 30 && ' ⛔'}
                {s.total < 30 && s.total > 0 && ' ⚠️'}
              </span>
            </div>
            <CreditBar acquis={s.total} total={30} showAlert />
          </div>
        ))}
      </div>

      {/* Message d'état global */}
      {!peutPublier && (
        <div className="flex items-start gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-700">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-medium">Maquette incomplète — publication impossible</p>
            <ul className="mt-1 space-y-0.5 text-xs">
              {!s1OK && totalS1 < 30 && <li>• S1: {30 - totalS1} crédit(s) manquant(s)</li>}
              {!s1OK && totalS1 > 30 && <li>• S1: {totalS1 - 30} crédit(s) en trop — réduire les UE</li>}
              {!s2OK && totalS2 < 30 && <li>• S2: {30 - totalS2} crédit(s) manquant(s)</li>}
              {!s2OK && totalS2 > 30 && <li>• S2: {totalS2 - 30} crédit(s) en trop — réduire les UE</li>}
            </ul>
          </div>
        </div>
      )}

      {/* UEs par semestre */}
      {[{ sem: 1, ues: s1 }, { sem: 2, ues: s2 }].map(({ sem, ues: semUes }) => (
        <div key={sem}>
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-medium text-gray-700">Semestre {sem}</h4>
            {estModifiable && (
          <button
                onClick={() => {
                  setModalAddUE(true)
                }}
                className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700">
                <Plus size={14} /> Ajouter UE S{sem}
              </button>
            )}
          </div>
          <div className="space-y-2">
            {semUes.length === 0 && (
              <p className="text-sm text-gray-400 italic px-2">Aucune UE pour ce semestre</p>
            )}
            {semUes.map(ue => (
              <div key={ue.id} className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 bg-white hover:bg-gray-50">
                  <button onClick={() => toggleUE(ue.id)} className="flex items-center gap-3 flex-1 text-left">
                    {expandedUE.includes(ue.id)
                      ? <ChevronDown size={16} className="text-gray-400 shrink-0" />
                      : <ChevronRight size={16} className="text-gray-400 shrink-0" />}
                    <span className="font-mono text-sm text-blue-700">{ue.code_ue}</span>
                    <span className="text-sm text-gray-700">{ue.intitule}</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <Badge variant="blue">{ue.credits} crédits</Badge>
                    {estModifiable && (
                      <div className="flex gap-1">
                        <button onClick={() => setEditUE(ue)}
                          className="p-1 text-gray-400 hover:text-blue-600 rounded" title="Modifier">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => {
                          if (confirm(`Supprimer l'UE ${ue.code_ue} et toutes ses ECUEs ?`))
                            deleteUE.mutate(ue.id)
                        }} className="p-1 text-gray-400 hover:text-red-600 rounded" title="Supprimer">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                {expandedUE.includes(ue.id) && (
                  <div className="px-4 pb-3 bg-gray-50 border-t border-gray-100">
                    <ECUEList
                      maquetteId={maquette.id} ue={ue} canEdit={estModifiable}
                      onAddECUE={() => setModalECUE({ ueId: ue.id, ueCredits: ue.credits })}
                      onRefresh={() => { refetch(); onMaquetteUpdated() }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Actions publication */}
      {maquette.statut === 'BROUILLON' && (
        <div className="pt-2 border-t border-gray-200 space-y-2">
          <button onClick={() => publier.mutate()} disabled={!peutPublier || publier.isPending}
            className="w-full py-2.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed">
            {publier.isPending ? 'Publication...' : '📢 Publier aux Directeurs'}
          </button>
          {!peutPublier && (
            <p className="text-xs text-center text-gray-400">
              Chaque semestre doit totaliser exactement 30 crédits (règle LMD CAMES Côte d'Ivoire)
            </p>
          )}
        </div>
      )}

      {maquette.statut === 'PUBLIEE' && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
            <CheckCircle size={16} />
            <span>Publiée — visible par les Directeurs. Modifications encore possibles si non activée.</span>
          </div>
        </div>
      )}

      {maquette.statut === 'ARCHIVEE' && (
        <div className="flex items-center gap-2 p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-500">
          <Lock size={16} />
          <span>Maquette archivée — lecture seule</span>
        </div>
      )}

      {/* Modals */}
      <Modal open={modalAddUE} onClose={() => setModalAddUE(false)} title="Ajouter une UE">
        <FormUE maquetteId={maquette.id} onClose={() => setModalAddUE(false)}
          onSuccess={() => { refetch(); onMaquetteUpdated() }} />
      </Modal>

      {editUE && (
        <Modal open={!!editUE} onClose={() => setEditUE(null)} title="Modifier l'UE">
          <FormUE maquetteId={maquette.id} initial={editUE} onClose={() => setEditUE(null)}
            onSuccess={() => { refetch(); onMaquetteUpdated(); setEditUE(null) }} />
        </Modal>
      )}

      {modalECUE && (
        <Modal open={!!modalECUE} onClose={() => setModalECUE(null)} title="Ajouter une ECUE">
          <FormECUE maquetteId={maquette.id} ueId={modalECUE.ueId} ueCredits={modalECUE.ueCredits}
            onClose={() => setModalECUE(null)}
            onSuccess={() => { refetch(); onMaquetteUpdated() }} />
        </Modal>
      )}
    </div>
  )
}

// ── Page principale ───────────────────────────────────────────────────────
export default function MaquettesInstitutionnelles() {
  const qc = useQueryClient()
  const [modalCreate, setModalCreate] = useState(false)
  const [editMaquette, setEditMaquette] = useState<MaquetteInstitutionnelle | null>(null)
  const [selected, setSelected] = useState<MaquetteInstitutionnelle | null>(null)
  const [filterStatut, setFilterStatut] = useState('')

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['maquettes-inst', filterStatut],
    queryFn: async () => {
      const r = await maquettesAPI.listInstitutionnelles(filterStatut ? { statut: filterStatut } : {})
      return (r.data as { results: MaquetteInstitutionnelle[] }).results ?? []
    },
    retry: 1,
  })

  const maquettes = data ?? []

  // Rafraîchir la maquette sélectionnée après modification
  const handleMaquetteUpdated = () => {
    refetch().then(res => {
      if (!res.data) return
      if (selected) {
        const updated = (res.data as MaquetteInstitutionnelle[]).find(m => m.id === selected.id)
        setSelected(updated ?? null)
      }
    })
  }

  // Synchroniser `selected` avec la liste `maquettes` (évite écran détail vide après refetch)
  // Objectif: si la maquette sélectionnée n'est pas retrouvée (id manquant / objet incomplet), on repasse en null.
  // (Pas d’auto-sélection de la première maquette.)
  // Synchronisation de `selected` sera gérée par un useEffect (voir bloc ci-dessous)

  


  if (isError) {
    const { code, message } = parseApiError(error)
    return <ErrorState code={code} message={message} onRetry={refetch} />
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Maquettes Institutionnelles</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Structure pédagogique officielle — Source première des crédits CAMES
          </p>
        </div>
        <button onClick={() => setModalCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> Nouvelle maquette
        </button>
      </div>

      {/* Règle CAMES */}
      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
        <strong>Règle LMD CAMES (Côte d'Ivoire) :</strong> Chaque semestre doit totaliser
        <strong> exactement 30 crédits (CECT)</strong> — ni plus, ni moins.
        Les crédits sont figés après activation par le Directeur.
      </div>

      {/* Filtres */}
      <div className="flex gap-2 flex-wrap">
        {[
          { val: '', label: 'Toutes' },
          { val: 'BROUILLON', label: 'Brouillons' },
          { val: 'PUBLIEE', label: 'Publiées' },
          { val: 'ARCHIVEE', label: 'Archivées' },
        ].map(f => (
          <button key={f.val} onClick={() => setFilterStatut(f.val)}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              filterStatut === f.val
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Layout 2 colonnes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Liste */}
        <div className="lg:col-span-1 space-y-2">
          {isLoading && <p className="text-gray-400 text-sm">Chargement...</p>}
          {maquettes.length === 0 && !isLoading && (
            <div className="text-center py-8 text-gray-400">
              <p className="text-sm">Aucune maquette</p>
              <button onClick={() => setModalCreate(true)} className="mt-2 text-blue-600 text-sm hover:underline">
                Créer la première maquette
              </button>
            </div>
          )}
          {maquettes.map(m => (
            <div key={m.id}
              className={`rounded-xl border transition-all ${
                selected?.id === m.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white hover:border-gray-300'
              }`}>
              <button onClick={() => setSelected(m)} className="w-full text-left p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800 text-sm truncate">{m.nom}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{m.filiere_code} · {m.niveau} · v{m.version}</p>
                  </div>
                  {statutMaquetteBadge(m.statut)}
                </div>
                {/* Indicateurs crédits */}
                <div className="flex gap-3 mt-2 text-xs">
                  <span className={
                    m.total_credits_s1 === 30 ? 'text-green-600' :
                    m.total_credits_s1 > 30 ? 'text-red-600' : 'text-orange-500'
                  }>
                    S1: {m.total_credits_s1}/30
                    {m.total_credits_s1 === 30 ? ' ✅' : m.total_credits_s1 > 30 ? ' ⛔' : ' ⚠️'}
                  </span>
                  <span className={
                    m.total_credits_s2 === 30 ? 'text-green-600' :
                    m.total_credits_s2 > 30 ? 'text-red-600' : 'text-orange-500'
                  }>
                    S2: {m.total_credits_s2}/30
                    {m.total_credits_s2 === 30 ? ' ✅' : m.total_credits_s2 > 30 ? ' ⛔' : ' ⚠️'}
                  </span>
                </div>
              </button>
              {/* Actions rapides */}
              {m.statut !== 'ARCHIVEE' && (
                <div className="px-4 pb-3 flex gap-2">
                  <button onClick={() => setEditMaquette(m)}
                    className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600">
                    <Pencil size={12} /> Modifier
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Détail */}
        <div className="lg:col-span-2">
          {selected ? (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-semibold text-gray-800">{selected.nom}</h2>
                  <p className="text-sm text-gray-500">{selected.filiere_code} · {selected.niveau} · {selected.grade}</p>
                </div>
                {statutMaquetteBadge(selected.statut)}
              </div>
              <DetailMaquette maquette={selected} onMaquetteUpdated={handleMaquetteUpdated} />
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400">
              <p>Sélectionnez une maquette pour voir son détail et la modifier</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal création */}
      <Modal open={modalCreate} onClose={() => setModalCreate(false)} title="Nouvelle maquette institutionnelle">
        <FormMaquette onClose={() => setModalCreate(false)}
          onSuccess={() => qc.invalidateQueries({ queryKey: ['maquettes-inst'] })} />
      </Modal>

      {/* Modal édition maquette */}
      {editMaquette && (
        <Modal open={!!editMaquette} onClose={() => setEditMaquette(null)} title="Modifier la maquette">
          <FormMaquette initial={editMaquette} onClose={() => setEditMaquette(null)}
            onSuccess={() => {
              qc.invalidateQueries({ queryKey: ['maquettes-inst'] })
              setEditMaquette(null)
            }} />
        </Modal>
      )}
    </div>
  )
}
