/**
 * Rapports DG - Vue consolidée multi-campus
 * E10-S04: Rapport réussite, taux capitalisation, étudiants en difficulté
 * Basé sur epics-v2.md E10-S04 et stories-completes.md
 */

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/axios'
import { BarChart3, Users, TrendingUp, AlertTriangle, Building2, Download } from 'lucide-react'
import { ProgressBar } from '@/components/ui/ProgressBar'
import toast from 'react-hot-toast'

interface StatsCampus {
  campus_id: string
  campus_nom: string
  campus_code: string
  nb_etudiants: number
  nb_passage_definitif: number
  nb_passage_dettes: number
  nb_redoublement: number
  taux_reussite: number
  moyenne_generale: number | null
}

interface StatGlobale {
  total_etudiants: number
  total_campus: number
  taux_reussite_global: number
  nb_passage_definitif: number
  nb_passage_dettes: number
  nb_redoublement: number
}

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

export default function RapportsDG() {
  const [isExporting, setIsExporting] = useState(false)
  // Stats globales depuis les dossiers académiques.
  // On désactive les retries pour éviter qu'une page critique passe en spinner long
  // si un endpoint backend est manquant (ex: migration non déployée).
  const dossiersQ = useQuery({
    queryKey: ['rapports-dg-dossiers'],
    queryFn: () => api.get('/credits/dossiers/?statut=ACTIF')
      .then((r: { data: { results: { decision: string; taux_reussite: number; moyenne_annuelle: number | null }[]; count: number } }) => r.data),
    retry: false,
  })
  const dossiers = dossiersQ.data

  const campusQ = useQuery({
    queryKey: ['campus-stats'],
    queryFn: () => api.get('/core/campus/?est_actif=true')
      .then((r: { data: { results: { id: string; code: string; nom: string }[] } }) => r.data.results),
    retry: false,
  })
  const campus = campusQ.data

  const vueGlobaleQ = useQuery({
    queryKey: ['campus-vue-globale'],
    queryFn: () => api.get('/core/campus/vue-globale/')
      .then((r: { data: { campus: CampusActivite[]; fenetre_jours: number } }) => r.data),
    retry: false,
  })
  const vueGlobale = vueGlobaleQ.data

  const filieresQ = useQuery({
    queryKey: ['filieres-stats'],
    queryFn: () => api.get('/academic/filieres/?est_active=true')
      .then((r: { data: { results: { id: string; code: string; nom: string; grade: string; nb_etudiants: number }[] } }) => r.data.results),
    retry: false,
  })
  const filieres = filieresQ.data

  const maquettesQ = useQuery({
    queryKey: ['maquettes-stats'],
    queryFn: () => api.get('/maquettes/institutionnelles/')
      .then((r: { data: { results: { id: string; statut: string; filiere_code: string; niveau: string; total_credits_s1: number; total_credits_s2: number }[] } }) => r.data.results),
    retry: false,
  })
  const maquettes = maquettesQ.data

  const errorsQueries = [dossiersQ, campusQ, vueGlobaleQ, filieresQ, maquettesQ].filter(q => q.isError)

  const dossiersData = dossiers?.results ?? []
  const totalEtudiants = dossiers?.count ?? 0

  // Calculs stats
  const nbPassageDefinitif = dossiersData.filter((d: { decision: string }) => d.decision === 'PASSAGE_DEFINITIF').length
  const nbPassageDettes = dossiersData.filter((d: { decision: string }) => d.decision === 'PASSAGE_AVEC_DETTES').length
  const nbRedoublement = dossiersData.filter((d: { decision: string }) => d.decision === 'REDOUBLEMENT').length
  const nbEnCours = dossiersData.filter((d: { decision: string }) => d.decision === 'EN_COURS').length

  const tauxReussite = totalEtudiants > 0
    ? Math.round(((nbPassageDefinitif + nbPassageDettes) / totalEtudiants) * 100)
    : 0

  // Étudiants en difficulté (<80% crédits)
  const enDifficulte = dossiersData.filter((d: { taux_reussite: number; decision: string }) =>
    d.taux_reussite < 80 && d.decision !== 'EN_COURS'
  ).length

  const maquettesData = maquettes ?? []
  const maquettesPubliees = maquettesData.filter((m: { statut: string }) => m.statut === 'PUBLIEE').length
  const maquettesBrouillon = maquettesData.filter((m: { statut: string }) => m.statut === 'BROUILLON').length

  const handleExport = async (format: 'csv' | 'pdf') => {
    setIsExporting(true)
    try {
      if (format === 'pdf') {
        const { exportRapportPDF } = await import('@/lib/exportUtils')
        const sections: import('@/lib/exportUtils').ReportSection[] = [
          {
            type: 'kpis',
            items: [
              { label: 'Étudiants actifs', value: totalEtudiants },
              { label: 'Campus actifs', value: (campus ?? []).length },
              { label: 'Taux de réussite', value: `${tauxReussite}%` },
              { label: 'En difficulté', value: enDifficulte },
            ],
          },
          {
            type: 'table',
            title: 'Décisions annuelles',
            columns: ['Décision', 'Effectif'],
            rows: [
              ['Passage définitif (S1≥30 ET S2≥30)', nbPassageDefinitif],
              ['Passage avec dettes (≥80% crédits)', nbPassageDettes],
              ['Redoublement (<80% crédits)', nbRedoublement],
              ['En cours (non délibérés)', nbEnCours],
            ],
          },
          {
            type: 'table',
            title: 'Filières actives',
            columns: ['Code', 'Filière', 'Grade', 'Étudiants'],
            rows: (filieres ?? []).map(f => [f.code, f.nom, f.grade, f.nb_etudiants ?? 0]),
          },
          {
            type: 'table',
            title: 'Maquettes institutionnelles',
            columns: ['Statut', 'Effectif'],
            rows: [
              ['Brouillons', maquettesBrouillon],
              ['Publiées', maquettesPubliees],
              ['Total', maquettesData.length],
            ],
          },
        ]
        if ((vueGlobale?.campus?.length ?? 0) > 0) {
          sections.push({
            type: 'table',
            title: `Vue globale par campus (activité ${vueGlobale?.fenetre_jours ?? 30} j)`,
            columns: ['Campus', 'Étudiants', 'Enseignants', 'Directeurs', 'Personnel', 'Filières', 'Documents', 'Nouveaux 30j'],
            rows: (vueGlobale?.campus ?? []).map(c => [
              `${c.code} — ${c.nom}`,
              c.nb_etudiants,
              c.nb_enseignants,
              c.nb_directeurs,
              c.nb_personnel,
              c.nb_filieres,
              c.nb_documents,
              c.nouveaux_30j,
            ]),
          })
        }
        exportRapportPDF(sections, 'Rapport DG — Vue consolidée', 'Rapport_DG')
        toast.success('PDF généré')
      } else {
        // Export CSV des filières
        const dataToExport = (filieres ?? []) as any[]
        const columns = [
          { header: 'Code', key: 'code' },
          { header: 'Filière', key: 'nom' },
          { header: 'Grade', key: 'grade' },
          { header: 'Étudiants', key: (r: any) => String(r.nb_etudiants ?? 0) },
        ]
        const { exportToCSV } = await import('@/lib/exportUtils')
        exportToCSV(dataToExport, columns, 'Rapport_DG_Filieres')
        toast.success('CSV généré')
      }
    } catch (err) {
      console.error('Export error', err)
      toast.error(`Export échoué : ${err instanceof Error ? err.message : 'erreur inconnue'}`)
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Rapports DG</h1>
          <p className="text-sm text-gray-500 mt-0.5">Vue consolidée multi-campus — Tableau de bord exécutif</p>
        </div>
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => handleExport('csv')}
            disabled={isExporting}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-white hover:shadow-sm rounded-md transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download size={13} /> CSV Filières
          </button>
          <button
            type="button"
            onClick={() => handleExport('pdf')}
            disabled={isExporting}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-white hover:shadow-sm rounded-md transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download size={13} /> {isExporting ? 'Export...' : 'PDF Rapport'}
          </button>
        </div>
      </div>

      <div id="rapport-dg-content" className="space-y-6">

      {errorsQueries.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
          <p className="font-medium mb-1">
            Certaines sources de données ne sont pas accessibles pour le moment.
          </p>
          <p className="text-amber-700">
            {errorsQueries.length} module(s) en erreur. Les KPI ci-dessous sont calculés sur les
            données disponibles. Si le problème persiste, vérifiez que le backend est à jour
            (notamment l'endpoint <code>/core/campus/vue-globale/</code>).
          </p>
        </div>
      )}

      {/* KPIs principaux */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Étudiants actifs',
            value: totalEtudiants,
            icon: Users,
            color: 'text-blue-600',
            bg: 'bg-blue-50',
          },
          {
            label: 'Campus actifs',
            value: (campus ?? []).length,
            icon: Building2,
            color: 'text-green-600',
            bg: 'bg-green-50',
          },
          {
            label: 'Taux de réussite',
            value: `${tauxReussite}%`,
            icon: TrendingUp,
            color: tauxReussite >= 70 ? 'text-green-600' : tauxReussite >= 50 ? 'text-orange-600' : 'text-red-600',
            bg: tauxReussite >= 70 ? 'bg-green-50' : tauxReussite >= 50 ? 'bg-orange-50' : 'bg-red-50',
          },
          {
            label: 'En difficulté',
            value: enDifficulte,
            icon: AlertTriangle,
            color: enDifficulte > 0 ? 'text-red-600' : 'text-gray-400',
            bg: enDifficulte > 0 ? 'bg-red-50' : 'bg-gray-50',
          },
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

      {/* Décisions annuelles */}
      {nbEnCours < totalEtudiants && totalEtudiants > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <BarChart3 size={18} className="text-blue-600" />
            Décisions annuelles (étudiants délibérés)
          </h2>
          <div className="space-y-3">
            {[
              { label: 'Passage définitif (S1≥30 ET S2≥30)', count: nbPassageDefinitif, color: 'bg-green-500', textColor: 'text-green-700' },
              { label: 'Passage avec dettes (≥80% crédits)', count: nbPassageDettes, color: 'bg-orange-400', textColor: 'text-orange-700' },
              { label: 'Redoublement (<80% crédits)', count: nbRedoublement, color: 'bg-red-500', textColor: 'text-red-700' },
            ].map(item => {
              const deliberes = nbPassageDefinitif + nbPassageDettes + nbRedoublement
              const pct = deliberes > 0 ? Math.round((item.count / deliberes) * 100) : 0
              return (
                <div key={item.label}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{item.label}</span>
                    <span className={`font-semibold ${item.textColor}`}>{item.count} ({pct}%)</span>
                  </div>
                  <ProgressBar value={pct} color={item.color} />
                </div>
              )
            })}
          </div>
          {nbEnCours > 0 && (
            <p className="text-xs text-gray-400 mt-3">{nbEnCours} dossier(s) en cours d'année non délibérés</p>
          )}
        </div>
      )}

      {/* Filières */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-800 mb-4">Filières actives</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-gray-600">Code</th>
                <th className="px-4 py-2 text-left text-gray-600">Filière</th>
                <th className="px-4 py-2 text-left text-gray-600">Grade</th>
                <th className="px-4 py-2 text-center text-gray-600">Étudiants</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(filieres ?? []).map((f: { id: string; code: string; nom: string; grade: string; nb_etudiants: number }) => (
                <tr key={f.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 font-mono text-blue-600 font-bold">{f.code}</td>
                  <td className="px-4 py-2 text-gray-800">{f.nom}</td>
                  <td className="px-4 py-2 text-gray-500">{f.grade}</td>
                  <td className="px-4 py-2 text-center font-medium">{f.nb_etudiants}</td>
                </tr>
              ))}
              {(filieres ?? []).length === 0 && (
                <tr><td colSpan={4} className="px-4 py-6 text-center text-gray-400">Aucune filière</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Maquettes */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-800 mb-4">État des maquettes institutionnelles</h2>
        <div className="grid grid-cols-3 gap-4 mb-4">
          {[
            { label: 'Brouillons', count: maquettesBrouillon, color: 'text-gray-600' },
            { label: 'Publiées', count: maquettesPubliees, color: 'text-green-600' },
            { label: 'Total', count: maquettesData.length, color: 'text-blue-600' },
          ].map(s => (
            <div key={s.label} className="text-center p-3 bg-gray-50 rounded-lg">
              <p className={`text-2xl font-bold ${s.color}`}>{s.count}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>
        {/* Maquettes avec crédits incorrects */}
        {maquettesData.filter((m: { total_credits_s1: number; total_credits_s2: number }) =>
          m.total_credits_s1 !== 30 || m.total_credits_s2 !== 30
        ).length > 0 && (
          <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-700">
            <AlertTriangle size={16} />
            <span>
              {maquettesData.filter((m: { total_credits_s1: number; total_credits_s2: number }) =>
                m.total_credits_s1 !== 30 || m.total_credits_s2 !== 30
              ).length} maquette(s) avec crédits non conformes (≠ 30 par semestre)
            </span>
          </div>
        )}
      </div>

      {/* Vue globale par campus (DG) */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800 flex items-center gap-2">
            <Building2 size={18} className="text-blue-600" />
            Vue globale par campus
          </h2>
          <span className="text-xs text-gray-400">
            Activité sur {vueGlobale?.fenetre_jours ?? 30} jours
          </span>
        </div>

        {(vueGlobale?.campus?.length ?? 0) === 0 ? (
          <p className="text-sm text-gray-400">Aucune donnée disponible.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left text-gray-600">Campus</th>
                  <th className="px-3 py-2 text-center text-gray-600">Étudiants</th>
                  <th className="px-3 py-2 text-center text-gray-600">Enseignants</th>
                  <th className="px-3 py-2 text-center text-gray-600">Directeurs</th>
                  <th className="px-3 py-2 text-center text-gray-600">Personnel</th>
                  <th className="px-3 py-2 text-center text-gray-600">Filières</th>
                  <th className="px-3 py-2 text-center text-gray-600">Documents</th>
                  <th className="px-3 py-2 text-center text-gray-600" title="Nouveaux comptes 30 derniers jours">
                    Activité 30j
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(vueGlobale?.campus ?? []).map(c => (
                  <tr key={c.campus_id} className="hover:bg-gray-50">
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center">
                          <Building2 size={13} className="text-blue-600" />
                        </div>
                        <div>
                          <p className="font-mono text-xs font-bold text-blue-700">{c.code}</p>
                          <p className="text-[11px] text-gray-500">{c.nom}{c.ville ? ` · ${c.ville}` : ''}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-center font-semibold text-gray-800">{c.nb_etudiants}</td>
                    <td className="px-3 py-2 text-center text-gray-700">{c.nb_enseignants}</td>
                    <td className="px-3 py-2 text-center text-gray-700">{c.nb_directeurs}</td>
                    <td className="px-3 py-2 text-center text-gray-700">{c.nb_personnel}</td>
                    <td className="px-3 py-2 text-center text-gray-700">{c.nb_filieres}</td>
                    <td className="px-3 py-2 text-center text-gray-700">{c.nb_documents}</td>
                    <td className="px-3 py-2 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        c.nouveaux_30j > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
                      }`}>
                        +{c.nouveaux_30j}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      </div>
    </div>
  )
}
