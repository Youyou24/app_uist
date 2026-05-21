/**
 * Page Maquettes Campus - Directeur
 * E01-S02: Adapter maquette institutionnelle, assigner enseignants, activer (figer crédits)
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Lock, UserCheck, AlertTriangle, CheckCircle, Plus } from 'lucide-react'
import { maquettesAPI, usersAPI } from '@/services/api'
import { useAuthStore } from '@/stores/authStore'
import api from '@/lib/axios'
import { Modal } from '@/components/ui/Modal'
import { FormField, Select } from '@/components/ui/FormField'
import { Badge, statutMaquetteBadge } from '@/components/ui/Badge'
import type { MaquetteCampus, UE, ECUE } from '@/types'
import toast from 'react-hot-toast'

// ============================================
// Formulaire création maquette campus
// ============================================
function FormMaquetteCampus({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({ maquette_institutionnelle: '', annee_academique: '' })

  const { data: maquettesInst } = useQuery({
    queryKey: ['maquettes-inst-publiees'],
    queryFn: () => maquettesAPI.listInstitutionnelles({ statut: 'PUBLIEE' })
      .then((r: { data: { results: { id: string; code: string; nom: string }[] } }) => r.data.results),
  })

  const { data: annees } = useQuery({
    queryKey: ['annees-actives'],
    queryFn: async () => {
      const { api } = await import('@/lib/axios')
      const r = await api.get('/core/annees-academiques/', { params: { est_active: 'true' } })
      return (r.data as { results: { id: string; libelle: string }[] }).results ?? []
    },
  })

  const mutation = useMutation({
    mutationFn: () => maquettesAPI.createCampus(form),
    onSuccess: () => { toast.success('Maquette campus créée'); onSuccess(); onClose() },
    onError: (e: { response?: { data?: Record<string, string[]> } }) => {
      const msg = Object.values(e.response?.data ?? {}).flat()[0] ?? 'Erreur'
      toast.error(String(msg))
    },
  })

  const instOptions = (maquettesInst ?? []).map((m: { id: string; code: string; nom: string }) => ({
    value: m.id, label: `${m.code} — ${m.nom}`
  }))

  const anneeOptions = (annees ?? []).map((a: { id: string; libelle: string }) => ({
    value: a.id, label: a.libelle
  }))

  const aucuneMaquetteInst = (maquettesInst ?? []).length === 0
  const aucuneAnnee = (annees ?? []).length === 0

  return (
    <div className="space-y-4">
      {aucuneMaquetteInst && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          Aucune maquette institutionnelle publiée par le DG. Demandez au DG de publier au moins une maquette avant de pouvoir l'adapter à votre campus.
        </div>
      )}
      {aucuneAnnee && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          Aucune année académique active. Demandez à la Scolarité d'en créer une.
        </div>
      )}
      <FormField label="Maquette institutionnelle" required hint="Seules les maquettes publiées par le DG sont disponibles">
        <Select value={form.maquette_institutionnelle}
          onChange={e => setForm(p => ({ ...p, maquette_institutionnelle: e.target.value }))}
          options={instOptions} placeholder="Sélectionner une maquette DG..." />
      </FormField>
      <FormField label="Année académique" required>
        <Select value={form.annee_academique}
          onChange={e => setForm(p => ({ ...p, annee_academique: e.target.value }))}
          options={anneeOptions} placeholder="Sélectionner l'année..." />
      </FormField>
      <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg text-xs text-orange-700">
        <strong>Important :</strong> Une fois activée, les crédits de la maquette seront figés et ne pourront plus être modifiés (RG-CREDIT-03).
      </div>
      <div className="flex gap-2 pt-2">
        <button onClick={onClose} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
        <button onClick={() => mutation.mutate()}
          disabled={!form.maquette_institutionnelle || !form.annee_academique || mutation.isPending}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
          {mutation.isPending ? 'Création...' : 'Créer'}
        </button>
      </div>
    </div>
  )
}

// ============================================
// Assignation enseignant à une ECUE
// ============================================
function AssignEnseignant({ maquetteId, ecue, onClose }: {
  maquetteId: string; ecue: ECUE; onClose: () => void
}) {
  const qc = useQueryClient()
  const [enseignantId, setEnseignantId] = useState(ecue.enseignant ?? '')

  const { data: enseignants } = useQuery({
    queryKey: ['enseignants-campus'],
    queryFn: async () => {
      // Récupérer les utilisateurs avec rôle ENSEIGNANT directement
      const r = await api.get('/auth/users/', { params: { role: 'ENSEIGNANT' } })
      return (r.data as { results: { id: string; full_name: string; matricule: string }[] }).results ?? []
    },
  })

  const mutation = useMutation({
    mutationFn: () => maquettesAPI.assignerEnseignant(maquetteId, ecue.id, enseignantId),
    onSuccess: () => {
      toast.success('Enseignant assigné')
      qc.invalidateQueries({ queryKey: ['maquette-campus', maquetteId] })
      qc.invalidateQueries({ queryKey: ['maquettes-campus'] })
      onClose()
    },
    onError: (e: { response?: { data?: { error?: string } } }) =>
      toast.error(e.response?.data?.error ?? 'Erreur lors de l\'assignation'),
  })

  const options = (enseignants ?? []).map((e: { id: string; full_name: string; matricule: string }) => ({
    value: e.id,
    label: `${e.full_name ?? ''} (${e.matricule ?? ''})`
  }))

  return (
    <div className="space-y-4">
      <div className="p-3 bg-gray-50 rounded-lg text-sm">
        <p className="font-medium text-gray-700">{ecue.code_ecue}</p>
        <p className="text-gray-500">{ecue.intitule}</p>
        <p className="text-blue-600 mt-1">{ecue.credits} crédits</p>
      </div>
      <FormField label="Enseignant responsable">
        <Select value={enseignantId} onChange={e => setEnseignantId(e.target.value)}
          options={options} placeholder="Sélectionner un enseignant..." />
      </FormField>
      <div className="flex gap-2">
        <button onClick={onClose} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
        <button onClick={() => mutation.mutate()} disabled={!enseignantId || mutation.isPending}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
          {mutation.isPending ? 'Assignation...' : 'Assigner'}
        </button>
      </div>
    </div>
  )
}

// ============================================
// Détail maquette campus avec UE/ECUE
// ============================================
function DetailMaquetteCampus({ maquette }: { maquette: MaquetteCampus }) {
  const qc = useQueryClient()
  const [assignModal, setAssignModal] = useState<ECUE | null>(null)

  const { data: detail } = useQuery({
    queryKey: ['maquette-campus', maquette.id],
    queryFn: () => maquettesAPI.getCampus(maquette.id).then((r: { data: MaquetteCampus }) => r.data),
  })

  const activer = useMutation({
    mutationFn: () => maquettesAPI.activerCampus(maquette.id),
    onSuccess: () => {
      toast.success('Maquette activée — crédits figés définitivement')
      qc.invalidateQueries({ queryKey: ['maquettes-campus'] })
      qc.invalidateQueries({ queryKey: ['maquette-campus', maquette.id] })
    },
    onError: (e: { response?: { data?: { error?: string } } }) => toast.error(e.response?.data?.error ?? 'Erreur'),
  })

  const ues = detail?.ues ?? []
  const s1 = ues.filter((u: UE) => u.semestre === 1)
  const s2 = ues.filter((u: UE) => u.semestre === 2)

  const nbECUESansEnseignant = ues.flatMap((u: UE) => u.ecues ?? []).filter((e: ECUE) => !e.enseignant).length

  return (
    <div className="space-y-4">
      {/* Statut crédits */}
      {maquette.statut === 'ACTIVE' && (
        <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
          <Lock size={16} />
          <span>Crédits figés depuis le {new Date(maquette.date_activation!).toLocaleDateString('fr-FR')}</span>
        </div>
      )}

      {/* Alerte ECUE sans enseignant */}
      {nbECUESansEnseignant > 0 && maquette.statut === 'BROUILLON' && (
        <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-700">
          <AlertTriangle size={16} />
          <span>{nbECUESansEnseignant} ECUE sans enseignant assigné</span>
        </div>
      )}

      {/* UEs */}
      {[{ sem: 1, ues: s1 }, { sem: 2, ues: s2 }].map(({ sem, ues: semUes }) => (
        <div key={sem}>
          <h4 className="font-medium text-gray-700 mb-2">Semestre {sem}</h4>
          <div className="space-y-2">
            {semUes.map((ue: UE) => (
              <div key={ue.id} className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 bg-white">
                  <div>
                    <span className="font-mono text-sm text-blue-700">{ue.code_ue}</span>
                    <span className="text-sm text-gray-700 ml-2">{ue.intitule}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="blue">{ue.credits} crédits</Badge>
                    {maquette.statut === 'ACTIVE' && <Lock size={14} className="text-gray-400" />}
                  </div>
                </div>
                {/* ECUEs */}
                <div className="px-4 pb-3 bg-gray-50 border-t border-gray-100 space-y-1">
                  {(ue.ecues ?? []).map((ecue: ECUE) => (
                    <div key={ecue.id} className="flex items-center justify-between py-1.5 px-3 bg-white rounded border border-gray-100 text-sm">
                      <div>
                        <span className="font-mono text-xs text-purple-600">{ecue.code_ecue}</span>
                        <span className="text-gray-700 ml-2">{ecue.intitule}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {ecue.enseignant_nom ? (
                          <span className="text-xs text-green-600 flex items-center gap-1">
                            <UserCheck size={12} /> {ecue.enseignant_nom}
                          </span>
                        ) : (
                          <span className="text-xs text-orange-500">Non assigné</span>
                        )}
                        <Badge variant="purple">{ecue.credits} cr.</Badge>
                        {maquette.statut === 'BROUILLON' && (
                          <button onClick={() => setAssignModal(ecue)}
                            className="text-xs text-blue-600 hover:text-blue-700 px-2 py-0.5 border border-blue-200 rounded">
                            Assigner
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Activation */}
      {maquette.statut === 'BROUILLON' && (
        <div className="pt-2 border-t border-gray-200 space-y-2">
          <p className="text-xs text-gray-500">
            L'activation fige définitivement les crédits. Les inscriptions pourront ensuite être créées.
          </p>
          <button onClick={() => activer.mutate()} disabled={activer.isPending}
            className="w-full py-2.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50">
            {activer.isPending ? 'Activation...' : '🔒 Activer la maquette (figer les crédits)'}
          </button>
        </div>
      )}

      {maquette.statut === 'ACTIVE' && (
        <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
          <CheckCircle size={16} />
          <span>Maquette active — Les inscriptions peuvent être créées</span>
        </div>
      )}

      {/* Modal assignation */}
      {assignModal && (
        <Modal open={!!assignModal} onClose={() => setAssignModal(null)} title="Assigner un enseignant">
          <AssignEnseignant maquetteId={maquette.id} ecue={assignModal} onClose={() => setAssignModal(null)} />
        </Modal>
      )}
    </div>
  )
}

// ============================================
// Page principale
// ============================================
export default function MaquettesCampus() {
  const qc = useQueryClient()
  const { user } = useAuthStore()
  const [modalCreate, setModalCreate] = useState(false)
  const [selected, setSelected] = useState<MaquetteCampus | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['maquettes-campus'],
    queryFn: () => maquettesAPI.listCampus().then((r: { data: { results: MaquetteCampus[] } }) => r.data.results),
  })

  const maquettes = data ?? []

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Maquettes Campus</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Adaptez les maquettes institutionnelles à votre campus — {user?.campus?.nom}
          </p>
        </div>
        <button onClick={() => setModalCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> Adapter une maquette
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Liste */}
        <div className="lg:col-span-1 space-y-2">
          {isLoading && <p className="text-gray-400 text-sm">Chargement...</p>}
          {maquettes.length === 0 && !isLoading && (
            <div className="text-center py-8 text-gray-400">
              <p className="text-sm">Aucune maquette campus</p>
              <button onClick={() => setModalCreate(true)} className="mt-2 text-blue-600 text-sm hover:underline">
                Adapter une maquette DG
              </button>
            </div>
          )}
          {maquettes.map(m => (
            <button key={m.id} onClick={() => setSelected(m)}
              className={`w-full text-left p-4 rounded-xl border transition-all ${selected?.id === m.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-gray-800 text-sm truncate">{m.maquette_code}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{m.annee_libelle}</p>
                </div>
                {statutMaquetteBadge(m.statut)}
              </div>
              {m.statut === 'ACTIVE' && (
                <div className="flex items-center gap-1 mt-1 text-xs text-green-600">
                  <Lock size={11} /> Crédits figés
                </div>
              )}
            </button>
          ))}
        </div>

        {/* Détail */}
        <div className="lg:col-span-2">
          {selected ? (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-semibold text-gray-800">{selected.maquette_code}</h2>
                  <p className="text-sm text-gray-500">{selected.campus_nom} · {selected.annee_libelle}</p>
                </div>
                {statutMaquetteBadge(selected.statut)}
              </div>
              <DetailMaquetteCampus maquette={selected} />
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400">
              <p>Sélectionnez une maquette pour voir son détail</p>
            </div>
          )}
        </div>
      </div>

      <Modal open={modalCreate} onClose={() => setModalCreate(false)} title="Adapter une maquette au campus">
        <FormMaquetteCampus onClose={() => setModalCreate(false)}
          onSuccess={() => qc.invalidateQueries({ queryKey: ['maquettes-campus'] })} />
      </Modal>
    </div>
  )
}
