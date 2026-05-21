import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { reportingAPI } from '@/services/api'
import toast from 'react-hot-toast'
import { FileText, Download, CheckCircle, AlertCircle, Filter } from 'lucide-react'

export default function PVJury() {
  const [page, setPage] = useState(1)
  const [type, setType] = useState('')
  const [semestre, setSemestre] = useState('')
  const queryClient = useQueryClient()

  const { data: pvs, isLoading } = useQuery({
    queryKey: ['pv-jury', page, type, semestre],
    queryFn: () => reportingAPI.listPV({ page: page.toString(), type, semestre }).then(r => r.data)
  })

  const validerMutation = useMutation({
    mutationFn: (id: string) => reportingAPI.validerPV(id),
    onSuccess: () => {
      toast.success('PV validé')
      queryClient.invalidateQueries({ queryKey: ['pv-jury'] })
    },
    onError: () => toast.error('Erreur lors de la validation')
  })

  const publierMutation = useMutation({
    mutationFn: (id: string) => reportingAPI.publierPV(id),
    onSuccess: () => {
      toast.success('PV publié')
      queryClient.invalidateQueries({ queryKey: ['pv-jury'] })
    },
    onError: () => toast.error('Erreur lors de la publication')
  })

  const exportMutation = useMutation({
    mutationFn: (params?: any) => reportingAPI.exportPDFPV(params),
    onSuccess: (response) => {
      const blob = response.data
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'pv-jury.pdf'
      a.click()
      window.URL.revokeObjectURL(url)
    },
    onError: () => toast.error('Erreur lors de l\'export')
  })

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">PV de Jury</h1>
          <p className="text-gray-600 mt-1">Gestion des procès-verbaux de jury</p>
        </div>
        <button
          onClick={() => exportMutation.mutate({})}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          Exporter PDF
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-gray-500" />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            aria-label="Filtrer par type de PV"
            title="Filtrer par type de PV"
            className="px-4 py-2 border border-gray-300 rounded-lg"
          >
            <option value="">Tous les types</option>
            <option value="SEMESTRIEL">Semestriel</option>
            <option value="ADMISSIBILITE">Admissibilité</option>
            <option value="ADMISSION">Admission</option>
            <option value="DEROGATOIRE">Dérogatoire</option>
          </select>
          <select
            value={semestre}
            onChange={(e) => setSemestre(e.target.value)}
            aria-label="Filtrer par semestre"
            title="Filtrer par semestre"
            className="px-4 py-2 border border-gray-300 rounded-lg"
          >
            <option value="">Tous les semestres</option>
            <option value="1">Semestre 1</option>
            <option value="2">Semestre 2</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        {isLoading ? (
          <div className="p-8 text-center">Chargement...</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Année</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Semestre</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Filière</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {pvs?.results?.map((pv: any) => (
                <tr key={pv.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                      {pv.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{pv.annee_academique}</td>
                  <td className="px-4 py-3 text-gray-700">S{pv.semestre || '-'}</td>
                  <td className="px-4 py-3 text-gray-700">{pv.filiere_nom || '-'}</td>
                  <td className="px-4 py-3 text-gray-500 text-sm">
                    {pv.date_creation ? new Date(pv.date_creation).toLocaleDateString('fr-FR') : '-'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      pv.statut === 'PUBLIE' ? 'bg-green-100 text-green-800' :
                      pv.statut === 'VALIDE' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {pv.statut}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      {pv.statut === 'BROUILLON' && (
                        <button
                          onClick={() => validerMutation.mutate(pv.id)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                          title="Valider"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                      {pv.statut === 'VALIDE' && (
                        <button
                          onClick={() => publierMutation.mutate(pv.id)}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                          title="Publier"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => exportMutation.mutate({ id: pv.id })}
                        className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg"
                        title="Télécharger"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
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
