/**
 * Rapports - Directeur
 * E10-S04: Vue consolidée campus — taux réussite, crédits, étudiants en difficulté
 */

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BarChart3, Users, TrendingUp, AlertTriangle, Download, Building2, BookOpen, GraduationCap, UserCheck } from 'lucide-react'
import api from '@/lib/axios'
import { useAuthStore } from '@/stores/authStore'
import { ProgressBar } from '@/components/ui/ProgressBar'

interface CampusActivite {
  campus_id: string
  code: string
  nom: string
  ville: string
  nb_etudiants: number
  nb_enseignants: number
  nb_directeurs: number
  nb_personnel: number
  nouveaux_30j: number
  nb_filieres: number
  nb_documents: number
}

export default function RapportsDirecteur() {
  const { user } = useAuthStore()

  const { data: dossiers } = useQuery({
    queryKey: ['rapports-directeur-dossiers'],
    queryFn: async () => {
      const r = await api.get('/credits/dossiers/?statut=ACTIF')
      return r.data as { results: { decision: string; taux_reussite: number; moyenne_annuelle: number | null }[]; count: number }
    },
  })

  const { data: notesSoumises } = useQuery({
    queryKey: ['notes-soumises-count'],
    queryFn: async () => {
      const r = await api.get('/notes/?statut=SOUMISE')
      return (r.data as { count: number }).count ?? 0
    },
  })

  const { data: vueCampus } = useQuery({
    queryKey: ['directeur-vue-campus'],
    queryFn: async () => {
      const r = await api.get('/core/campus/vue-globale/')
      return r.data as { campus: CampusActivite[]; fenetre_jours: number }
    },
  })
  const monCampus = vueCampus?.campus?.[0]

  const dossiersData = dossiers?.results ?? []
  const total = dossiers?.count ?? 0

  const nbPassageDefinitif = dossiersData.filter(d => d.decision === 'PASSAGE_DEFINITIF').length
  const nbPassageDettes = dossiersData.filter(d => d.decision === 'PASSAGE_AVEC_DETTES').length
  const nbRedoublement = dossiersData.filter(d => d.decision === 'REDOUBLEMENT').length
  const nbEnCours = dossiersData.filter(d => d.decision === 'EN_COURS').length
  const enDifficulte = dossiersData.filter(d => d.taux_reussite < 80 && d.decision !== 'EN_COURS').length
  const tauxReussite = total > 0 ? Math.round(((nbPassageDefinitif + nbPassageDettes) / total) * 100) : 0

  const moyennes = dossiersData.filter(d => d.moyenne_annuelle !== null).map(d => d.moyenne_annuelle as number)
  const moyenneGenerale = moyennes.length ? (moyennes.reduce((a, b) => a + b, 0) / moyennes.length).toFixed(2) : null

  const [isExporting, setIsExporting] = useState(false)

  const handleExport = async (format: 'csv' | 'pdf') => {
    setIsExporting(true)
    try {
      if (format === 'pdf') {
        const { exportElementToPDF } = await import('@/lib/exportUtils')
        await exportElementToPDF('rapport-directeur-content', 'Rapport_Campus')
      } else {
        // CSV des décisions
        const dataToExport = [
          { décision: 'Passage définitif', count: String(nbPassageDefinitif) },
          { décision: 'Passage avec dettes', count: String(nbPassageDettes) },
          { décision: 'Redoublement', count: String(nbRedoublement) },
          { décision: 'En cours', count: String(nbEnCours) },
        ]
        const columns = [
          { header: 'Décision', key: 'décision' },
          { header: 'Nombre', key: 'count' },
        ]
        const { exportToCSV } = await import('@/lib/exportUtils')
        exportToCSV(dataToExport, columns, 'Rapport_Campus_Decisions')
      }
    } catch {
      console.error('Export error')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Rapports Campus</h1>
          <p className="text-sm text-gray-500 mt-0.5">{user?.campus?.nom} — Tableau de bord</p>
        </div>
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => handleExport('csv')}
            disabled={isExporting}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-white hover:shadow-sm rounded-md transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download size={13} /> CSV
          </button>
          <button
            onClick={() => handleExport('pdf')}
            disabled={isExporting}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-white hover:shadow-sm rounded-md transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download size={13} /> {isExporting ? 'Export...' : 'PDF Rapport'}
          </button>
        </div>
      </div>

      <div id="rapport-directeur-content" className="space-y-6">

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Étudiants actifs', value: total, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Taux de réussite', value: `${tauxReussite}%`, icon: TrendingUp,
            color: tauxReussite >= 70 ? 'text-green-600' : 'text-orange-600',
            bg: tauxReussite >= 70 ? 'bg-green-50' : 'bg-orange-50' },
          { label: 'En difficulté', value: enDifficulte, icon: AlertTriangle,
            color: enDifficulte > 0 ? 'text-red-600' : 'text-gray-400',
            bg: enDifficulte > 0 ? 'bg-red-50' : 'bg-gray-50' },
          { label: 'Notes à valider', value: notesSoumises ?? 0, icon: BarChart3,
            color: (notesSoumises ?? 0) > 0 ? 'text-orange-600' : 'text-gray-400',
            bg: (notesSoumises ?? 0) > 0 ? 'bg-orange-50' : 'bg-gray-50' },
        ].map(kpi => (
          <div key={kpi.label} className={`${kpi.bg} rounded-xl p-5 border border-gray-100`}>
            <div className="flex items-center gap-3 mb-2">
              <kpi.icon size={20} className={kpi.color} />
              <span className="text-sm text-gray-600">{kpi.label}</span>
            </div>
            <p className={`text-3xl font-bold ${kpi.color}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Décisions */}
      {total > 0 && nbEnCours < total && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <BarChart3 size={18} className="text-blue-600" />
            Décisions annuelles
            {moyenneGenerale && <span className="text-sm font-normal text-gray-500 ml-auto">Moy. générale: {moyenneGenerale}/20</span>}
          </h2>
          <div className="space-y-3">
            {[
              { label: 'Passage définitif (S1≥30 ET S2≥30)', count: nbPassageDefinitif, color: 'bg-green-500', text: 'text-green-700' },
              { label: 'Passage avec dettes (≥80% crédits)', count: nbPassageDettes, color: 'bg-orange-400', text: 'text-orange-700' },
              { label: 'Redoublement (<80% crédits)', count: nbRedoublement, color: 'bg-red-500', text: 'text-red-700' },
            ].map(item => {
              const deliberes = nbPassageDefinitif + nbPassageDettes + nbRedoublement
              const pct = deliberes > 0 ? Math.round((item.count / deliberes) * 100) : 0
              return (
                <div key={item.label}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{item.label}</span>
                    <span className={`font-semibold ${item.text}`}>{item.count} ({pct}%)</span>
                  </div>
                  <ProgressBar value={pct} color={item.color} />
                </div>
              )
            })}
          </div>
          {nbEnCours > 0 && (
            <p className="text-xs text-gray-400 mt-3">{nbEnCours} dossier(s) en cours d'année</p>
          )}
        </div>
      )}

      {/* Alerte notes à valider */}
      {(notesSoumises ?? 0) > 0 && (
        <div className="flex items-center gap-3 p-4 bg-orange-50 border border-orange-200 rounded-xl text-orange-700">
          <AlertTriangle size={20} />
          <div>
            <p className="font-medium">{notesSoumises} note(s) en attente de validation</p>
            <p className="text-sm">Allez dans "Validation Notes" pour les traiter.</p>
          </div>
        </div>
      )}

      {/* Vue globale du campus */}
      {monCampus && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-800 flex items-center gap-2">
              <Building2 size={18} className="text-blue-600" />
              Vue globale de mon campus
            </h2>
            <span className="text-xs text-gray-400">
              Activité sur {vueCampus?.fenetre_jours ?? 30} jours
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Étudiants', value: monCampus.nb_etudiants, icon: GraduationCap, color: 'text-blue-600', bg: 'bg-blue-50' },
              { label: 'Enseignants', value: monCampus.nb_enseignants, icon: UserCheck, color: 'text-green-600', bg: 'bg-green-50' },
              { label: 'Directeurs', value: monCampus.nb_directeurs, icon: Users, color: 'text-purple-600', bg: 'bg-purple-50' },
              { label: 'Personnel', value: monCampus.nb_personnel, icon: Users, color: 'text-orange-600', bg: 'bg-orange-50' },
              { label: 'Filières', value: monCampus.nb_filieres, icon: BookOpen, color: 'text-cyan-600', bg: 'bg-cyan-50' },
              { label: 'Documents', value: monCampus.nb_documents, icon: BookOpen, color: 'text-gray-600', bg: 'bg-gray-50' },
            ].map(k => (
              <div key={k.label} className={`${k.bg} rounded-lg p-3 border border-gray-100`}>
                <div className="flex items-center gap-2 mb-1">
                  <k.icon size={14} className={k.color} />
                  <span className="text-xs text-gray-600">{k.label}</span>
                </div>
                <p className={`text-2xl font-bold ${k.color}`}>{k.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="text-gray-500">
              {monCampus.code} · {monCampus.nom}{monCampus.ville ? ` · ${monCampus.ville}` : ''}
            </span>
            <span className={`px-2 py-0.5 rounded-full font-medium ${
              monCampus.nouveaux_30j > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
            }`}>
              +{monCampus.nouveaux_30j} nouveau(x) compte(s) sur 30j
            </span>
          </div>
        </div>
      )}
      </div>
    </div>
  )
}
