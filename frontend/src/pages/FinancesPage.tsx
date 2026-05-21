/**
 * Finances — Comptabilité
 * Dossiers financiers étudiants + enregistrement paiements
 */

import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { DollarSign, Search, Plus, CheckCircle, AlertTriangle, Clock, Calendar, BookOpen, Receipt, Printer, History, X } from 'lucide-react'
import api from '@/lib/axios'
import { useAuthStore } from '@/stores/authStore'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { formatMontant } from '@/lib/utils'
import toast from 'react-hot-toast'

interface DossierFinancier {
  id: string
  etudiant: string
  etudiant_matricule: string
  etudiant_nom: string
  montant_du: number
  montant_paye: number
  solde_restant: number
  taux_paiement: number
  statut: 'EN_REGLE' | 'PARTIEL' | 'IMPAYE' | 'EXONERE'
  statut_display: string
}

interface Paiement {
  id: string
  numero_recu: string
  montant: number
  mode_paiement: string
  mode_display: string
  objet_versement: string
  objet_display: string
  reference_transaction: string
  date_paiement: string
  etudiant: string
  etudiant_matricule: string
  etudiant_nom: string
  etudiant_telephone: string
  filiere_code: string | null
  filiere_nom: string | null
  niveau_actuel: string | null
  montant_du: number
  montant_paye_total: number
  solde_restant: number
}

interface Filiere {
  id: string
  code: string
  nom: string
}

type Periode = 'jour' | 'semaine' | 'mois' | 'annee' | 'tout'

const NIVEAUX = ['L1', 'L2', 'L3', 'M1', 'M2', 'BTS1', 'BTS2']

// Calcule la fenêtre {date_min, date_max} (YYYY-MM-DD) pour une période donnée.
function bornesPeriode(periode: Periode): { date_min?: string; date_max?: string } {
  const now = new Date()
  const fmt = (d: Date) => d.toISOString().slice(0, 10)
  if (periode === 'tout') return {}
  if (periode === 'jour') {
    return { date_min: fmt(now), date_max: fmt(now) }
  }
  if (periode === 'semaine') {
    const debut = new Date(now)
    debut.setDate(now.getDate() - 6) // 7 derniers jours
    return { date_min: fmt(debut), date_max: fmt(now) }
  }
  if (periode === 'mois') {
    const debut = new Date(now.getFullYear(), now.getMonth(), 1)
    return { date_min: fmt(debut), date_max: fmt(now) }
  }
  // année
  const debut = new Date(now.getFullYear(), 0, 1)
  return { date_min: fmt(debut), date_max: fmt(now) }
}

const MODES_PAIEMENT = [
  { value: 'ESPECES', label: 'Espèces' },
  { value: 'WAVE', label: 'Wave' },
  { value: 'OM', label: 'Orange Money' },
  { value: 'MTN', label: 'MTN Money' },
  { value: 'VIREMENT', label: 'Virement bancaire' },
  { value: 'CHEQUE', label: 'Chèque' },
]

const OBJETS_VERSEMENT = [
  { value: 'SCOLARITE', label: 'Scolarité' },
  { value: 'INSCRIPTION', label: 'Frais d\'inscription' },
  { value: 'DEROGATION', label: 'Dérogation' },
  { value: 'SOUTENANCE', label: 'Soutenance' },
  { value: 'FRAIS_ANNEXES', label: 'Frais annexes' },
  { value: 'EXAMEN', label: 'Frais d\'examen' },
  { value: 'RATTRAPAGE', label: 'Session de rattrapage' },
  { value: 'DIPLOME', label: 'Diplôme / Attestation' },
  { value: 'AUTRE', label: 'Autre' },
]

const STATUT_CONFIG = {
  EN_REGLE: { variant: 'green' as const, icon: CheckCircle },
  PARTIEL: { variant: 'orange' as const, icon: Clock },
  IMPAYE: { variant: 'red' as const, icon: AlertTriangle },
  EXONERE: { variant: 'blue' as const, icon: CheckCircle },
}

