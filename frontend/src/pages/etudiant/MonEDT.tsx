/**
 * Mon EDT - Étudiant
 * E05: Voir son emploi du temps (accessible uniquement par lui si PUBLIE)
 */

import { useQuery } from '@tanstack/react-query'
import { Calendar, Clock, BookOpen, MapPin, User, Info } from 'lucide-react'
import api from '@/lib/axios'
import { useAuthStore } from '@/stores/authStore'

interface EDTItem {
  id: string
  ecue_code: string
  ecue_intitule: string
  jour: string
  jour_display: string
  heure_debut: string
  heure_fin: string
  type_cours: string
  type_cours_display: string
  salle_code: string | null
  enseignant_nom: string | null
  est_recurrent: boolean
}

interface Indisponibilite {
  jour: string
  heure_debut: string
  heure_fin: string
}

const JOURS = ['LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI']
const JOURS_LABELS: Record<string, string> = {
  LUNDI: 'Lundi', MARDI: 'Mardi', MERCREDI: 'Mercredi',
  JEUDI: 'Jeudi', VENDREDI: 'Vendredi', SAMEDI: 'Samedi',
}

const TYPE_COLORS: Record<string, string> = {
  CM: 'bg-blue-100 text-blue-700 border-blue-200',
  TD: 'bg-green-100 text-green-700 border-green-200',
  TP: 'bg-purple-100 text-purple-700 border-purple-200',
  EXAMEN: 'bg-red-100 text-red-700 border-red-200',
  RATTRAPAGE: 'bg-orange-100 text-orange-700 border-orange-200',
}

export default function MonEDTEtudiant() {
  const { user } = useAuthStore()

  const { data, isLoading } = useQuery({
    queryKey: ['mon-edt-etudiant'],
    queryFn: async () => {
      const [edtRes, indispoRes] = await Promise.all([
        api.get('/scheduling/edt/'),
        api.get('/scheduling/edt/avec-indisponibilites/').catch(() => ({ data: { indisponibilites: [] } })),
      ])
      return {
        edt: (edtRes.data as { results: EDTItem[] }).results ?? [],
        indisponibilites: (indispoRes.data as { indisponibilites: Indisponibilite[] }).indisponibilites ?? [],
      }
    },
  })

  const edt = data?.edt ?? []
  const indisponibilites = data?.indisponibilites ?? []

  const estIndisponible = (item: EDTItem) =>
    indisponibilites.some(
      (i) =>
        i.jour === item.jour &&
        i.heure_debut <= item.heure_debut &&
        i.heure_fin >= item.heure_fin
    )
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

  if (isLoading) {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Calendar size={22} className="text-blue-600" />
          Mon Emploi du Temps
        </h1>
        <div className="text-center py-12 text-gray-400">Chargement...</div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Calendar size={22} className="text-blue-600" />
          Mon Emploi du Temps
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {user?.matricule}
        </p>
      </div>

      {edt.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <Info size={40} className="mx-auto mb-3 text-gray-300" />
          <p className="text-gray-600 font-medium">Emploi du temps non disponible</p>
          <p className="text-sm text-gray-400 mt-1">
            Votre emploi du temps n'a pas encore été publié par l'administration.
          </p>
          <p className="text-xs text-gray-400 mt-2">
            Il sera accessible une fois validé par le Directeur Général.
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-4 text-sm">
            <div className="bg-blue-50 rounded-lg px-3 py-2">
              <span className="text-gray-600">Total: </span>
              <span className="font-semibold text-blue-700">{edt.length} cours</span>
            </div>
            <div className="bg-green-50 rounded-lg px-3 py-2">
              <span className="text-gray-600">Heures: </span>
              <span className="font-semibold text-green-700">{totalHeures.toFixed(1)}h/semaine</span>
            </div>
          </div>

          <div className="space-y-4">
            {joursActifs.map(jour => (
              <div key={jour} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="px-5 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                  <h3 className="font-semibold text-gray-800">{JOURS_LABELS[jour]}</h3>
                  <span className="text-xs text-gray-500">{parJour[jour].length} cours</span>
                </div>
                <div className="divide-y divide-gray-100">
                  {parJour[jour].map(item => (
                    <div key={item.id} className={`flex items-start gap-4 px-5 py-4 hover:bg-gray-50 ${estIndisponible(item) ? 'bg-red-50 border-l-4 border-red-400' : ''}`}>
                      <div className="flex items-center gap-1.5 text-sm text-gray-500 w-24 shrink-0">
                        <Clock size={14} />
                        <span>{item.heure_debut.slice(0, 5)}</span>
                        <span className="text-gray-300">–</span>
                        <span>{item.heure_fin.slice(0, 5)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <BookOpen size={16} className="text-blue-500 shrink-0" />
                          <span className="font-mono text-sm font-bold text-blue-700">{item.ecue_code}</span>
                          <span className={`text-xs px-2 py-0.5 rounded font-medium border ${TYPE_COLORS[item.type_cours] ?? 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                            {item.type_cours}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700 truncate">{item.ecue_intitule}</p>
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500">
                          {item.enseignant_nom && (
                            <span className="flex items-center gap-1">
                              <User size={12} />
                              {item.enseignant_nom}
                            </span>
                          )}
                          {item.salle_code && (
                            <span className="flex items-center gap-1">
                              <MapPin size={12} />
                              Salle {item.salle_code}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Légende */}
          <div className="flex gap-3 flex-wrap text-xs">
            {[
              { key: 'CM', label: 'Cours Magistral' },
              { key: 'TD', label: 'Travaux Dirigés' },
              { key: 'TP', label: 'Travaux Pratiques' },
            ].map(({ key, label }) => (
              <div key={key} className="flex items-center gap-1.5">
                <span className={`w-3 h-3 rounded border ${TYPE_COLORS[key].split(' ')[0]}`} />
                <span className="text-gray-600">{label}</span>
              </div>
            ))}
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded border bg-red-100 border-red-400" />
              <span className="text-gray-600">Indisponibilité enseignant</span>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
