import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { coreAPI } from '@/services/api'
import api from '@/lib/axios'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, MapPin, Users } from 'lucide-react'

interface Directeur {
  id: string
  matricule: string
  full_name: string
  email: string
  campus: string | null
  campus_nom: string | null
}

export default function GestionCampus() {
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [formData, setFormData] = useState({ code: '', nom: '', ville: '' })
  const [showAssign, setShowAssign] = useState(false)
  const [assigningCampusId, setAssigningCampusId] = useState<string | null>(null)
  const [assigningCampusNom, setAssigningCampusNom] = useState('')
  const [directeurId, setDirecteurId] = useState('')

  const queryClient = useQueryClient()

  const { data: campus, isLoading } = useQuery({
    queryKey: ['campus'],
    queryFn: () => coreAPI.listCampus({ est_actif: 'true' }).then(r => r.data)
  })

  // Charger les directeurs uniquement quand la modal d'assignation est ouverte
  const { data: directeursData, isLoading: directeursLoading } = useQuery({
    queryKey: ['directeurs-disponibles'],
    queryFn: () => api.get('/auth/users/', { params: { role: 'DIRECTEUR', limit: '100' } }).then(r => r.data),
    enabled: showAssign,
  })

  const directeurs: Directeur[] = directeursData?.results ?? []

  const createMutation = useMutation({
    mutationFn: (data: any) => coreAPI.createCampus(data),
    onSuccess: () => {
      toast.success('Campus créé avec succès')
      setShowModal(false)
      setFormData({ code: '', nom: '', ville: '' })
      queryClient.invalidateQueries({ queryKey: ['campus'] })
    },
    onError: () => toast.error('Erreur lors de la création')
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => coreAPI.updateCampus(id, data),
    onSuccess: () => {
      toast.success('Campus mis à jour')
      setShowModal(false)
      setEditing(null)
      setFormData({ code: '', nom: '', ville: '' })
      queryClient.invalidateQueries({ queryKey: ['campus'] })
    },
    onError: () => toast.error('Erreur lors de la mise à jour')
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => coreAPI.deleteCampus(id),
    onSuccess: () => {
      toast.success('Campus supprimé')
      queryClient.invalidateQueries({ queryKey: ['campus'] })
    },
    onError: () => toast.error('Erreur lors de la suppression')
  })

  const assignMutation = useMutation({
    mutationFn: ({ campusId, directeurId }: { campusId: string; directeurId: string }) =>
      api.patch(`/auth/users/${directeurId}/`, { campus: campusId }),
    onSuccess: () => {
      toast.success('Directeur attribué au campus')
      setShowAssign(false)
      setDirecteurId('')
      queryClient.invalidateQueries({ queryKey: ['campus'] })
      queryClient.invalidateQueries({ queryKey: ['directeurs-disponibles'] })
    },
    onError: () => toast.error("Erreur lors de l'attribution")
  })

  const handleSubmit = () => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: formData })
    } else {
      createMutation.mutate(formData)
    }
  }

  const handleEdit = (c: any) => {
    setEditing(c)
    setFormData({ code: c.code, nom: c.nom, ville: c.ville })
    setShowModal(true)
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestion des Campus</h1>
          <p className="text-gray-600 mt-1">Configuration des campus de l'UIST</p>
        </div>
        <button
          onClick={() => {
            setEditing(null)
            setFormData({ code: '', nom: '', ville: '' })
            setShowModal(true)
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Nouveau Campus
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
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ville</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {campus?.results?.map((c: any) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{c.code}</td>
                  <td className="px-4 py-3 text-gray-700">{c.nom}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 text-gray-600">
                      <MapPin className="w-4 h-4" />
                      {c.ville}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleEdit(c)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg" title="Modifier">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setAssigningCampusId(c.id)
                          setAssigningCampusNom(c.nom)
                          setShowAssign(true)
                          setDirecteurId('')
                        }}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                        title="Attribuer un directeur"
                      >
                        <Users className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => { if (confirm('Confirmer la suppression?')) deleteMutation.mutate(c.id) }}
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

      {/* Modal création/édition campus */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">{editing ? 'Modifier le campus' : 'Nouveau campus'}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Code</label>
                <input type="text" value={formData.code} onChange={e => setFormData({ ...formData, code: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg" placeholder="Ex: ABJ-PLATEAU" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                <input type="text" value={formData.nom} onChange={e => setFormData({ ...formData, nom: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg" placeholder="Ex: Campus Plateau" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ville</label>
                <input type="text" value={formData.ville} onChange={e => setFormData({ ...formData, ville: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg" placeholder="Ex: Abidjan" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
              <button onClick={handleSubmit} disabled={!formData.code || !formData.nom || !formData.ville}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300">
                {editing ? 'Mettre à jour' : 'Créer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal assignation directeur */}
      {showAssign && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setShowAssign(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-1">Attribuer un directeur</h3>
            <p className="text-sm text-gray-500 mb-4">Campus : <span className="font-medium text-gray-800">{assigningCampusNom}</span></p>

            {directeursLoading ? (
              <div className="py-8 text-center text-gray-400">Chargement des directeurs...</div>
            ) : directeurs.length === 0 ? (
              <div className="py-8 text-center text-gray-400">
                <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p>Aucun directeur disponible</p>
                <p className="text-xs mt-1">Créez d'abord un utilisateur avec le rôle « Directeur ».</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {directeurs.map(d => (
                  <label
                    key={d.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      directeurId === d.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <input type="radio" name="directeur" value={d.id} checked={directeurId === d.id}
                      onChange={() => setDirecteurId(d.id)} className="accent-blue-600" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-gray-800">{d.full_name}</p>
                      <p className="text-xs text-gray-500">{d.email}</p>
                    </div>
                    {d.campus_nom ? (
                      <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full shrink-0">{d.campus_nom}</span>
                    ) : (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full shrink-0">Disponible</span>
                    )}
                  </label>
                ))}
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowAssign(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
              <button
                onClick={() => { if (assigningCampusId && directeurId) assignMutation.mutate({ campusId: assigningCampusId, directeurId }) }}
                disabled={!directeurId || assignMutation.isPending}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                {assignMutation.isPending ? 'Attribution...' : 'Attribuer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
