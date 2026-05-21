import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { financeAPI } from '@/services/api'
import toast from 'react-hot-toast'
import { DollarSign, Receipt, CheckCircle, AlertCircle } from 'lucide-react'

export default function Paiements() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [selectedDossier, setSelectedDossier] = useState<any>(null)
  const [montant, setMontant] = useState('')
  const [modePaiement, setModePaiement] = useState('ESPECE')
  const [reference, setReference] = useState('')
  const queryClient = useQueryClient()

  const { data: dossiers, isLoading } = useQuery({
    queryKey: ['dossiers-financiers', page, search],
    queryFn: () => financeAPI.listDossiers({ page: page.toString(), search }).then(r => r.data)
  })

  const enregistrerMutation = useMutation({
    mutationFn: (data: any) => financeAPI.enregistrerPaiement(data),
    onSuccess: () => {
      toast.success('Paiement enregistré avec succès')
      setShowModal(false)
      setMontant('')
      setReference('')
      queryClient.invalidateQueries({ queryKey: ['dossiers-financiers'] })
    },
    onError: () => toast.error('Erreur lors de l\'enregistrement')
  })

  const handleEnregistrer = () => {
    if (!selectedDossier || !montant) return
    enregistrerMutation.mutate({
      dossier_financier: selectedDossier.id,
      montant: Number(montant),
      mode_paiement: modePaiement,
      reference_transaction: reference || undefined
    })
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Gestion des Paiements</h1>
        <p className="text-gray-600 mt-1">Enregistrement et suivi des paiements étudiants</p>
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
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Montant dû</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Payé</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Reste</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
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
                  <td className="px-4 py-3 font-medium">{dossier.montant_du.toLocaleString()} FCFA</td>
                  <td className="px-4 py-3 text-green-600">{dossier.montant_paye.toLocaleString()} FCFA</td>
                  <td className="px-4 py-3 text-red-600 font-medium">{dossier.solde_restant.toLocaleString()} FCFA</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      dossier.statut === 'EN_REGLE' ? 'bg-green-100 text-green-800' :
                      dossier.statut === 'PARTIEL' ? 'bg-yellow-100 text-yellow-800' :
                      dossier.statut === 'EXONERE' ? 'bg-blue-100 text-blue-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {dossier.statut_display}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => {
                        setSelectedDossier(dossier)
                        setShowModal(true)
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                    >
                      Enregistrer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && selectedDossier && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Enregistrer un paiement</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Étudiant</label>
                <p className="text-gray-900">{selectedDossier.etudiant_nom}</p>
                <p className="text-sm text-gray-500">Reste à payer: {selectedDossier.solde_restant.toLocaleString()} FCFA</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Montant</label>
                <input
                  type="number"
                  value={montant}
                  onChange={(e) => setMontant(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="Montant en FCFA"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mode de paiement</label>
                <select
                  value={modePaiement}
                  onChange={(e) => setModePaiement(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="ESPECE">Espèces</option>
                  <option value="VIREMENT">Virement bancaire</option>
                  <option value="WAVE">Wave</option>
                  <option value="ORANGE_MONEY">Orange Money</option>
                  <option value="MTN_MONEY">MTN Money</option>
                  <option value="CHEQUE">Chèque</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Référence (optionnel)</label>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="Numéro de transaction"
                />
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
                onClick={handleEnregistrer}
                disabled={!montant || enregistrerMutation.isPending}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300"
              >
                {enregistrerMutation.isPending ? 'Enregistrement...' : 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
