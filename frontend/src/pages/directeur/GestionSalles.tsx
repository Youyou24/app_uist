import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { coreAPI } from '@/services/api'
import toast from 'react-hot-toast'
import { Building2, Plus, Edit, Trash2, DoorOpen } from 'lucide-react'

export default function GestionSalles() {
  const [page, setPage] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [formData, setFormData] = useState({ code: '', nom: '', type: 'SALLE_TD', capacite: '', campus: '' })
  const queryClient = useQueryClient()

  const { data: salles, isLoading } = useQuery({
    queryKey: ['salles', page],
    queryFn: () => coreAPI.listSalles({ page: page.toString() }).then(r => r.data)
  })

  const { data: campus } = useQuery({
    queryKey: ['campus'],
    queryFn: () => coreAPI.listCampus().then(r => r.data)
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => coreAPI.createSalle(data),
    onSuccess: () => {
      toast.success('Salle créée avec succès')
      setShowModal(false)
      setFormData({ code: '', nom: '', type: 'SALLE_TD', capacite: '', campus: '' })
      queryClient.invalidateQueries({ queryKey: ['salles'] })
    },
    onError: () => toast.error('Erreur lors de la création')
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => coreAPI.updateSalle(id, data),
    onSuccess: () => {
      toast.success('Salle mise à jour')
      setShowModal(false)
      setEditing(null)
      setFormData({ code: '', nom: '', type: 'SALLE_TD', capacite: '', campus: '' })
      queryClient.invalidateQueries({ queryKey: ['salles'] })
    },
    onError: () => toast.error('Erreur lors de la mise à jour')
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => coreAPI.deleteSalle(id),
    onSuccess: () => {
      toast.success('Salle supprimée')
      queryClient.invalidateQueries({ queryKey: ['salles'] })
    },
    onError: () => toast.error('Erreur lors de la suppression')
  })

  const handleSubmit = () => {
    const data = {
      ...formData,
      capacite: Number(formData.capacite)
    }
    if (editing) {
      updateMutation.mutate({ id: editing.id, data })
    } else {
      createMutation.mutate(data)
    }
  }

  const handleEdit = (salle: any) => {
    setEditing(salle)
    setFormData({
      code: salle.code,
      nom: salle.nom,
      type: salle.type,
      capacite: salle.capacite?.toString() || '',
      campus: salle.campus || ''
    })
    setShowModal(true)
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestion des Salles</h1>
          <p className="text-gray-600 mt-1">Configuration des salles de cours et laboratoires</p>
        </div>
        <button
          onClick={() => {
            setEditing(null)
            setFormData({ code: '', nom: '', type: 'SALLE_TD', capacite: '', campus: '' })
            setShowModal(true)
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Nouvelle Salle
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
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Capacité</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Campus</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {salles?.results?.map((salle: any) => (
                <tr key={salle.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{salle.code}</td>
                  <td className="px-4 py-3 text-gray-700">{salle.nom}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      salle.type === 'AMPHITHEATRE' ? 'bg-purple-100 text-purple-800' :
                      salle.type === 'LABO_INFO' ? 'bg-green-100 text-green-800' :
                      salle.type === 'LABO_SCIENCE' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {salle.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{salle.capacite || '-'}</td>
                  <td className="px-4 py-3 text-gray-600">{salle.campus_nom || '-'}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleEdit(salle)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Modifier"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm('Confirmer la suppression?')) {
                            deleteMutation.mutate(salle.id)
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
              {editing ? 'Modifier la salle' : 'Nouvelle salle'}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Code</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="Ex: S101"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                <input
                  type="text"
                  value={formData.nom}
                  onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="Ex: Salle 101"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="SALLE_TD">Salle de TD</option>
                  <option value="AMPHITHEATRE">Amphithéâtre</option>
                  <option value="LABO_INFO">Labo Informatique</option>
                  <option value="LABO_SCIENCE">Labo Scientifique</option>
                  <option value="SALLE_EXAMEN">Salle d'Examen</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Capacité</label>
                <input
                  type="number"
                  value={formData.capacite}
                  onChange={(e) => setFormData({ ...formData, capacite: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="Ex: 50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Campus</label>
                <select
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
