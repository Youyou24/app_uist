import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { financeAPI } from '@/services/api'
import toast from 'react-hot-toast'
import { DollarSign, Plus, Edit, Trash2 } from 'lucide-react'

export default function GrillesTarifaires() {
  const [page, setPage] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [formData, setFormData] = useState({
    type_frais: '',
    montant: '',
    filiere: '',
    niveau: '',
    grade: ''
  })
  const queryClient = useQueryClient()

  const { data: frais, isLoading } = useQuery({
    queryKey: ['frais', page],
    queryFn: () => financeAPI.listFrais({ page: page.toString() }).then(r => r.data)
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => financeAPI.createFrais(data),
    onSuccess: () => {
      toast.success('Frais créés avec succès')
      setShowModal(false)
      setFormData({ type_frais: '', montant: '', filiere: '', niveau: '', grade: '' })
      queryClient.invalidateQueries({ queryKey: ['frais'] })
    },
    onError: () => toast.error('Erreur lors de la création')
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => financeAPI.updateFrais(id, data),
    onSuccess: () => {
      toast.success('Frais mis à jour')
      setShowModal(false)
      setEditing(null)
      setFormData({ type_frais: '', montant: '', filiere: '', niveau: '', grade: '' })
      queryClient.invalidateQueries({ queryKey: ['frais'] })
    },
    onError: () => toast.error('Erreur lors de la mise à jour')
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => financeAPI.deleteFrais(id),
    onSuccess: () => {
      toast.success('Frais supprimés')
      queryClient.invalidateQueries({ queryKey: ['frais'] })
    },
    onError: () => toast.error('Erreur lors de la suppression')
  })

  const handleSubmit = () => {
    const data = {
      ...formData,
      montant: Number(formData.montant)
    }
    if (editing) {
      updateMutation.mutate({ id: editing.id, data })
    } else {
      createMutation.mutate(data)
    }
  }

  const handleEdit = (frais: any) => {
    setEditing(frais)
    setFormData({
      type_frais: frais.type_frais,
      montant: frais.montant.toString(),
      filiere: frais.filiere || '',
      niveau: frais.niveau || '',
      grade: frais.grade || ''
    })
    setShowModal(true)
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Grilles Tarifaires</h1>
          <p className="text-gray-600 mt-1">Configuration des frais de scolarité</p>
        </div>
        <button
          onClick={() => {
            setEditing(null)
            setFormData({ type_frais: '', montant: '', filiere: '', niveau: '', grade: '' })
            setShowModal(true)
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Nouveau Frais
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        {isLoading ? (
          <div className="p-8 text-center">Chargement...</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Montant</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Filière</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Niveau</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Grade</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {frais?.results?.map((f: any) => (
                <tr key={f.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{f.type_frais}</td>
                  <td className="px-4 py-3 text-gray-700">{Number(f.montant).toLocaleString()} FCFA</td>
                  <td className="px-4 py-3 text-gray-600">{f.filiere || 'Toutes'}</td>
                  <td className="px-4 py-3 text-gray-600">{f.niveau || 'Tous'}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                      {f.grade || 'Tous'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleEdit(f)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Modifier"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm('Confirmer la suppression?')) {
                            deleteMutation.mutate(f.id)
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
              {editing ? 'Modifier les frais' : 'Nouveaux frais'}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type de frais</label>
                <select
                  value={formData.type_frais}
                  onChange={(e) => setFormData({ ...formData, type_frais: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Sélectionner...</option>
                  <option value="INSCRIPTION">Inscription</option>
                  <option value="SCOLARITE_S1">Scolarité S1</option>
                  <option value="SCOLARITE_S2">Scolarité S2</option>
                  <option value="FRAIS_ANNEXES">Frais annexes</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Montant (FCFA)</label>
                <input
                  type="number"
                  value={formData.montant}
                  onChange={(e) => setFormData({ ...formData, montant: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="Ex: 250000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Filière (optionnel)</label>
                <select
                  value={formData.filiere}
                  onChange={(e) => setFormData({ ...formData, filiere: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Toutes les filières</option>
                  <option value="DAWM">DAWM</option>
                  <option value="RGL">RGL</option>
                  <option value="DRT">DRT</option>
                  <option value="GEC">GEC</option>
                  <option value="BTS-INFO">BTS-INFO</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Niveau (optionnel)</label>
                <select
                  value={formData.niveau}
                  onChange={(e) => setFormData({ ...formData, niveau: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Tous les niveaux</option>
                  <option value="L1">L1</option>
                  <option value="L2">L2</option>
                  <option value="L3">L3</option>
                  <option value="M1">M1</option>
                  <option value="M2">M2</option>
                  <option value="BTS1">BTS1</option>
                  <option value="BTS2">BTS2</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Grade (optionnel)</label>
                <select
                  value={formData.grade}
                  onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Tous les grades</option>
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
                disabled={!formData.type_frais || !formData.montant}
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
