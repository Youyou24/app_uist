import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { niveauxAPI } from '@/services/api'
import toast from 'react-hot-toast'
import { GraduationCap, Plus, Edit, Trash2 } from 'lucide-react'

export default function GestionNiveaux() {
  const [page, setPage] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [formData, setFormData] = useState({ code: '', nom: '', grade: 'LICENCE' })
  const queryClient = useQueryClient()

  const { data: niveaux, isLoading } = useQuery({
    queryKey: ['niveaux', page],
    queryFn: () => niveauxAPI.list({ page: page.toString() }).then(r => r.data)
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => niveauxAPI.create(data),
    onSuccess: () => {
      toast.success('Niveau créé avec succès')
      setShowModal(false)
      setFormData({ code: '', nom: '', grade: 'LICENCE' })
      queryClient.invalidateQueries({ queryKey: ['niveaux'] })
    },
    onError: () => toast.error('Erreur lors de la création')
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => niveauxAPI.update(id, data),
    onSuccess: () => {
      toast.success('Niveau mis à jour')
      setShowModal(false)
      setEditing(null)
      setFormData({ code: '', nom: '', grade: 'LICENCE' })
      queryClient.invalidateQueries({ queryKey: ['niveaux'] })
    },
    onError: () => toast.error('Erreur lors de la mise à jour')
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => niveauxAPI.delete(id),
    onSuccess: () => {
      toast.success('Niveau supprimé')
      queryClient.invalidateQueries({ queryKey: ['niveaux'] })
    },
    onError: () => toast.error('Erreur lors de la suppression')
  })

  const handleSubmit = () => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: formData })
    } else {
      createMutation.mutate(formData)
    }
  }

  const handleEdit = (niveau: any) => {
    setEditing(niveau)
    setFormData({ code: niveau.code, nom: niveau.nom, grade: niveau.grade })
    setShowModal(true)
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestion des Niveaux</h1>
          <p className="text-gray-600 mt-1">Configuration des niveaux d'étude (L1, L2, L3, M1, M2, BTS1, BTS2)</p>
        </div>
        <button
          onClick={() => {
            setEditing(null)
            setFormData({ code: '', nom: '', grade: 'LICENCE' })
            setShowModal(true)
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Nouveau Niveau
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        {isLoading ? (
          <div className="p-8 text-center">Chargement...</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Code</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nom</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Grade</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {niveaux?.results?.map((niveau: any) => (
                <tr key={niveau.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{niveau.code}</td>
                  <td className="px-4 py-3 text-gray-700">{niveau.nom}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                      {niveau.grade}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleEdit(niveau)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Modifier"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm('Confirmer la suppression?')) {
                            deleteMutation.mutate(niveau.id)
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
              {editing ? 'Modifier le niveau' : 'Nouveau niveau'}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Code</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="Ex: L1, M1, BTS1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                <input
                  type="text"
                  value={formData.nom}
                  onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="Ex: Licence 1, Master 1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Grade</label>
                <select
                  value={formData.grade}
                  onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="LICENCE">LICENCE</option>
                  <option value="MASTER">MASTER</option>
                  <option value="BTS">BTS</option>
                </select>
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
                disabled={!formData.code || !formData.nom}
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
