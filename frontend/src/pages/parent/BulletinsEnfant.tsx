import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { reportingAPI } from '@/services/api'
import toast from 'react-hot-toast'
import { FileText, Download, Filter, Calendar } from 'lucide-react'

export default function BulletinsEnfant() {
  const [selectedEnfant, setSelectedEnfant] = useState('')

  const { data: enfants } = useQuery({
    queryKey: ['enfants'],
    queryFn: async () => {
      const response = await fetch('/api/v1/auth/liens-parents/')
      const data = await response.json()
      return data.results || []
    }
  })

  const { data: bulletins, isLoading } = useQuery({
    queryKey: ['bulletins-enfants', selectedEnfant],
    queryFn: () => reportingAPI.bulletinsEnfants({ etudiant: selectedEnfant }).then(r => r.data),
    enabled: !!selectedEnfant
  })

  const telechargerMutation = useMutation({
    mutationFn: (id: string) => reportingAPI.telechargerBulletin(id),
    onSuccess: (response) => {
      const blob = response.data
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'bulletin-enfant.pdf'
      a.click()
      window.URL.revokeObjectURL(url)
    },
    onError: () => toast.error('Erreur lors du téléchargement')
  })

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Bulletins de mes Enfants</h1>
        <p className="text-gray-600 mt-1">Consultation et téléchargement des bulletins</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-gray-500" />
          <select
            value={selectedEnfant}
            onChange={(e) => setSelectedEnfant(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg"
          >
            <option value="">Sélectionner un enfant...</option>
            {enfants?.map((enfant: any) => (
              <option key={enfant.etudiant_id} value={enfant.etudiant_id}>
                {enfant.etudiant_nom} - {enfant.filiere_nom}
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedEnfant && (
        <div className="space-y-4">
          {isLoading ? (
            <div className="p-8 text-center">Chargement...</div>
          ) : bulletins?.results && bulletins.results.length > 0 ? (
            bulletins.results.map((bulletin: any) => (
              <div key={bulletin.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <FileText className="w-5 h-5 text-blue-600" />
                      <h3 className="font-semibold text-gray-900">
                        Bulletin {bulletin.type === 'SEMESTRIEL' ? `Semestre ${bulletin.semestre}` : 'Annuel'}
                      </h3>
                    </div>
                    <div className="space-y-1 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>{bulletin.annee_academique}</span>
                      </div>
                      <div>Filière: {bulletin.filiere_nom}</div>
                      <div>Niveau: {bulletin.niveau_code}</div>
                      {bulletin.moyenne && (
                        <div className="font-medium text-gray-900">
                          Moyenne: {bulletin.moyenne.toFixed(2)}/20
                        </div>
                      )}
                      {bulletin.mention && (
                        <div className="text-blue-600 font-medium">
                          Mention: {bulletin.mention}
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => telechargerMutation.mutate(bulletin.id)}
                    disabled={telechargerMutation.isPending}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 disabled:bg-gray-300"
                  >
                    <Download className="w-4 h-4" />
                    Télécharger
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">Aucun bulletin disponible pour cet enfant</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
