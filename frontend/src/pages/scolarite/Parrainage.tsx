import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { parrainageAPI } from '@/services/api'
import toast from 'react-hot-toast'
import { Users, UserPlus, RefreshCw } from 'lucide-react'

export default function Parrainage() {
  const [page, setPage] = useState(1)
  const [filiere, setFiliere] = useState('')
  const [niveau, setNiveau] = useState('')
  const queryClient = useQueryClient()

  const { data: parrainages, isLoading } = useQuery({
    queryKey: ['parrainages', page, filiere, niveau],
    queryFn: () => parrainageAPI.list({ page: page.toString(), filiere_code: filiere, niveau_code: niveau }).then(r => r.data)
  })

  const attribuerAutoMutation = useMutation({
    mutationFn: () => parrainageAPI.attribuerAuto({ filiere_code: filiere || undefined, niveau_code: niveau || undefined }),
    onSuccess: () => {
      toast.success('Parrainages attribués automatiquement')
      queryClient.invalidateQueries({ queryKey: ['parrainages'] })
    },
    onError: () => toast.error('Erreur lors de l\'attribution')
  })

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Gestion du Parrainage</h1>
        <p className="text-gray-600 mt-1">Attribution et suivi des parrains pour les nouveaux étudiants</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Filière</label>
            <select
              value={filiere}
              onChange={(e) => setFiliere(e.target.value)}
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
            <label className="block text-sm font-medium text-gray-700 mb-2">Niveau</label>
            <select
              value={niveau}
              onChange={(e) => setNiveau(e.target.value)}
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
          <div className="flex items-end">
            <button
              onClick={() => attribuerAutoMutation.mutate()}
              disabled={attribuerAutoMutation.isPending}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 flex items-center justify-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${attribuerAutoMutation.isPending ? 'animate-spin' : ''}`} />
              Attribution Auto
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        {isLoading ? (
          <div className="p-8 text-center">Chargement...</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Parrain</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Filleul</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Filière</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Niveau</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {parrainages?.results?.map((parrainage: any) => (
                <tr key={parrainage.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{parrainage.parrain_nom || '-'}</div>
                    <div className="text-sm text-gray-500">{parrainage.parrain_matricule || '-'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{parrainage.filleul_nom || '-'}</div>
                    <div className="text-sm text-gray-500">{parrainage.filleul_matricule || '-'}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{parrainage.filiere_code || '-'}</td>
                  <td className="px-4 py-3 text-gray-700">{parrainage.niveau_code || '-'}</td>
                  <td className="px-4 py-3 text-gray-500 text-sm">
                    {parrainage.date_creation ? new Date(parrainage.date_creation).toLocaleDateString('fr-FR') : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
