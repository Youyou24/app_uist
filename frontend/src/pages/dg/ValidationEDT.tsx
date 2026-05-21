/**
 * Validation EDT - DG
 * Valider et publier les emplois du temps soumis
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Calendar, CheckCircle, Globe, AlertTriangle } from 'lucide-react'
import api from '@/lib/axios'
import toast from 'react-hot-toast'

interface Stats {
  BROUILLON?: number
  SOUMIS?: number
  VALIDE_DG?: number
  PUBLIE?: number
}

export default function ValidationEDT() {
  const qc = useQueryClient()
  
  const { data: stats, refetch } = useQuery({
    queryKey: ['edt-stats-dg'],
    queryFn: async () => {
      const r = await api.get('/scheduling/edt/stats-statut/')
      return r.data as Stats
    },
  })

  const validerMutation = useMutation({
    mutationFn: () => api.post('/scheduling/edt/valider-dg/'),
    onSuccess: (r: any) => {
      toast.success(r.data.message)
      refetch()
      qc.invalidateQueries({ queryKey: ['edt-stats-dg'] })
    },
    onError: () => toast.error('Erreur lors de la validation'),
  })

  const publierMutation = useMutation({
    mutationFn: () => api.post('/scheduling/edt/publier/'),
    onSuccess: (r: any) => {
      toast.success(r.data.message)
      refetch()
      qc.invalidateQueries({ queryKey: ['edt-stats-dg'] })
    },
    onError: () => toast.error('Erreur lors de la publication'),
  })

  const enAttente = (stats?.SOUMIS ?? 0) + (stats?.VALIDE_DG ?? 0)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Calendar size={22} className="text-blue-600" />
          Validation Emplois du Temps
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Validation et publication des EDT par campus
        </p>
      </div>

      {enAttente === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <AlertTriangle size={40} className="mx-auto mb-3 text-orange-300" />
          <p className="text-gray-600 font-medium">Aucun emploi du temps en attente</p>
          <p className="text-sm text-gray-400 mt-1">
            Les directeurs de campus doivent soumettre leurs emplois du temps.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { key: 'BROUILLON', label: 'Brouillon', color: 'gray' },
            { key: 'SOUMIS', label: 'Soumis', color: 'yellow' },
            { key: 'VALIDE_DG', label: 'Validés', color: 'green' },
            { key: 'PUBLIE', label: 'Publiés', color: 'blue' },
          ].map(({ key, label, color }) => {
            const count = stats?.[key as keyof Stats] ?? 0
            return (
              <div key={key} className={`bg-${color}-50 border border-${color}-200 rounded-lg p-4`}>
                <p className={`text-3xl font-bold text-${color}-600`}>{count}</p>
                <p className={`text-sm text-${color}-700`}>{label}</p>
              </div>
            )
          })}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 flex-wrap">
        {(stats?.SOUMIS ?? 0) > 0 && (
          <button
            onClick={() => validerMutation.mutate()}
            disabled={validerMutation.isPending}
            className="flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
          >
            <CheckCircle size={18} />
            {validerMutation.isPending ? 'Validation...' : `Valider ${stats?.SOUMIS} créneau(x)`}
          </button>
        )}
        {(stats?.VALIDE_DG ?? 0) > 0 && (
          <button
            onClick={() => publierMutation.mutate()}
            disabled={publierMutation.isPending}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            <Globe size={18} />
            {publierMutation.isPending ? 'Publication...' : `Publier ${stats?.VALIDE_DG} créneau(x)`}
          </button>
        )}
      </div>

      {/* Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-700">
        <p className="font-medium mb-1">Workflow de validation :</p>
        <ol className="list-decimal list-inside space-y-1 ml-1">
          <li>Directeur/Scolarité crée l'EDT (Brouillon)</li>
          <li>Soumission au DG pour validation</li>
          <li>DG valide l'EDT</li>
          <li>DG publie l'EDT (accessible Enseignants, Étudiants, Parents)</li>
        </ol>
      </div>
    </div>
  )
}