function FormPaiement({ dossier, onClose, onSuccess }: {
  dossier: DossierFinancier
  onClose: () => void
  onSuccess: () => void
}) {
  const [form, setForm] = useState({
    dossier_financier: dossier.id,
    montant: String(dossier.solde_restant > 0 ? dossier.solde_restant : ''),
    mode_paiement: 'ESPECES',
    objet_versement: 'SCOLARITE',
    reference_transaction: '',
    commentaire: '',
  })

  const mutation = useMutation({
    mutationFn: () => api.post('/finance/paiements/', {
      ...form,
      montant: Number(form.montant),
    }),
    onSuccess: () => {
      toast.success('Paiement enregistré')
      onSuccess()
      onClose()
    },
    onError: (e: { response?: { data?: Record<string, string | string[]> } }) => {
      const d = e.response?.data ?? {}
      toast.error(String(Object.values(d).flat()[0] ?? 'Erreur'))
    },
  })

  return (
    <div className="space-y-4">
      <div className="p-3 bg-gray-50 rounded-lg text-sm">
        <p className="font-medium text-gray-800">{dossier.etudiant_nom}</p>
        <p className="font-mono text-xs text-blue-600">{dossier.etudiant_matricule}</p>
        <div className="flex gap-4 mt-2 text-xs text-gray-600">
          <span>Dû : <strong>{formatMontant(dossier.montant_du)}</strong></span>
          <span>Payé : <strong className="text-green-600">{formatMontant(dossier.montant_paye)}</strong></span>
          <span>Reste : <strong className="text-red-600">{formatMontant(dossier.solde_restant)}</strong></span>
        </div>
      </div>

      <FormField label="Montant (FCFA)" required>
        <Input
          type="number" min="1" max={String(dossier.solde_restant)}
          value={form.montant}
          onChange={e => setForm(p => ({ ...p, montant: e.target.value }))}
          placeholder={String(dossier.solde_restant)}
        />
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Objet du versement" required>
          <Select
            value={form.objet_versement}
            onChange={e => setForm(p => ({ ...p, objet_versement: e.target.value }))}
            options={OBJETS_VERSEMENT}
          />
        </FormField>
        <FormField label="Mode de paiement" required>
          <Select
            value={form.mode_paiement}
            onChange={e => setForm(p => ({ ...p, mode_paiement: e.target.value }))}
            options={MODES_PAIEMENT}
          />
        </FormField>
      </div>

      <FormField label="Référence transaction" hint="N° Wave, OM, virement...">
        <Input
          value={form.reference_transaction}
          onChange={e => setForm(p => ({ ...p, reference_transaction: e.target.value }))}
          placeholder="Ex: WAVE-2025-001234"
        />
      </FormField>

      <FormField label="Commentaire">
        <Input
          value={form.commentaire}
          onChange={e => setForm(p => ({ ...p, commentaire: e.target.value }))}
          placeholder="Optionnel..."
        />
      </FormField>

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onClose} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          Annuler
        </button>
        <button type="button"
          onClick={() => mutation.mutate()}
          disabled={!form.montant || Number(form.montant) <= 0 || mutation.isPending}
          className="flex-1 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50"
        >
          {mutation.isPending ? 'Enregistrement...' : 'Enregistrer le paiement'}
        </button>
      </div>
    </div>
  )
}

