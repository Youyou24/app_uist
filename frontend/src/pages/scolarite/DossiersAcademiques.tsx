import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { creditsAPI } from '@/services/api'
import toast from 'react-hot-toast'
import { FolderOpen, GraduationCap, CheckCircle, AlertCircle } from 'lucide-react'

export default function DossiersAcademiques() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const queryClient = useQueryClient()

  const { data: dossiers, isLoading } = useQuery({
    queryKey: ['dossiers-academiques', page, search],
    queryFn: () => creditsAPI.listDossiers({ page: page.toString(), search }).then(r => r.data)
  })

  const cloturerMutation = useMutation({
    mutationFn: (id: string) => creditsAPI.cloturer(id),
    onSuccess: () => {
      toast.success('Dossier clôturé avec succès')
      queryClient.invalidateQueries({ queryKey: ['dossiers-academiques'] })
    },
    onError: () => toast.error('Erreur lors de la clôture')
  })

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Dossiers Académiques</h1>
        <p className="text-gray-600 mt-1">Suivi des dossiers et crédits des étudiants</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <input
            type="text"
            placeholder="Rechercher un étudiant..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-lg"
          />
        </div>

        {isLoading ? (
          <div className="p-8 text-center">Chargement...</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Étudiant</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Année</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Crédits S1</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Crédits S2</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Moyenne</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Décision</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {dossiers?.results?.map((dossier: any) => (
                <tr key={dossier.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{dossier.etudiant_nom}</div>
                    <div className="text-sm text-gray-500">{dossier.etudiant_matricule}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{dossier.annee_libelle}</td>
                  <td className="px-4 py-3">
                    <div className="text-sm">
                      {dossier.credits_acquis_s1} / {dossier.credits_total_s1}
                    </div>
                    {dossier.s1_valide && <CheckCircle className="w-4 h-4 text-green-500 inline" />}
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm">
                      {dossier.credits_acquis_s2} / {dossier.credits_total_s2}
                    </div>
                    {dossier.s2_valide && <CheckCircle className="w-4 h-4 text-green-500 inline" />}
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {dossier.moyenne_annuelle ? dossier.moyenne_annuelle.toFixed(2) : '-'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      dossier.decision === 'PASSAGE_DEFINITIF' ? 'bg-green-100 text-green-800' :
                      dossier.decision === 'PASSAGE_AVEC_DETTES' ? 'bg-yellow-100 text-yellow-800' :
                      dossier.decision === 'REDOUBLEMENT' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {dossier.decision_display}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {dossier.statut === 'ACTIF' && (
                      <button
                        onClick={() => {
                          if (confirm('Confirmer la clôture du dossier?')) {
                            cloturerMutation.mutate(dossier.id)
                          }
                        }}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Clôturer"
                      >
                        <FolderOpen className="w-5 h-5" />
                      </button>
                    )}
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
