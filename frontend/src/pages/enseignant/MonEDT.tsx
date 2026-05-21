/**
 * Mon EDT - Enseignant
 * E06: Voir son emploi du temps personnel
 */

import { useQuery } from '@tanstack/react-query'
import { Calendar, Clock, BookOpen } from 'lucide-react'
import api from '@/lib/axios'

interface EDTItem {
  id: string
  ecue_code: string
  jour: string
  heure_debut: string
  heure_fin: string
  type_cours: string
  salle_code: string
  enseignant_nom: string
  est_recurrent: boolean
}

const JOURS = ['LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI']
const JOURS_LABELS: Record<string, string> = {
  LUNDI: 'Lundi', MARDI: 'Mardi', MERCREDI: 'Mercredi',
  JEUDI: 'Jeudi', VENDREDI: 'Vendredi', SAMEDI: 'Samedi',
}
const TYPE_COLORS: Record<string, string> = {
  CM: 'bg-blue-100 text-blue-700',
  TD: 'bg-green-100 text-green-700',
  TP: 'bg-purple-100 text-purple-700',
}

export default function MonEDT() {
  const { data, isLoading } = useQuery({
    queryKey: ['mon-edt'],
    queryFn: async () => {
      const r = await api.get('/scheduling/edt/')
      return (r.data as { results: EDTItem[] }).results ?? []
    },
  })

  const edt = data ?? []
  const parJour = JOURS.reduce((acc, j) => {
    acc[j] = edt.filter(e => e.jour === j).sort((a, b) => a.heure_debut.localeCompare(b.heure_debut))
    return acc
  }, {} as Record<string, EDTItem[]>)

  const joursActifs = JOURS.filter(j => parJour[j].length > 0)
  const totalHeures = edt.reduce((s, e) => {
    const [hd, md] = e.heure_debut.split(':').map(Number)
    const [hf, mf] = e.heure_fin.split(':').map(Number)
    return s + (hf * 60 + mf - hd * 60 - md) / 60
  }, 0)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Calendar size={22} className="text-blue-600" />
          Mon Emploi du Temps
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {edt.length} cours — {totalHeures.toFixed(1)}h/semaine
        </p>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-400">Chargement...</div>
      ) : edt.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-400">
          <Calendar size={40} className="mx-auto mb-3 opacity-30" />
          <p>Aucun cours planifié pour le moment</p>
        </div>
      ) : (
        <div className="space-y-4">
          {joursActifs.map(jour => (
            <div key={jour} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-5 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                <h3 className="font-semibold text-gray-800">{JOURS_LABELS[jour]}</h3>
                <span className="text-xs text-gray-500">{parJour[jour].length} cours</span>
              </div>
              <div className="divide-y divide-gray-100">
                {parJour[jour].map(item => (
                  <div key={item.id} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50">
                    <div className="flex items-center gap-1.5 text-sm text-gray-500 w-32 shrink-0">
                      <Clock size={14} />
                      <span>{item.heure_debut.slice(0, 5)}</span>
                      <span className="text-gray-300">–</span>
                      <span>{item.heure_fin.slice(0, 5)}</span>
                    </div>
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <BookOpen size={16} className="text-blue-500 shrink-0" />
                      <span className="font-mono text-sm font-bold text-blue-700">{item.ecue_code}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.salle_code && (
                        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                          Salle {item.salle_code}
                        </span>
                      )}
                      <span className={`text-xs px-2 py-0.5 rounded font-medium ${TYPE_COLORS[item.type_cours] ?? 'bg-gray-100 text-gray-600'}`}>
                        {item.type_cours}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