export default function FinancesPage() {
  const qc = useQueryClient()
  const { user } = useAuthStore()
  const [tab, setTab] = useState<'dossiers' | 'versements'>('dossiers')
  const [search, setSearch] = useState('')
  const [filterStatut, setFilterStatut] = useState('')
  const [selected, setSelected] = useState<DossierFinancier | null>(null)

  const params: Record<string, string> = {}
  if (search) params.search = search
  if (filterStatut) params.statut = filterStatut

  const { data, isLoading } = useQuery({
    queryKey: ['dossiers-financiers', params],
    queryFn: async () => {
      const r = await api.get('/finance/dossiers/', { params })
      return r.data as { results: DossierFinancier[]; count: number }
    },
    enabled: tab === 'dossiers',
  })

  const dossiers = data?.results ?? []
  const total = data?.count ?? 0

  // Stats
  const enRegle = dossiers.filter(d => d.statut === 'EN_REGLE').length
  const partiel = dossiers.filter(d => d.statut === 'PARTIEL').length
  const impaye = dossiers.filter(d => d.statut === 'IMPAYE').length
  const totalDu = dossiers.reduce((s, d) => s + d.montant_du, 0)
  const totalPaye = dossiers.reduce((s, d) => s + d.montant_paye, 0)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <DollarSign size={22} className="text-green-600" />
            Finances
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {user?.campus?.nom}
            {tab === 'dossiers' && ` — ${total} dossier(s)`}
          </p>
        </div>
      </div>

      {/* Onglets */}
      <div className="flex border-b border-gray-200">
        <button type="button" onClick={() => setTab('dossiers')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            tab === 'dossiers'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}>
          Dossiers financiers
        </button>
        <button type="button" onClick={() => setTab('versements')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
            tab === 'versements'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}>
          <Receipt size={14} /> Journal des versements
        </button>
      </div>

      {tab === 'versements' && <ListeVersements />}

      {tab === 'dossiers' && (
      <>
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'En règle', value: enRegle, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Partiel', value: partiel, color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: 'Impayé', value: impaye, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Taux global', value: totalDu > 0 ? `${Math.round((totalPaye / totalDu) * 100)}%` : '—', color: 'text-blue-600', bg: 'bg-blue-50' },
        ].map(s => (
          <div key={s.label} className={`${s.bg} rounded-xl p-4 border border-gray-100`}>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-sm text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text" placeholder="Matricule, nom..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-52"
          />
        </div>
        {['', 'EN_REGLE', 'PARTIEL', 'IMPAYE', 'EXONERE'].map(s => (
          <button type="button" key={s} onClick={() => setFilterStatut(s)}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              filterStatut === s ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}>
            {s === '' ? 'Tous' : s === 'EN_REGLE' ? 'En règle' : s === 'PARTIEL' ? 'Partiel' : s === 'IMPAYE' ? 'Impayé' : 'Exonéré'}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-400">Chargement...</div>
        ) : dossiers.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <DollarSign size={40} className="mx-auto mb-3 opacity-30" />
            <p>Aucun dossier financier</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Matricule', 'Étudiant', 'Montant dû', 'Payé', 'Reste', 'Taux', 'Statut', 'Action'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {dossiers.map(d => {
                const cfg = STATUT_CONFIG[d.statut] ?? STATUT_CONFIG.IMPAYE
                return (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-blue-600 font-semibold">{d.etudiant_matricule}</td>
                    <td className="px-4 py-3 text-gray-800">{d.etudiant_nom}</td>
                    <td className="px-4 py-3 text-gray-700">{formatMontant(d.montant_du)}</td>
                    <td className="px-4 py-3 text-green-600 font-medium">{formatMontant(d.montant_paye)}</td>
                    <td className="px-4 py-3">
                      <span className={d.solde_restant > 0 ? 'text-red-600 font-medium' : 'text-green-600'}>
                        {formatMontant(d.solde_restant)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16">
                          <ProgressBar
                            value={d.taux_paiement}
                            height="h-1.5"
                            trackClassName="bg-gray-200"
                            color={
                              d.taux_paiement >= 100 ? 'bg-green-500'
                              : d.taux_paiement >= 50 ? 'bg-orange-400'
                              : 'bg-red-400'
                            }
                          />
                        </div>
                        <span className="text-xs text-gray-500">{d.taux_paiement}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={cfg.variant}>{d.statut_display}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      {d.statut !== 'EN_REGLE' && d.statut !== 'EXONERE' && (
                        <button type="button"
                          onClick={() => setSelected(d)}
                          className="flex items-center gap-1 text-xs text-green-600 hover:text-green-700 px-2 py-1 border border-green-200 rounded-lg hover:bg-green-50"
                        >
                          <Plus size={12} /> Paiement
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Résumé financier */}
      {dossiers.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex gap-6 text-sm">
          <div>
            <p className="text-gray-500 text-xs">Total attendu</p>
            <p className="font-bold text-gray-800">{formatMontant(totalDu)}</p>
          </div>
          <div>
            <p className="text-gray-500 text-xs">Total encaissé</p>
            <p className="font-bold text-green-600">{formatMontant(totalPaye)}</p>
          </div>
          <div>
            <p className="text-gray-500 text-xs">Reste à percevoir</p>
            <p className="font-bold text-red-600">{formatMontant(totalDu - totalPaye)}</p>
          </div>
        </div>
      )}

      {selected && (
        <Modal open={!!selected} onClose={() => setSelected(null)} title="Enregistrer un paiement">
          <FormPaiement
            dossier={selected}
            onClose={() => setSelected(null)}
            onSuccess={() => {
              qc.invalidateQueries({ queryKey: ['dossiers-financiers'] })
              setSelected(null)
            }}
          />
        </Modal>
      )}
      </>
      )}
    </div>
  )
}

// ─── Journal des versements ───────────────────────────────────────────────────

function ListeVersements() {
  const [periode, setPeriode] = useState<Periode>('mois')
  const [filiereId, setFiliereId] = useState('')
  const [niveau, setNiveau] = useState('')
  const [historiqueEtudiant, setHistoriqueEtudiant] = useState<{ id: string; nom: string } | null>(null)

  const telechargerRecu = async (paiementId: string) => {
    try {
      const r = await api.get(`/finance/paiements/${paiementId}/recu/`)
      const url = r.data?.url
      if (url) window.open(url, '_blank')
      else toast.error('Reçu indisponible')
    } catch {
      toast.error('Impossible de récupérer le reçu')
    }
  }

  const { data: filieres } = useQuery({
    queryKey: ['filieres-versements'],
    queryFn: async () => {
      const r = await api.get('/academic/filieres/?est_active=true')
      return (r.data as { results: Filiere[] }).results ?? []
    },
  })

  const bornes = useMemo(() => bornesPeriode(periode), [periode])

  const { data: paiements, isLoading } = useQuery({
    queryKey: ['paiements-journal', periode, filiereId, niveau],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (bornes.date_min) params.date_min = bornes.date_min
      if (bornes.date_max) params.date_max = bornes.date_max
      if (filiereId) params.filiere = filiereId
      if (niveau) params.niveau = niveau
      const r = await api.get('/finance/paiements/', { params })
      return (r.data as { results: Paiement[]; count: number })
    },
  })

  const liste = paiements?.results ?? []
  const totalVerse = liste.reduce((s, p) => s + Number(p.montant), 0)
  const totalReste = liste.reduce((s, p) => s + Number(p.solde_restant), 0)

  // Groupement par filière pour le récapitulatif
  const parFiliere = useMemo(() => {
    const map = new Map<string, { code: string; nom: string; total: number; nb: number }>()
    for (const p of liste) {
      const key = p.filiere_code ?? '—'
      const entry = map.get(key) ?? { code: key, nom: p.filiere_nom ?? '—', total: 0, nb: 0 }
      entry.total += Number(p.montant)
      entry.nb += 1
      map.set(key, entry)
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total)
  }, [liste])

  return (
    <div className="space-y-4">
      {/* Filtres période */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="flex items-center gap-1.5 text-sm text-gray-500">
          <Calendar size={14} /> Période :
        </div>
        {([
          { val: 'jour', label: 'Aujourd\'hui' },
          { val: 'semaine', label: '7 derniers jours' },
          { val: 'mois', label: 'Ce mois' },
          { val: 'annee', label: 'Cette année' },
          { val: 'tout', label: 'Tout' },
        ] as { val: Periode; label: string }[]).map(p => (
          <button type="button" key={p.val} onClick={() => setPeriode(p.val)}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              periode === p.val
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}>
            {p.label}
          </button>
        ))}
        {bornes.date_min && (
          <span className="text-xs text-gray-400 ml-2">
            Du {bornes.date_min} au {bornes.date_max}
          </span>
        )}
      </div>

      {/* Filtres filière / niveau */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <BookOpen size={14} className="text-gray-400" />
          <select value={filiereId} onChange={e => setFiliereId(e.target.value)}
            aria-label="Filtrer par filière"
            title="Filtrer par filière"
            className="py-2 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Toutes les filières</option>
            {(filieres ?? []).map(f => (
              <option key={f.id} value={f.id}>{f.code} — {f.nom}</option>
            ))}
          </select>
        </div>
        <select value={niveau} onChange={e => setNiveau(e.target.value)}
          aria-label="Filtrer par niveau"
          title="Filtrer par niveau"
          className="py-2 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Tous niveaux</option>
          {NIVEAUX.map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>

      {/* Récap par filière */}
      {parFiliere.length > 1 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-sm font-semibold text-gray-700 mb-3">Encaissé par filière</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {parFiliere.map(f => (
              <div key={f.code} className="p-3 bg-blue-50 border border-blue-100 rounded-lg">
                <p className="font-mono text-xs text-blue-700 font-bold">{f.code}</p>
                <p className="text-lg font-bold text-gray-800">{formatMontant(f.total)}</p>
                <p className="text-xs text-gray-500">{f.nb} versement(s)</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tableau versements */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-400">Chargement…</div>
        ) : liste.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <Receipt size={40} className="mx-auto mb-3 opacity-30" />
            <p>Aucun versement sur cette période</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Date', 'Reçu', 'Matricule', 'Étudiant', 'Filière', 'Niveau', 'Objet', 'Mode', 'Versé', 'Reste', 'Actions'].map(h => (
                    <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {liste.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2.5 text-gray-500 text-xs whitespace-nowrap">
                      {new Date(p.date_paiement).toLocaleDateString('fr-FR', {
                        day: '2-digit', month: '2-digit', year: 'numeric',
                      })}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs text-blue-600">{p.numero_recu}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-blue-600 font-semibold">{p.etudiant_matricule}</td>
                    <td className="px-3 py-2.5 text-gray-800">{p.etudiant_nom}</td>
                    <td className="px-3 py-2.5">
                      {p.filiere_code ? (
                        <Badge variant="blue">{p.filiere_code}</Badge>
                      ) : (
                        <span className="text-gray-400 text-xs italic">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-gray-600 text-xs">{p.niveau_actuel ?? '—'}</td>
                    <td className="px-3 py-2.5">
                      <Badge variant="purple">{p.objet_display ?? '—'}</Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant="gray">{p.mode_display}</Badge>
                    </td>
                    <td className="px-3 py-2.5 text-green-600 font-semibold whitespace-nowrap">
                      {formatMontant(p.montant)}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className={p.solde_restant > 0 ? 'text-red-600 font-medium' : 'text-green-600'}>
                        {formatMontant(p.solde_restant)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1">
                        <button type="button"
                          onClick={() => telechargerRecu(p.id)}
                          title="Télécharger le reçu PDF"
                          aria-label={`Télécharger le reçu ${p.numero_recu}`}
                          className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50">
                          <Printer size={14} />
                        </button>
                        <button type="button"
                          onClick={() => setHistoriqueEtudiant({ id: p.etudiant, nom: p.etudiant_nom })}
                          title="Voir l'historique complet de l'étudiant"
                          aria-label={`Historique de ${p.etudiant_nom}`}
                          className="p-1.5 text-gray-400 hover:text-purple-600 rounded-lg hover:bg-purple-50">
                          <History size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50 border-t border-gray-200">
                <tr>
                  <td colSpan={8} className="px-3 py-3 text-sm font-semibold text-gray-700 text-right">
                    {liste.length} versement(s) — Total encaissé sur la période :
                  </td>
                  <td className="px-3 py-3 text-green-700 font-bold whitespace-nowrap">
                    {formatMontant(totalVerse)}
                  </td>
                  <td className="px-3 py-3 text-red-600 font-medium whitespace-nowrap" title="Cumul des soldes restants (peut compter plusieurs lignes par étudiant)">
                    {formatMontant(totalReste)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {historiqueEtudiant && (
        <HistoriqueEtudiantModal
          etudiantId={historiqueEtudiant.id}
          etudiantNom={historiqueEtudiant.nom}
          onClose={() => setHistoriqueEtudiant(null)}
          onTelechargerRecu={telechargerRecu}
        />
      )}
    </div>
  )
}

// ─── Historique complet d'un étudiant ────────────────────────────────────────

interface HistoriqueResponse {
  paiements: Paiement[]
  synthese: {
    nb_versements: number
    total_verse_periode: number
    montant_du: number
    montant_paye: number
    reste_total: number
  }
}

function HistoriqueEtudiantModal({
  etudiantId, etudiantNom, onClose, onTelechargerRecu,
}: {
  etudiantId: string
  etudiantNom: string
  onClose: () => void
  onTelechargerRecu: (paiementId: string) => void
}) {
  const { data, isLoading } = useQuery({
    queryKey: ['historique-etudiant', etudiantId],
    queryFn: async () => {
      const r = await api.get('/finance/paiements/historique-etudiant/', {
        params: { etudiant: etudiantId },
      })
      return r.data as HistoriqueResponse
    },
  })

  const paiements = data?.paiements ?? []
  const s = data?.synthese

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-gray-800 text-lg">Suivi complet — {etudiantNom}</h2>
            <p className="text-xs text-gray-500">Tous les versements et la situation actuelle</p>
          </div>
          <button type="button" onClick={onClose}
            aria-label="Fermer"
            title="Fermer"
            className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isLoading || !s ? (
            <p className="text-sm text-gray-400">Chargement…</p>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-3">
                  <p className="text-xs text-gray-600">Nb versements</p>
                  <p className="text-2xl font-bold text-blue-700">{s.nb_versements}</p>
                </div>
                <div className="bg-green-50 border border-green-100 rounded-lg p-3">
                  <p className="text-xs text-gray-600">Total versé</p>
                  <p className="text-2xl font-bold text-green-700">{formatMontant(s.montant_paye)}</p>
                </div>
                <div className="bg-gray-50 border border-gray-100 rounded-lg p-3">
                  <p className="text-xs text-gray-600">Total dû</p>
                  <p className="text-2xl font-bold text-gray-700">{formatMontant(s.montant_du)}</p>
                </div>
                <div className={`${s.reste_total > 0 ? 'bg-red-50 border-red-100' : 'bg-emerald-50 border-emerald-100'} border rounded-lg p-3`}>
                  <p className="text-xs text-gray-600">Reste à solder</p>
                  <p className={`text-2xl font-bold ${s.reste_total > 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                    {formatMontant(s.reste_total)}
                  </p>
                </div>
              </div>

              {paiements.length === 0 ? (
                <div className="p-8 text-center text-gray-400 bg-gray-50 rounded-lg">
                  <Receipt size={32} className="mx-auto mb-2 opacity-30" />
                  Aucun versement enregistré pour cet étudiant
                </div>
              ) : (
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        {['Date', 'Reçu', 'Objet', 'Mode', 'Montant', 'Reste après', ''].map(h => (
                          <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {paiements.map(p => (
                        <tr key={p.id} className="hover:bg-gray-50">
                          <td className="px-3 py-2 text-xs text-gray-500 whitespace-nowrap">
                            {new Date(p.date_paiement).toLocaleDateString('fr-FR')}
                          </td>
                          <td className="px-3 py-2 font-mono text-xs text-blue-600">{p.numero_recu}</td>
                          <td className="px-3 py-2">
                            <Badge variant="purple">{p.objet_display}</Badge>
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-600">{p.mode_display}</td>
                          <td className="px-3 py-2 text-green-600 font-semibold whitespace-nowrap">
                            {formatMontant(p.montant)}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <span className={p.solde_restant > 0 ? 'text-red-600' : 'text-green-600'}>
                              {formatMontant(p.solde_restant)}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <button type="button"
                              onClick={() => onTelechargerRecu(p.id)}
                              aria-label={`Télécharger le reçu ${p.numero_recu}`}
                              title="Télécharger le reçu PDF"
                              className="p-1.5 text-gray-400 hover:text-blue-600 rounded hover:bg-blue-50">
                              <Printer size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
