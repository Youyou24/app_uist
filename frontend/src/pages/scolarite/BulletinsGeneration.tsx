import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { reportingAPI, coreAPI, maquettesAPI } from '@/services/api'
import toast from 'react-hot-toast'
import { FileText, Download, CheckCircle, Eye } from 'lucide-react'

export default function BulletinsGeneration() {
  const [semestre, setSemestre] = useState(1)
  const [anneeId, setAnneeId] = useState('')
  const [maquetteId, setMaquetteId] = useState('')
  const queryClient = useQueryClient()

  const { data: annees } = useQuery({
    queryKey: ['annees-academiques'],
    queryFn: () => coreAPI.listAnnees().then(r => r.data)
  })

  const { data: maquettes } = useQuery({
    queryKey: ['maquettes-campus', anneeId],
    queryFn: () => maquettesAPI.listCampus({ annee_academique: anneeId, statut: 'ACTIVE' }).then(r => r.data),
    enabled: !!anneeId
  })

  const { data: bulletins } = useQuery({
    queryKey: ['bulletins', semestre, anneeId, maquetteId],
    queryFn: () => reportingAPI.listBulletins({ semestre: semestre.toString(), annee_academique: anneeId, maquette_campus: maquetteId }).then(r => r.data),
    enabled: !!maquetteId
  })

  const genererMutation = useMutation({
    mutationFn: () => reportingAPI.genererSemestre({
      semestre,
      annee_academique: anneeId,
      maquette_campus: maquetteId
    }),
    onSuccess: () => {
      toast.success('Bulletins générés avec succès')
      queryClient.invalidateQueries({ queryKey: ['bulletins'] })
    },
    onError: () => toast.error('Erreur lors de la génération')
  })

  const publierMutation = useMutation({
    mutationFn: (id: string) => reportingAPI.publierBulletin(id),
    onSuccess: () => {
      toast.success('Bulletin publié')
      queryClient.invalidateQueries({ queryKey: ['bulletins'] })
    },
    onError: () => toast.error('Erreur lors de la publication')
  })

  const telechargerMutation = useMutation({
    mutationFn: (id: string) => reportingAPI.telechargerBulletin(id),
    onSuccess: (response) => {
      const blob = response.data
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'bulletin.pdf'
      a.click()
      window.URL.revokeObjectURL(url)
    },
    onError: () => toast.error('Erreur lors du téléchargement')
  })

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Génération des Bulletins</h1>
        <p className="text-gray-600 mt-1">Génération et publication des bulletins semestriels</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Année Académique</label>
            <select
              value={anneeId}
              onChange={(e) => setAnneeId(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            >
              <option value="">Sélectionner...</option>
              {annees?.results?.map((a: any) => (
                <option key={a.id} value={a.id}>{a.libelle}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Maquette Campus</label>
            <select
              value={maquetteId}
              onChange={(e) => setMaquetteId(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              disabled={!anneeId}
            >
              <option value="">Sélectionner...</option>
              {maquettes?.results?.map((m: any) => (
                <option key={m.id} value={m.id}>{m.maquette_code} - {m.campus_nom}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Semestre</label>
            <select
              value={semestre}
              onChange={(e) => setSemestre(Number(e.target.value))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            >
              <option value={1}>Semestre 1</option>
              <option value={2}>Semestre 2</option>
            </select>
          </div>
        </div>
        <div className="mt-4">
          <button
            onClick={() => genererMutation.mutate()}
            disabled={!maquetteId || genererMutation.isPending}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300"
          >
            {genererMutation.isPending ? 'Génération...' : 'Générer les Bulletins'}
          </button>
        </div>
      </div>

      {bulletins?.results && bulletins.results.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-4 border-b border-gray-200">
            <h2 className="font-semibold text-gray-900">Bulletins générés ({bulletins.count})</h2>
          </div>
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Étudiant</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Moyenne</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mention</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {bulletins.results.map((bulletin: any) => (
                <tr key={bulletin.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{bulletin.etudiant_nom}</div>
                    <div className="text-sm text-gray-500">{bulletin.etudiant_matricule}</div>
                  </td>
                  <td className="px-4 py-3 font-medium">{bulletin.moyenne?.toFixed(2) || '-'}</td>
                  <td className="px-4 py-3">{bulletin.mention || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      bulletin.statut === 'PUBLIE' ? 'bg-green-100 text-green-800' :
                      bulletin.statut === 'GENERE' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {bulletin.statut}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      {bulletin.statut === 'GENERE' && (
                        <button
                          onClick={() => publierMutation.mutate(bulletin.id)}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                          title="Publier"
                        >
                          <CheckCircle className="w-5 h-5" />
                        </button>
                      )}
                      <button
                        onClick={() => telechargerMutation.mutate(bulletin.id)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Télécharger PDF"
                      >
                        <Download className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
