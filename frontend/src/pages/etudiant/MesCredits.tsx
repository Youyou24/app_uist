/**
 * MesCredits - Vue étudiant.
 * Présente la progression LMD, les crédits capitalisés et les dettes pédagogiques.
 */
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/axios'
import { CreditBar } from '@/components/ui/CreditBar'
import { formatNote } from '@/lib/utils'
import type { DossierAcademique, CreditCapitalise, DettePedagogique } from '@/types'
import { CREDITS_LICENCE } from '@/types'

export default function MesCredits() {
  const { data: dossier } = useQuery<DossierAcademique>({
    queryKey: ['mon-dossier'],
    queryFn: () => api.get('/credits/dossiers/mon-dossier/').then((r: { data: DossierAcademique }) => r.data),
  })

  const { data: capitalises } = useQuery<{ results: CreditCapitalise[] }>({
    queryKey: ['credits-capitalises'],
    queryFn: () => api.get('/credits/capitalises/').then((r: { data: { results: CreditCapitalise[] } }) => r.data),
  })

  const { data: dettes } = useQuery<{ results: DettePedagogique[] }>({
    queryKey: ['dettes'],
    queryFn: () => api.get('/credits/dettes/?statut=ACTIVE').then((r: { data: { results: DettePedagogique[] } }) => r.data),
  })

  const totalCapitalises = capitalises?.results.reduce((s, c) => s + c.credits, 0) ?? 0
  const dettesActives = dettes?.results ?? []

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Mes Crédits</h1>

      {/* Progression vers la licence */}
      <div className="bg-white rounded-xl p-5 border border-gray-200">
        <h2 className="font-semibold text-gray-700 mb-3">Progression vers la Licence</h2>
        <div className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Crédits capitalisés</span>
            <span className="font-bold text-blue-700">{totalCapitalises}/{CREDITS_LICENCE}</span>
          </div>
          <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all"
              style={{ width: `${Math.min(100, (totalCapitalises / CREDITS_LICENCE) * 100)}%` }}
            />
          </div>
          <p className="text-xs text-gray-500">
            {Math.round((totalCapitalises / CREDITS_LICENCE) * 100)}% de la Licence complétée
          </p>
        </div>
      </div>

      {/* Année en cours */}
      {dossier && (
        <div className="bg-white rounded-xl p-5 border border-gray-200">
          <h2 className="font-semibold text-gray-700 mb-4">Année en cours — {dossier.annee_libelle}</h2>
          <div className="grid grid-cols-2 gap-4">
            <CreditBar acquis={dossier.credits_acquis_s1} label="Semestre 1" />
            <CreditBar acquis={dossier.credits_acquis_s2} label="Semestre 2" />
          </div>
          {dossier.decision !== 'EN_COURS' && (
            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
              <p className="text-sm font-medium">Décision: <span className="text-blue-700">{dossier.decision_display}</span></p>
            </div>
          )}
        </div>
      )}

      {/* Crédits capitalisés */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Crédits Capitalisés (acquis à vie)</h2>
          <span className="text-sm bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
            {capitalises?.results.length ?? 0} ECUE
          </span>
        </div>
        <div className="divide-y divide-gray-100">
          {(capitalises?.results ?? []).length === 0 ? (
            <p className="px-5 py-6 text-center text-gray-400 text-sm">Aucun crédit capitalisé</p>
          ) : (
            capitalises?.results.map((c) => (
              <div key={c.id} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-800">{c.ecue_code} — {c.ecue_intitule}</p>
                  <p className="text-xs text-gray-500">{c.intitule_ue} · {c.annee_libelle}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-green-600">{c.credits} crédits</p>
                  <p className="text-xs text-gray-500">Note: {formatNote(c.note_acquisition)}/20</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Dettes pédagogiques */}
      {dettesActives.length > 0 && (
        <div className="bg-white rounded-xl border border-orange-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-orange-100 bg-orange-50">
            <h2 className="font-semibold text-orange-800">
              ⚠️ Dettes Pédagogiques ({dettesActives.length} ECUE à reprendre)
            </h2>
          </div>
          <div className="divide-y divide-gray-100">
            {dettesActives.map((d) => (
              <div key={d.id} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-800">{d.ecue_code} — {d.ecue_intitule}</p>
                  <p className="text-xs text-gray-500">Échec en {d.annee_echec_libelle}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-red-600">Note: {formatNote(d.note_echec)}/20</p>
                  <p className="text-xs text-orange-600">{d.statut_display}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
