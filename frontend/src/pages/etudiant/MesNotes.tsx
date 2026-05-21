/**
 * MesNotes - Vue étudiant.
 * Affiche uniquement les notes validées/publiées et le bilan crédits CAMES.
 */
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/axios'
import { CreditBar } from '@/components/ui/CreditBar'
import { formatNote, getMention, getMentionColor } from '@/lib/utils'
import type { DossierAcademique, Note } from '@/types'
import { CREDITS_MIN_SEMESTRE } from '@/types'

export default function MesNotes() {
  const { data: dossier } = useQuery<DossierAcademique>({
    queryKey: ['mon-dossier'],
    queryFn: () => api.get('/credits/dossiers/mon-dossier/').then((r: { data: DossierAcademique }) => r.data),
  })

  const { data: notesData } = useQuery<{ results: Note[] }>({
    queryKey: ['mes-notes'],
    queryFn: () => api.get('/notes/?statut=VALIDEE').then((r: { data: { results: Note[] } }) => r.data),
  })

  const notes = notesData?.results ?? []

  if (!dossier) return <div className="text-gray-500">Chargement...</div>

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Mes Notes</h1>

      {/* Bilan crédits */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl p-5 border border-gray-200">
          <h3 className="font-semibold text-gray-700 mb-3">Semestre 1</h3>
          <CreditBar
            acquis={dossier.credits_acquis_s1}
            total={dossier.credits_total_s1 || CREDITS_MIN_SEMESTRE}
            label={`Crédits S1`}
          />
          {dossier.moyenne_s1 && (
            <p className={`mt-2 text-sm font-medium ${getMentionColor(dossier.moyenne_s1)}`}>
              Moyenne: {formatNote(dossier.moyenne_s1)}/20 — {getMention(dossier.moyenne_s1)}
            </p>
          )}
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-200">
          <h3 className="font-semibold text-gray-700 mb-3">Semestre 2</h3>
          <CreditBar
            acquis={dossier.credits_acquis_s2}
            total={dossier.credits_total_s2 || CREDITS_MIN_SEMESTRE}
            label={`Crédits S2`}
          />
          {dossier.moyenne_s2 && (
            <p className={`mt-2 text-sm font-medium ${getMentionColor(dossier.moyenne_s2)}`}>
              Moyenne: {formatNote(dossier.moyenne_s2)}/20 — {getMention(dossier.moyenne_s2)}
            </p>
          )}
        </div>
      </div>

      {/* Décision */}
      {dossier.decision !== 'EN_COURS' && (
        <div className={`rounded-xl p-4 border ${
          dossier.decision === 'PASSAGE_DEFINITIF' ? 'bg-green-50 border-green-200' :
          dossier.decision === 'PASSAGE_AVEC_DETTES' ? 'bg-orange-50 border-orange-200' :
          'bg-red-50 border-red-200'
        }`}>
          <p className="font-semibold">Décision: {dossier.decision_display}</p>
          <p className="text-sm text-gray-600">
            Taux de réussite: {dossier.taux_reussite}% — {dossier.total_credits_valides}/{dossier.total_credits_requis} crédits
          </p>
        </div>
      )}

      {/* Liste notes */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Détail des notes validées</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-gray-600">ECUE</th>
                <th className="px-4 py-3 text-left text-gray-600">Évaluation</th>
                <th className="px-4 py-3 text-center text-gray-600">Note</th>
                <th className="px-4 py-3 text-center text-gray-600">Crédits</th>
                <th className="px-4 py-3 text-center text-gray-600">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {notes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                    Aucune note validée pour le moment
                  </td>
                </tr>
              ) : (
                notes.map((note) => (
                  <tr key={note.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-800">{note.ecue_code}</p>
                      <p className="text-xs text-gray-500">{note.ecue_intitule}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{note.type_evaluation}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`font-bold ${note.valeur >= 10 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatNote(note.valeur)}/20
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600">{note.ecue_credits}</td>
                    <td className="px-4 py-3 text-center">
                      {note.valeur >= 10 ? (
                        <span className="text-green-600 text-xs font-medium">✅ Validée</span>
                      ) : (
                        <span className="text-red-600 text-xs font-medium">❌ Non validée</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
