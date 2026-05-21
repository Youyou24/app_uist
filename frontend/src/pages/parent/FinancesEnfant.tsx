import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { financeAPI } from '@/services/api'
import { DollarSign, Receipt, Filter } from 'lucide-react'

export default function FinancesEnfant() {
  const [selectedEnfant, setSelectedEnfant] = useState('')

  const { data: enfants } = useQuery({
    queryKey: ['enfants'],
    queryFn: async () => {
      const response = await fetch('/api/v1/auth/liens-parents/')
      const data = await response.json()
      return data.results || []
    }
  })

  const { data: dossiers, isLoading } = useQuery({
    queryKey: ['finances-enfant', selectedEnfant],
    queryFn: () => financeAPI.listDossiers({ etudiant: selectedEnfant }).then(r => r.data),
    enabled: !!selectedEnfant
  })

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Finances de mes Enfants</h1>
        <p className="text-gray-600 mt-1">Suivi des paiements et frais de scolarité</p>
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
        <div className="space-y-6">
          {isLoading ? (
            <div className="p-8 text-center">Chargement...</div>
          ) : dossiers?.results && dossiers.results.length > 0 ? (
            dossiers.results.map((dossier: any) => (
              <div key={dossier.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-900">{dossier.annee_libelle}</h3>
                    <p className="text-sm text-gray-500">Filière: {dossier.filiere_nom || '-'}</p>
                  </div>
                  <span className={`px-3 py-1 text-sm rounded-full ${
                    dossier.statut === 'EN_REGLE' ? 'bg-green-100 text-green-800' :
                    dossier.statut === 'PARTIEL' ? 'bg-yellow-100 text-yellow-800' :
                    dossier.statut === 'EXONERE' ? 'bg-blue-100 text-blue-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {dossier.statut_display}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Montant dû</div>
                    <div className="text-2xl font-bold text-gray-900">
                      {dossier.montant_du.toLocaleString()} FCFA
                    </div>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Montant payé</div>
                    <div className="text-2xl font-bold text-green-600">
                      {dossier.montant_paye.toLocaleString()} FCFA
                    </div>
                  </div>
                  <div className="bg-red-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Reste à payer</div>
                    <div className="text-2xl font-bold text-red-600">
                      {dossier.solde_restant.toLocaleString()} FCFA
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-200 pt-4">
                  <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                    <Receipt className="w-4 h-4" />
                    Historique des paiements
                  </h4>
                  {dossier.paiements && dossier.paiements.length > 0 ? (
                    <div className="space-y-2">
                      {dossier.paiements.map((paiement: any) => (
                        <div key={paiement.id} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                          <div>
                            <div className="font-medium text-gray-900">{paiement.montant.toLocaleString()} FCFA</div>
                            <div className="text-sm text-gray-500">{paiement.mode_display}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm text-gray-600">
                              {new Date(paiement.date_paiement).toLocaleDateString('fr-FR')}
                            </div>
                            <div className="text-xs text-gray-500">{paiement.numero_recu}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">Aucun paiement enregistré</p>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
              <DollarSign className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">Aucun dossier financier disponible pour cet enfant</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
