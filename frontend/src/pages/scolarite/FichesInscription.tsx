import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { inscriptionsAPI } from '@/services/api'
import toast from 'react-hot-toast'
import { FileText, CheckCircle, XCircle, Eye, Download } from 'lucide-react'

export default function FichesInscription() {
  const [page, setPage] = useState(1)
  const [statut, setStatut] = useState('')
  const queryClient = useQueryClient()

  const { data: fiches, isLoading } = useQuery({
    queryKey: ['fiches-inscription', page, statut],
    queryFn: () => inscriptionsAPI.listFiches({ page: page.toString(), statut }).then(r => r.data)
  })

  const validerMutation = useMutation({
    mutationFn: (id: string) => inscriptionsAPI.validerFiche(id),
    onSuccess: () => {
      toast.success('Fiche validée avec succès')
      queryClient.invalidateQueries({ queryKey: ['fiches-inscription'] })
    },
    onError: () => toast.error('Erreur lors de la validation')
  })

  const refuserMutation = useMutation({
    mutationFn: ({ id, motif }: { id: string; motif: string }) => 
      inscriptionsAPI.refuserFiche(id, { motif }),
    onSuccess: () => {
      toast.success('Fiche refusée')
      queryClient.invalidateQueries({ queryKey: ['fiches-inscription'] })
    },
    onError: () => toast.error('Erreur lors du refus')
  })

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Fiches d'Inscription</h1>
        <p className="text-gray-600 mt-1">Gestion des fiches d'inscription des étudiants</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-200 flex gap-4">
          <select
            value={statut}
            onChange={(e) => setStatut(e.target.value)}
            aria-label="Filtrer par statut de la fiche"
            title="Filtrer par statut de la fiche"
            className="px-4 py-2 border border-gray-300 rounded-lg"
          >
            <option value="">Tous les statuts</option>
            <option value="BROUILLON">Brouillon</option>
            <option value="COMPLETE">Complète</option>
            <option value="VALIDEE">Validée</option>
            <option value="REFUSEE">Refusée</option>
          </select>
        </div>

        {isLoading ? (
          <div className="p-8 text-center">Chargement...</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Étudiant</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Filière</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {fiches?.results?.map((fiche: any) => (
                <tr key={fiche.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{fiche.etudiant_nom}</div>
                    <div className="text-sm text-gray-500">{fiche.etudiant_matricule}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{fiche.filiere_nom}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      fiche.statut === 'VALIDEE' ? 'bg-green-100 text-green-800' :
                      fiche.statut === 'REFUSEE' ? 'bg-red-100 text-red-800' :
                      fiche.statut === 'COMPLETE' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {fiche.statut_display}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-sm">
                    {new Date(fiche.date_creation).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      {fiche.statut === 'COMPLETE' && (
                        <>
                          <button
                            onClick={() => validerMutation.mutate(fiche.id)}
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                            title="Valider"
                          >
                            <CheckCircle className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => {
                              const motif = prompt('Motif du refus:')
                              if (motif) refuserMutation.mutate({ id: fiche.id, motif })
                            }}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                            title="Refuser"
                          >
                            <XCircle className="w-5 h-5" />
                          </button>
                        </>
                      )}
                      <button className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg" title="Voir">
                        <Eye className="w-5 h-5" />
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
