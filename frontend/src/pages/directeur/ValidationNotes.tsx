/**
 * Validation Notes - Directeur
 * E05-S02: Valider ou rejeter les notes soumises par les enseignants
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle, XCircle, CheckCheck, Filter } from 'lucide-react'
import { notesAPI } from '@/services/api'
import { Badge } from '@/components/ui/Badge'
import { ErrorState, parseApiError } from '@/components/ui/ErrorState'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatNote } from '@/lib/utils'
import toast from 'react-hot-toast'

interface NoteItem {
  id: string
  etudiant: string
  etudiant_matricule: string
  etudiant_nom: string
  ecue: string
  ecue_code: string
  ecue_intitule: string
  ecue_credits: number
  valeur: number
  type_evaluation: string
  coefficient: number
  statut: string
  statut_display: string
  saisie_par_nom: string
  date_saisie: string
}

const STATUTS = [
  { value: 'SOUMISE', label: 'À valider', color: 'bg-orange-100 text-orange-700' },
  { value: 'VALIDEE', label: 'Validées', color: 'bg-green-100 text-green-700' },
  { value: 'REJETEE', label: 'Rejetées', color: 'bg-red-100 text-red-700' },
  { value: 'BROUILLON', label: 'Brouillons', color: 'bg-gray-100 text-gray-600' },
]

export default function ValidationNotes() {
  const qc = useQueryClient()
  const [filterStatut, setFilterStatut] = useState('SOUMISE')
  const [filterEcue, setFilterEcue] = useState('')
  const [rejetModal, setRejetModal] = useState<string | null>(null)
  const [commentaire, setCommentaire] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['notes-validation', filterStatut, filterEcue],
    queryFn: async () => {
      const params: Record<string, string> = { statut: filterStatut }
      if (filterEcue) params.ecue = filterEcue
      const r = await notesAPI.list(params)
      return (r.data as { results: NoteItem[] }).results ?? []
    },
  })

  const notes = data ?? []

  // Grouper par ECUE pour affichage
  const parEcue = notes.reduce((acc, n) => {
    const key = `${n.ecue_code}__${n.type_evaluation}`
    if (!acc[key]) acc[key] = { ecue_code: n.ecue_code, ecue_intitule: n.ecue_intitule, type_eval: n.type_evaluation, notes: [] }
    acc[key].notes.push(n)
    return acc
  }, {} as Record<string, { ecue_code: string; ecue_intitule: string; type_eval: string; notes: NoteItem[] }>)

  const validerNote = useMutation({
    mutationFn: (id: string) => notesAPI.valider(id),
    onSuccess: () => { toast.success('Note validée'); refetch() },
    onError: () => toast.error('Erreur lors de la validation'),
  })

  const validerEcue = useMutation({
    mutationFn: ({ ecueId, typeEval }: { ecueId: string; typeEval: string }) =>
      notesAPI.validerECUE(ecueId, typeEval),
    onSuccess: (_, vars) => {
      toast.success(`Toutes les notes de ${vars.ecueId} validées`)
      refetch()
    },
    onError: () => toast.error('Erreur lors de la validation groupée'),
  })

  const rejeterNote = useMutation({
    mutationFn: ({ id, comm }: { id: string; comm: string }) => notesAPI.rejeter(id, comm),
    onSuccess: () => { toast.success('Note rejetée'); setRejetModal(null); setCommentaire(''); refetch() },
    onError: () => toast.error('Erreur lors du rejet'),
  })

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const validerSelection = async () => {
    for (const id of selected) {
      await notesAPI.valider(id)
    }
    toast.success(`${selected.size} notes validées`)
    setSelected(new Set())
    refetch()
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Validation des Notes</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Validez ou rejetez les notes soumises par les enseignants
          </p>
        </div>
        {selected.size > 0 && (
          <button onClick={validerSelection}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700">
            <CheckCheck size={16} /> Valider {selected.size} sélectionnée(s)
          </button>
        )}
      </div>

      {/* Filtres statut */}
      <div className="flex gap-2 flex-wrap">
        {STATUTS.map(s => (
          <button key={s.value} onClick={() => setFilterStatut(s.value)}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              filterStatut === s.value ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}>
            {s.label}
            {filterStatut === s.value && notes.length > 0 && (
              <span className="ml-1.5 bg-white/20 text-xs px-1.5 py-0.5 rounded-full">{notes.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* Contenu */}
      {isLoading ? (
        <LoadingState rows={4} message="Chargement des notes..." />
      ) : notes.length === 0 ? (
        <EmptyState
          variant="notes"
          title={`Aucune note ${STATUTS.find(s => s.value === filterStatut)?.label.toLowerCase() ?? ''}`}
          description="Toutes les notes soumises par les enseignants apparaîtront ici."
        />
      ) : (
        <div className="space-y-4">
          {Object.entries(parEcue).map(([key, groupe]) => {
            const notesSoumises = groupe.notes.filter(n => n.statut === 'SOUMISE')
            const moy = groupe.notes.length
              ? (groupe.notes.reduce((s, n) => s + n.valeur, 0) / groupe.notes.length).toFixed(2)
              : null

            return (
              <div key={key} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                {/* Header groupe */}
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                  <div>
                    <span className="font-mono font-bold text-blue-700">{groupe.ecue_code}</span>
                    <span className="text-gray-700 ml-2">{groupe.ecue_intitule}</span>
                    <span className="ml-2 text-xs text-gray-500">— {groupe.type_eval}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    {moy && <span className="text-sm text-gray-500">Moy: <strong>{moy}/20</strong></span>}
                    {notesSoumises.length > 0 && filterStatut === 'SOUMISE' && (
                      <button
                        onClick={() => {
                          const ecueId = notesSoumises[0].ecue
                          validerEcue.mutate({ ecueId, typeEval: groupe.type_eval })
                        }}
                        disabled={validerEcue.isPending}
                        className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 disabled:opacity-50">
                        <CheckCheck size={14} /> Tout valider ({notesSoumises.length})
                      </button>
                    )}
                  </div>
                </div>

                {/* Table notes */}
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      {filterStatut === 'SOUMISE' && (
                        <th className="px-4 py-2 w-8">
                          <input type="checkbox"
                            checked={groupe.notes.every(n => selected.has(n.id))}
                            onChange={e => {
                              const next = new Set(selected)
                              groupe.notes.forEach(n => e.target.checked ? next.add(n.id) : next.delete(n.id))
                              setSelected(next)
                            }}
                            className="rounded border-gray-300" />
                        </th>
                      )}
                      <th className="px-4 py-2 text-left text-gray-500 font-medium">Matricule</th>
                      <th className="px-4 py-2 text-left text-gray-500 font-medium">Étudiant</th>
                      <th className="px-4 py-2 text-center text-gray-500 font-medium">Note</th>
                      <th className="px-4 py-2 text-center text-gray-500 font-medium">Coef.</th>
                      <th className="px-4 py-2 text-left text-gray-500 font-medium">Saisi par</th>
                      <th className="px-4 py-2 text-center text-gray-500 font-medium">Statut</th>
                      {filterStatut === 'SOUMISE' && (
                        <th className="px-4 py-2 text-center text-gray-500 font-medium">Actions</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {groupe.notes.map(note => (
                      <tr key={note.id} className={`hover:bg-gray-50 ${selected.has(note.id) ? 'bg-blue-50' : ''}`}>
                        {filterStatut === 'SOUMISE' && (
                          <td className="px-4 py-2">
                            <input type="checkbox" checked={selected.has(note.id)}
                              onChange={() => toggleSelect(note.id)}
                              className="rounded border-gray-300" />
                          </td>
                        )}
                        <td className="px-4 py-2 font-mono text-xs text-blue-600">{note.etudiant_matricule}</td>
                        <td className="px-4 py-2 text-gray-800">{note.etudiant_nom}</td>
                        <td className="px-4 py-2 text-center">
                          <span className={`font-bold ${note.valeur >= 10 ? 'text-green-600' : 'text-red-600'}`}>
                            {formatNote(note.valeur)}/20
                          </span>
                        </td>
                        <td className="px-4 py-2 text-center text-gray-500">{note.coefficient}</td>
                        <td className="px-4 py-2 text-gray-500 text-xs">{note.saisie_par_nom}</td>
                        <td className="px-4 py-2 text-center">
                          <Badge variant={
                            note.statut === 'VALIDEE' ? 'green' :
                            note.statut === 'SOUMISE' ? 'orange' :
                            note.statut === 'REJETEE' ? 'red' : 'gray'
                          }>
                            {note.statut_display}
                          </Badge>
                        </td>
                        {filterStatut === 'SOUMISE' && (
                          <td className="px-4 py-2">
                            <div className="flex items-center justify-center gap-1">
                              <button onClick={() => validerNote.mutate(note.id)}
                                disabled={validerNote.isPending}
                                className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg" title="Valider">
                                <CheckCircle size={16} />
                              </button>
                              <button onClick={() => setRejetModal(note.id)}
                                className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg" title="Rejeter">
                                <XCircle size={16} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal rejet */}
      {rejetModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h3 className="font-semibold text-gray-800">Rejeter la note</h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Motif du rejet</label>
              <textarea value={commentaire} onChange={e => setCommentaire(e.target.value)}
                rows={3} placeholder="Expliquez pourquoi cette note est rejetée..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none" />
            </div>
            <div className="flex gap-2">
              <button onClick={() => { setRejetModal(null); setCommentaire('') }}
                className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
                Annuler
              </button>
              <button onClick={() => rejeterNote.mutate({ id: rejetModal, comm: commentaire })}
                disabled={rejeterNote.isPending}
                className="flex-1 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50">
                {rejeterNote.isPending ? '...' : 'Rejeter'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
