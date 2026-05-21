/**
 * Mes ECUE - Enseignant
 * Vue des ECUE assignées avec statut des notes
 */

import { useQuery } from '@tanstack/react-query'
import { BookOpen, CheckCircle, Clock, AlertTriangle } from 'lucide-react'
import api from '@/lib/axios'
import { Badge } from '@/components/ui/Badge'
import { ErrorState, parseApiError } from '@/components/ui/ErrorState'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'
import { useNavigate } from 'react-router-dom'

interface ECUEAssignee {
  id: string
  ecue_maquette: { code_ecue: string; intitule: string; credits: number }
  ue: { code_ue: string; intitule: string; semestre: number; maquette_campus: { annee_libelle: string; campus_nom: string } }
  credits: number
}

interface NoteStats {
  ecue: string
  total: number
  brouillons: number
  soumises: number
  validees: number
}

export default function MesECUE() {
  const navigate = useNavigate()

  const { data: ecues, isLoading } = useQuery({
    queryKey: ['mes-ecues-assignees'],
    queryFn: async () => {
      const r = await api.get('/maquettes/campus/ecues_disponibles/')
      return (r.data as {
        results: {
          id: string
          code_ecue: string
          intitule: string
          credits: number
          semestre: number
          ue_code: string
          filiere_code: string
          enseignant: string | null
          enseignant_nom: string | null
          heures_cm: number
          heures_td: number
          heures_tp: number
        }[]
      }).results ?? []
    },
  })

  // Filtrer les ECUE assignées (avec enseignant)
  const mesEcues = (ecues ?? []).filter(e => e.enseignant !== null)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <BookOpen size={22} className="text-blue-600" />
          Mes ECUE
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {mesEcues.length} ECUE assignée(s) cette année
        </p>
      </div>

      {isLoading ? (
        <LoadingState rows={4} message="Chargement des ECUE..." />
      ) : mesEcues.length === 0 ? (
        <EmptyState
          variant="maquettes"
          title="Aucune ECUE assignée"
          description="Le Directeur vous assignera des ECUE depuis les maquettes campus."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {mesEcues.map(ecue => (
            <div key={ecue.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:border-blue-300 transition-colors">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-mono font-bold text-blue-700">{ecue.code_ecue}</p>
                  <p className="text-sm text-gray-700 mt-0.5">{ecue.intitule}</p>
                </div>
                <Badge variant="blue">{ecue.credits} crédits</Badge>
              </div>

              <div className="space-y-1 text-xs text-gray-500 mb-4">
                <p>UE: <span className="font-mono text-gray-700">{ecue.ue_code}</span></p>
                <p>Semestre {ecue.semestre} · {ecue.filiere_code}</p>
                <p>CM:{ecue.heures_cm}h TD:{ecue.heures_td}h TP:{ecue.heures_tp}h</p>
              </div>

              <button
                onClick={() => navigate('/notes/mes-notes')}
                className="w-full py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors">
                Saisir les notes →
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
