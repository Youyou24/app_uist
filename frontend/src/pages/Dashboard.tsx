/**
 * Dashboard - Adapté par rôle
 * Basé sur epics-v2.md E11 et stories-completes.md
 */

import { useAuthStore } from '@/stores/authStore'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import api from '@/lib/axios'
import { CreditBar } from '@/components/ui/CreditBar'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { formatNote, getMention, getMentionColor, formatMontant } from '@/lib/utils'
import type { DossierAcademique, DossierFinancier } from '@/types'
import { CREDITS_MIN_SEMESTRE } from '@/types'
import { BookOpen, FileText, Users, BarChart3, GraduationCap, AlertTriangle, CheckCircle, Clock, Wrench, TrendingUp, TrendingDown, Target, Wallet } from 'lucide-react'

// ── Dashboard Étudiant ────────────────────────────────────────────────────
function DashboardEtudiant() {
  const { data: dossier } = useQuery<DossierAcademique>({
    queryKey: ['mon-dossier'],
    queryFn: () => api.get('/credits/dossiers/mon-dossier/').then((r: { data: DossierAcademique }) => r.data),
  })
  const { data: finance } = useQuery<{ results: DossierFinancier[] }>({
    queryKey: ['mes-finances'],
    queryFn: () => api.get('/finance/dossiers/').then((r: { data: { results: DossierFinancier[] } }) => r.data),
  })

  const financeActuelle = finance?.results?.[0]

  return (
    <div className="space-y-4">
      {/* Alertes crédits */}
      {dossier && (dossier.credits_acquis_s1 < CREDITS_MIN_SEMESTRE || dossier.credits_acquis_s2 < CREDITS_MIN_SEMESTRE) && (
        <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-700">
          <AlertTriangle size={16} />
          <span>
            Attention — vous n'avez pas encore validé {CREDITS_MIN_SEMESTRE} crédits par semestre (règle CAMES).
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* S1 */}
        <div className="bg-white rounded-xl p-5 border border-gray-200">
          <h3 className="text-sm font-medium text-gray-500 mb-3">Crédits Semestre 1</h3>
          <CreditBar acquis={dossier?.credits_acquis_s1 ?? 0} total={CREDITS_MIN_SEMESTRE} showAlert />
          {dossier?.moyenne_s1 && (
            <p className={`mt-2 text-sm ${getMentionColor(dossier.moyenne_s1)}`}>
              Moy: {formatNote(dossier.moyenne_s1)} — {getMention(dossier.moyenne_s1)}
            </p>
          )}
        </div>

        {/* S2 */}
        <div className="bg-white rounded-xl p-5 border border-gray-200">
          <h3 className="text-sm font-medium text-gray-500 mb-3">Crédits Semestre 2</h3>
          <CreditBar acquis={dossier?.credits_acquis_s2 ?? 0} total={CREDITS_MIN_SEMESTRE} showAlert />
          {dossier?.moyenne_s2 && (
            <p className={`mt-2 text-sm ${getMentionColor(dossier.moyenne_s2)}`}>
              Moy: {formatNote(dossier.moyenne_s2)} — {getMention(dossier.moyenne_s2)}
            </p>
          )}
        </div>

        {/* Finances */}
        {financeActuelle && (
          <div className="bg-white rounded-xl p-5 border border-gray-200">
            <h3 className="text-sm font-medium text-gray-500 mb-3">Scolarité</h3>
            <p className={`text-2xl font-bold ${financeActuelle.taux_paiement >= 100 ? 'text-green-600' : 'text-orange-600'}`}>
              {financeActuelle.taux_paiement}%
            </p>
            <p className="text-sm text-gray-500 mb-2">payé</p>
            <div className="h-2 bg-gray-200 rounded-full">
              <div className={`h-full rounded-full ${financeActuelle.taux_paiement >= 100 ? 'bg-green-500' : 'bg-orange-400'}`}
                style={{ width: `${Math.min(100, financeActuelle.taux_paiement)}%` }} />
            </div>
            {financeActuelle.solde_restant > 0 && (
              <p className="text-xs text-orange-600 mt-1">Reste: {formatMontant(financeActuelle.solde_restant)}</p>
            )}
          </div>
        )}
      </div>

      {/* Décision annuelle */}
      {dossier?.decision && dossier.decision !== 'EN_COURS' && (
        <div className={`p-4 rounded-xl border ${
          dossier.decision === 'PASSAGE_DEFINITIF' ? 'bg-green-50 border-green-200' :
          dossier.decision === 'PASSAGE_AVEC_DETTES' ? 'bg-orange-50 border-orange-200' :
          'bg-red-50 border-red-200'
        }`}>
          <p className="font-semibold text-gray-800">Décision : {dossier.decision_display}</p>
          <p className="text-sm text-gray-600 mt-0.5">
            {dossier.total_credits_valides}/{dossier.total_credits_requis} crédits — {dossier.taux_reussite}% de réussite
          </p>
        </div>
      )}

    </div>
  )
}

// ── Dashboard DG ──────────────────────────────────────────────────────────
function DashboardDG() {
  const navigate = useNavigate()

  const { data: maquettes } = useQuery({
    queryKey: ['maquettes-stats'],
    queryFn: () => api.get('/maquettes/institutionnelles/')
      .then((r: { data: { results: { statut: string; total_credits_s1: number; total_credits_s2: number }[]; count: number } }) => r.data),
  })
  const { data: filieres } = useQuery({
    queryKey: ['filieres-count'],
    queryFn: () => api.get('/academic/filieres/?est_active=true')
      .then((r: { data: { count: number } }) => r.data.count),
  })
  const { data: campus } = useQuery({
    queryKey: ['campus-count'],
    queryFn: () => api.get('/core/campus/?est_actif=true')
      .then((r: { data: { count: number } }) => r.data.count),
  })
  const maquettesData = maquettes?.results ?? []
  const brouillons = maquettesData.filter((m: { statut: string }) => m.statut === 'BROUILLON').length
  const publiees = maquettesData.filter((m: { statut: string }) => m.statut === 'PUBLIEE').length
  const nonConformes = maquettesData.filter((m: { total_credits_s1: number; total_credits_s2: number }) =>
    m.total_credits_s1 !== CREDITS_MIN_SEMESTRE || m.total_credits_s2 !== CREDITS_MIN_SEMESTRE
  ).length

  return (
    <div className="space-y-5">
      {/* Alertes */}
      {brouillons > 0 && (
        <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-700">
          <Clock size={16} />
          <span>{brouillons} maquette(s) en brouillon — à publier pour les Directeurs</span>
          <button onClick={() => navigate('/maquettes')} className="ml-auto text-orange-700 underline text-xs">Voir</button>
        </div>
      )}
      {nonConformes > 0 && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <AlertTriangle size={16} />
          <span>{nonConformes} maquette(s) avec crédits non conformes (≠ {CREDITS_MIN_SEMESTRE}/semestre)</span>
          <button onClick={() => navigate('/maquettes')} className="ml-auto text-red-700 underline text-xs">Corriger</button>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Campus actifs', value: campus ?? 0, icon: BarChart3, color: 'text-blue-600', bg: 'bg-blue-50', path: null },
          { label: 'Filières', value: filieres ?? 0, icon: BookOpen, color: 'text-green-600', bg: 'bg-green-50', path: '/filieres' },
          { label: 'Maquettes publiées', value: publiees, icon: FileText, color: 'text-purple-600', bg: 'bg-purple-50', path: '/maquettes' },
        ].map(kpi => (
          <button key={kpi.label} onClick={() => kpi.path && navigate(kpi.path)}
            className={`${kpi.bg} rounded-xl p-5 border border-gray-100 text-left ${kpi.path ? 'hover:shadow-sm transition-shadow cursor-pointer' : 'cursor-default'}`}>
            <kpi.icon size={20} className={`${kpi.color} mb-2`} />
            <p className={`text-3xl font-bold ${kpi.color}`}>{kpi.value}</p>
            <p className="text-sm text-gray-600 mt-1">{kpi.label}</p>
          </button>
        ))}
      </div>

      {/* Accès rapides */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Gérer les maquettes', desc: 'Créer et publier les structures pédagogiques', path: '/maquettes', icon: FileText, color: 'blue' },
          { label: 'Gérer les filières', desc: 'CRUD filières et campus autorisés', path: '/filieres', icon: BookOpen, color: 'green' },
          { label: 'Rapports consolidés', desc: 'Vue multi-campus, taux de réussite', path: '/rapports', icon: BarChart3, color: 'purple' },
        ].map(item => (
          <button key={item.path} onClick={() => navigate(item.path)}
            className="bg-white rounded-xl border border-gray-200 p-5 text-left hover:border-gray-300 hover:shadow-sm transition-all">
            <item.icon size={24} className={`text-${item.color}-600 mb-3`} />
            <p className="font-semibold text-gray-800">{item.label}</p>
            <p className="text-sm text-gray-500 mt-1">{item.desc}</p>
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Dashboard Directeur ───────────────────────────────────────────────────
function DashboardDirecteur() {
  const navigate = useNavigate()

  const { data: notesSoumises } = useQuery({
    queryKey: ['notes-soumises-count'],
    queryFn: () => api.get('/notes/?statut=SOUMISE')
      .then((r: { data: { count: number } }) => r.data.count),
  })
  const { data: maquettes } = useQuery({
    queryKey: ['maquettes-campus-count'],
    queryFn: () => api.get('/maquettes/campus/')
      .then((r: { data: { results: { statut: string }[] } }) => r.data.results),
  })
  const maquettesActives = (maquettes ?? []).filter((m: { statut: string }) => m.statut === 'ACTIVE').length
  const maquettesBrouillon = (maquettes ?? []).filter((m: { statut: string }) => m.statut === 'BROUILLON').length

  return (
    <div className="space-y-5">
      {/* Alertes */}
      {(notesSoumises ?? 0) > 0 && (
        <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-700">
          <AlertTriangle size={16} />
          <span><strong>{notesSoumises}</strong> note(s) en attente de validation</span>
          <button onClick={() => navigate('/notes/validation')} className="ml-auto text-orange-700 underline text-xs">Valider</button>
        </div>
      )}
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Notes à valider', value: notesSoumises ?? 0, icon: GraduationCap, color: (notesSoumises ?? 0) > 0 ? 'text-orange-600' : 'text-gray-400', bg: (notesSoumises ?? 0) > 0 ? 'bg-orange-50' : 'bg-gray-50', path: '/notes/validation' },
          { label: 'Maquettes actives', value: maquettesActives, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50', path: '/maquettes-campus' },
          { label: 'Maquettes brouillon', value: maquettesBrouillon, icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50', path: '/maquettes-campus' },
        ].map(kpi => (
          <button key={kpi.label} onClick={() => kpi.path && navigate(kpi.path)}
            className={`${kpi.bg} rounded-xl p-5 border border-gray-100 text-left ${kpi.path ? 'hover:shadow-sm cursor-pointer' : 'cursor-default'}`}>
            <kpi.icon size={20} className={`${kpi.color} mb-2`} />
            <p className={`text-3xl font-bold ${kpi.color}`}>{kpi.value}</p>
            <p className="text-sm text-gray-600 mt-1">{kpi.label}</p>
          </button>
        ))}
      </div>

      {/* Accès rapides */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Valider les notes', desc: 'Notes soumises par les enseignants', path: '/notes/validation', icon: GraduationCap },
          { label: 'Maquettes campus', desc: 'Adapter et activer les maquettes DG', path: '/maquettes-campus', icon: FileText },
          { label: 'Bulletins / PV', desc: 'Générer et publier les bulletins', path: '/bulletins', icon: BarChart3 },
        ].map(item => (
          <button key={item.path} onClick={() => navigate(item.path)}
            className="bg-white rounded-xl border border-gray-200 p-5 text-left hover:border-gray-300 hover:shadow-sm transition-all">
            <item.icon size={24} className="text-blue-600 mb-3" />
            <p className="font-semibold text-gray-800">{item.label}</p>
            <p className="text-sm text-gray-500 mt-1">{item.desc}</p>
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Dashboard Scolarité ───────────────────────────────────────────────────
function DashboardScolarite() {
  const navigate = useNavigate()
  const { data: etudiants } = useQuery({
    queryKey: ['etudiants-count'],
    queryFn: () => api.get('/auth/etudiants/').then((r: { data: { count: number } }) => r.data.count),
  })
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-blue-50 rounded-xl p-5 border border-gray-100">
          <Users size={20} className="text-blue-600 mb-2" />
          <p className="text-3xl font-bold text-blue-600">{etudiants ?? 0}</p>
          <p className="text-sm text-gray-600 mt-1">Étudiants inscrits</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { label: 'Gérer les étudiants', path: '/etudiants', icon: Users },
          { label: 'Inscriptions', path: '/inscriptions', icon: GraduationCap },
          { label: 'Saisie notes', path: '/notes/saisie', icon: FileText },
          { label: 'EDT', path: '/edt-campus', icon: BarChart3 },
        ].map(item => (
          <button key={item.path} onClick={() => navigate(item.path)}
            className="bg-white rounded-xl border border-gray-200 p-4 text-left hover:border-gray-300 transition-all flex items-center gap-3">
            <item.icon size={20} className="text-blue-600" />
            <span className="font-medium text-gray-800">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Dashboard Enseignant ──────────────────────────────────────────────────
function DashboardEnseignant() {
  const navigate = useNavigate()
  const { data: notesBrouillon } = useQuery({
    queryKey: ['mes-notes-brouillon'],
    queryFn: () => api.get('/notes/?statut=BROUILLON').then((r: { data: { count: number } }) => r.data.count),
  })
  const { data: notesSoumises } = useQuery({
    queryKey: ['mes-notes-soumises'],
    queryFn: () => api.get('/notes/?statut=SOUMISE').then((r: { data: { count: number } }) => r.data.count),
  })

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-orange-50 rounded-xl p-5 border border-gray-100">
          <Clock size={20} className="text-orange-600 mb-2" />
          <p className="text-3xl font-bold text-orange-600">{notesBrouillon ?? 0}</p>
          <p className="text-sm text-gray-600 mt-1">Notes en brouillon</p>
        </div>
        <div className="bg-blue-50 rounded-xl p-5 border border-gray-100">
          <CheckCircle size={20} className="text-blue-600 mb-2" />
          <p className="text-3xl font-bold text-blue-600">{notesSoumises ?? 0}</p>
          <p className="text-sm text-gray-600 mt-1">Notes soumises</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { label: 'Saisir mes notes', path: '/notes/mes-notes', icon: GraduationCap },
          { label: 'Mon EDT', path: '/mon-edt', icon: BarChart3 },
          { label: 'Mes disponibilités', path: '/disponibilites', icon: Clock },
          { label: 'Bibliothèque', path: '/bibliotheque', icon: BookOpen },
        ].map(item => (
          <button key={item.path} onClick={() => navigate(item.path)}
            className="bg-white rounded-xl border border-gray-200 p-4 text-left hover:border-gray-300 transition-all flex items-center gap-3">
            <item.icon size={20} className="text-blue-600" />
            <span className="font-medium text-gray-800">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Dashboard COMPTABILITE ─────────────────────────────────────────────────

interface DashboardCompta {
  argent_entree: number
  argent_sortie: number
  objectif_academique: number
  solde: number
  taux_recouvrement: number
  mois_courant: { entree: number; sortie: number; solde: number }
  depenses_par_categorie: { categorie: string; total: number }[]
  campus_id: string | null
  message?: string
}

const CATEGORIES_LABEL: Record<string, string> = {
  SALAIRE: 'Salaires & vacations',
  FONCTIONNEMENT: 'Fonctionnement',
  EQUIPEMENT: 'Équipement / Achat',
  MAINTENANCE: 'Maintenance & entretien',
  EVENEMENT: 'Événement académique',
  AUTRE: 'Autre',
}

function DashboardComptabilite() {
  const navigate = useNavigate()
  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard-comptabilite'],
    queryFn: () => api.get('/finance/depenses/dashboard/')
      .then((r: { data: DashboardCompta }) => r.data),
    retry: false,
  })

  if (isLoading) {
    return <p className="text-sm text-gray-400">Chargement du tableau de bord…</p>
  }
  if (isError || !data) {
    return (
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
        Impossible de charger les chiffres financiers. Vérifiez que le backend est à jour
        (migration <code>finance/0003_depense</code>).
      </div>
    )
  }

  const taux = Math.max(0, Math.min(100, data.taux_recouvrement))
  const soldePositif = data.solde >= 0

  return (
    <div className="space-y-5">
      {data.message && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-700">
          {data.message}
        </div>
      )}

      {/* KPI principaux demandés */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-green-50 rounded-xl p-5 border border-green-100">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={20} className="text-green-600" />
            <span className="text-sm text-gray-600">Argent d'entrée</span>
          </div>
          <p className="text-3xl font-bold text-green-700">{formatMontant(data.argent_entree)}</p>
          <p className="text-xs text-gray-500 mt-1">
            Mois en cours&nbsp;: <span className="font-medium text-green-700">+{formatMontant(data.mois_courant.entree)}</span>
          </p>
        </div>

        <div className="bg-red-50 rounded-xl p-5 border border-red-100">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown size={20} className="text-red-600" />
            <span className="text-sm text-gray-600">Argent de sortie</span>
          </div>
          <p className="text-3xl font-bold text-red-700">{formatMontant(data.argent_sortie)}</p>
          <p className="text-xs text-gray-500 mt-1">
            Mois en cours&nbsp;: <span className="font-medium text-red-700">−{formatMontant(data.mois_courant.sortie)}</span>
          </p>
        </div>

        <div className="bg-blue-50 rounded-xl p-5 border border-blue-100">
          <div className="flex items-center gap-2 mb-2">
            <Target size={20} className="text-blue-600" />
            <span className="text-sm text-gray-600">Objectif académique</span>
          </div>
          <p className="text-3xl font-bold text-blue-700">{formatMontant(data.objectif_academique)}</p>
          <p className="text-xs text-gray-500 mt-1">
            Recouvré&nbsp;: <span className="font-medium text-blue-700">{taux}%</span>
          </p>
        </div>
      </div>

      {/* Solde net */}
      <div className={`rounded-xl p-5 border ${
        soldePositif ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Wallet size={24} className={soldePositif ? 'text-emerald-600' : 'text-rose-600'} />
            <div>
              <p className="text-sm text-gray-600">Solde (entrées − sorties)</p>
              <p className={`text-2xl font-bold ${soldePositif ? 'text-emerald-700' : 'text-rose-700'}`}>
                {soldePositif ? '+' : ''}{formatMontant(data.solde)}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Solde du mois</p>
            <p className={`text-lg font-semibold ${
              data.mois_courant.solde >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}>
              {data.mois_courant.solde >= 0 ? '+' : ''}{formatMontant(data.mois_courant.solde)}
            </p>
          </div>
        </div>
      </div>

      {/* Répartition dépenses */}
      {data.depenses_par_categorie.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Répartition des dépenses par catégorie</h2>
          <div className="space-y-2">
            {data.depenses_par_categorie.map(c => {
              const pct = data.argent_sortie > 0
                ? Math.round((c.total / data.argent_sortie) * 100)
                : 0
              return (
                <div key={c.categorie}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{CATEGORIES_LABEL[c.categorie] ?? c.categorie}</span>
                    <span className="font-semibold text-gray-700">{formatMontant(c.total)} ({pct}%)</span>
                  </div>
                  <ProgressBar value={pct} color="bg-orange-400" height="h-1.5" />
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Raccourcis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { label: 'Paiements', path: '/paiements', icon: Wallet },
          { label: 'Finances', path: '/finances', icon: BarChart3 },
        ].map(item => (
          <button type="button" key={item.path} onClick={() => navigate(item.path)}
            className="bg-white rounded-xl border border-gray-200 p-4 text-left hover:border-gray-300 transition-all flex items-center gap-3">
            <item.icon size={20} className="text-blue-600" />
            <span className="font-medium text-gray-800">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Dashboard SUPER_ADMIN ──────────────────────────────────────────────────
function DashboardSuperAdmin() {
  const navigate = useNavigate()

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Dashboard Système', desc: 'Vue d\'ensemble infrastructure', path: '/admin-dashboard', icon: BarChart3, color: 'blue' },
          { label: 'Logs Système', desc: 'Journal des événements et sécurité', path: '/admin-logs', icon: FileText, color: 'purple' },
          { label: 'Maintenance', desc: 'Gestion maintenance et backups', path: '/admin-maintenance', icon: Wrench, color: 'orange' },
        ].map(item => (
          <button key={item.path} onClick={() => navigate(item.path)}
            className="bg-white rounded-xl border border-gray-200 p-5 text-left hover:border-gray-300 hover:shadow-sm transition-all">
            <item.icon size={24} className={`text-${item.color}-600 mb-3`} />
            <p className="font-semibold text-gray-800">{item.label}</p>
            <p className="text-sm text-gray-500 mt-1">{item.desc}</p>
          </button>
        ))}
      </div>

      <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
        <h3 className="font-semibold text-blue-900 mb-2">Rôle SUPER_ADMIN</h3>
        <p className="text-sm text-blue-700">
          En tant qu'administrateur système, vous avez accès à la gestion de l'infrastructure technique,
          la surveillance des services, les logs système et les opérations de maintenance.
        </p>
      </div>
    </div>
  )
}

// ── Page principale ───────────────────────────────────────────────────────
export default function Dashboard() {
  const { user } = useAuthStore()

  const roleLabel: Record<string, string> = {
    SUPER_ADMIN: 'Super Administrateur',
    DG: 'Directeur Général',
    DIRECTEUR: 'Directeur d\'Établissement',
    SCOLARITE: 'Scolarité',
    COMPTABILITE: 'Comptabilité',
    COMMUNICATION: 'Communication',
    RH: 'Ressources Humaines',
    ENSEIGNANT: 'Enseignant',
    ETUDIANT: 'Étudiant',
    PARENT: 'Parent/Tuteur',
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">
          Bonjour, {user?.first_name} 👋
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          {roleLabel[user?.role ?? ''] ?? user?.role_display} · {user?.matricule}
          {user?.campus && ` · ${user.campus.nom}`}
        </p>
      </div>

      {user?.role === 'ETUDIANT' && <DashboardEtudiant />}
      {user?.role === 'DG' && <DashboardDG />}
      {user?.role === 'DIRECTEUR' && <DashboardDirecteur />}
      {user?.role === 'SCOLARITE' && <DashboardScolarite />}
      {user?.role === 'ENSEIGNANT' && <DashboardEnseignant />}
      {user?.role === 'COMPTABILITE' && <DashboardComptabilite />}
      {user?.role === 'SUPER_ADMIN' && <DashboardSuperAdmin />}
      {user?.role === 'PARENT' && (
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <p className="text-gray-600">Accédez au suivi de vos enfants via le menu <strong>Mes Enfants</strong>.</p>
        </div>
      )}
      {['COMMUNICATION', 'RH'].includes(user?.role ?? '') && (
        <div className="bg-white rounded-xl p-6 border border-gray-200 text-center text-gray-500">
          <p>Tableau de bord {roleLabel[user?.role ?? '']} — Utilisez le menu de navigation.</p>
        </div>
      )}
    </div>
  )
}
