import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { coreAPI } from '@/services/api'
import toast from 'react-hot-toast'
import { Calendar, Plus, Edit, Trash2, CheckCircle } from 'lucide-react'

export default function GestionAnnees() {
  const [page, setPage] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [formData, setFormData] = useState({
    libelle: '',
    campus: '',
    date_debut: '',
    date_fin: '',
    semestre_actuel: 1,
    est_active: false,
  })

  const EMPTY = { libelle: '', campus: '', date_debut: '', date_fin: '', semestre_actuel: 1, est_active: false }

  const formatErrors = (e: { response?: { data?: Record<string, unknown> } }, fallback: string) => {
    const errors = e.response?.data ?? {}
    const msgs = Object.entries(errors).map(([k, v]) => `${k} : ${Array.isArray(v) ? v.join(', ') : String(v)}`)
    return msgs.join(' | ') || fallback
  }
  const queryClient = useQueryClient()

  const { data: annees, isLoading } = useQuery({
    queryKey: ['annees-academiques', page],
    queryFn: () => coreAPI.listAnnees({ page: page.toString() }).then(r => r.data)
  })

  const { data: campus } = useQuery({
    queryKey: ['campus'],
    queryFn: () => coreAPI.listCampus().then(r => r.data)
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => coreAPI.createAnnee(data),
    onSuccess: () => {
      toast.success('Année académique créée avec succès')
      setShowModal(false)
      setFormData(EMPTY)
      queryClient.invalidateQueries({ queryKey: ['annees-academiques'] })
    },
    onError: (e: any) => toast.error(formatErrors(e, 'Erreur lors de la création')),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => coreAPI.updateAnnee(id, data),
    onSuccess: () => {
      toast.success('Année académique mise à jour')
      setShowModal(false)
      setEditing(null)
      setFormData(EMPTY)
      queryClient.invalidateQueries({ queryKey: ['annees-academiques'] })
    },
    onError: (e: any) => toast.error(formatErrors(e, 'Erreur lors de la mise à jour')),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => coreAPI.deleteAnnee(id),
    onSuccess: () => {
      toast.success('Année académique supprimée')
      queryClient.invalidateQueries({ queryKey: ['annees-academiques'] })
    },
    onError: (e: any) => toast.error(formatErrors(e, 'Erreur lors de la suppression')),
  })

  const handleSubmit = () => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: formData })
    } else {
      createMutation.mutate(formData)
    }
  }

  const handleEdit = (annee: any) => {
    setEditing(annee)
    setFormData({
      libelle: annee.libelle,
      campus: annee.campus,
      date_debut: annee.date_debut ?? '',
      date_fin: annee.date_fin ?? '',
      semestre_actuel: annee.semestre_actuel ?? 1,
      est_active: annee.est_active,
    })
    setShowModal(true)
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestion des Années Académiques</h1>
          <p className="text-gray-600 mt-1">Configuration des années universitaires</p>
        </div>
        <button
          onClick={() => {
            setEditing(null)
            setFormData(EMPTY)
            setShowModal(true)
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Nouvelle Année
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        {isLoading ? (
          <div className="p-8 text-center">Chargement...</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Libellé</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Campus</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Semestre Actuel</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {annees?.results?.map((annee: any) => (
                <tr key={annee.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{annee.libelle}</td>
                  <td className="px-4 py-3 text-gray-700">{annee.campus_nom}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {annee.est_active && <CheckCircle className="w-4 h-4 text-green-500" />}
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        annee.est_active ? 'bg-green-100 text-green-800' :
                        annee.est_cloturee ? 'bg-gray-100 text-gray-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {annee.est_active ? 'Active' : annee.est_cloturee ? 'Clôturée' : 'Inactive'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">S{annee.semestre_actuel || '-'}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleEdit(annee)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Modifier"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm('Confirmer la suppression?')) {
                            deleteMutation.mutate(annee.id)
                          }
                        }}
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

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">
              {editing ? 'Modifier l\'année' : 'Nouvelle année académique'}
            </h3>
            <div className="space-y-4">
              <div>
                <label htmlFor="annee_libelle" className="block text-sm font-medium text-gray-700 mb-1">Libellé</label>
                <input
                  id="annee_libelle"
                  type="text"
                  value={formData.libelle}
                  onChange={(e) => setFormData({ ...formData, libelle: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="Ex: 2025-2026"
                />
              </div>
              <div>
                <label htmlFor="annee_campus" className="block text-sm font-medium text-gray-700 mb-1">Campus</label>
                <select
                  id="annee_campus"
                  value={formData.campus}
                  onChange={(e) => setFormData({ ...formData, campus: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Sélectionner...</option>
                  {campus?.results?.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.nom}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="annee_date_debut" className="block text-sm font-medium text-gray-700 mb-1">Date début</label>
                  <input
                    id="annee_date_debut"
                    type="date"
                    value={formData.date_debut}
                    onChange={(e) => setFormData({ ...formData, date_debut: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="annee_date_fin" className="block text-sm font-medium text-gray-700 mb-1">Date fin</label>
                  <input
                    id="annee_date_fin"
                    type="date"
                    value={formData.date_fin}
                    onChange={(e) => setFormData({ ...formData, date_fin: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="annee_semestre" className="block text-sm font-medium text-gray-700 mb-1">Semestre actuel</label>
                <select
                  id="annee_semestre"
                  value={formData.semestre_actuel}
                  onChange={(e) => setFormData({ ...formData, semestre_actuel: Number(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                >
                  <option value={1}>Semestre 1</option>
                  <option value={2}>Semestre 2</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="annee_est_active"
                  type="checkbox"
                  checked={formData.est_active}
                  onChange={(e) => setFormData({ ...formData, est_active: e.target.checked })}
                  className="w-4 h-4"
                />
                <label htmlFor="annee_est_active" className="text-sm text-gray-700">Activer cette année</label>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={handleSubmit}
                disabled={!formData.libelle || !formData.campus || !formData.date_debut || !formData.date_fin || createMutation.isPending || updateMutation.isPending}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300"
              >
                {editing ? 'Mettre à jour' : 'Créer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
