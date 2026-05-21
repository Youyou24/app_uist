/**
 * Bulletins & PV Jury - Directeur
 * E10-S01/S02: Générer et publier les bulletins semestriels
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { FileText, Send, RefreshCw, CheckCircle, BookOpen, Download, Eye, Info } from 'lucide-react'
import api from '@/lib/axios'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { FormField, Select } from '@/components/ui/FormField'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/stores/authStore'

interface Bulletin {
  id: string
  etudiant: string
  etudiant_matricule?: string
  etudiant_nom?: string
  dossier_academique: string
  semestre: number
  moyenne: number | null
  credits_acquis: number
  credits_total: number
  statut: 'GENERE' | 'PUBLIE'
  date_generation: string
  date_publication: string | null
}

interface MaquetteCampus {
  id: string
  maquette_code: string
  annee_libelle: string
  statut: string
}

function formatDate(d: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('fr-FR')
}

export default function BulletinsPV() {
  const qc = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const userRole = user?.role || ''
  
  const [filterStatut, setFilterStatut] = useState('')
  const [filterSemestre, setFilterSemestre] = useState('')
  const [modalGenerer, setModalGenerer] = useState(false)
  const [formGen, setFormGen] = useState({ maquette_campus_id: '', semestre: '1' })

  // Fonction export CSV
  const exportCSV = async () => {
    try {
      const params: Record<string, string> = {}
      if (filterStatut) params.statut = filterStatut
      if (filterSemestre) params.semestre = filterSemestre
      
      const response = await api.get('/reporting/bulletins/export-csv/', { 
        params,
        responseType: 'blob'
      })
      
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `bulletins_${new Date().toISOString().split('T')[0]}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      
      toast.success('Export CSV réussi')
    } catch (e) {
      toast.error('Erreur lors de l\'export CSV')
    }
  }

  const { data: bulletins, isLoading, refetch } = useQuery({
    queryKey: ['bulletins', filterStatut, filterSemestre],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (filterStatut) params.statut = filterStatut
      if (filterSemestre) params.semestre = filterSemestre
      const r = await api.get('/reporting/bulletins/', { params })
      return (r.data as { results: Bulletin[] }).results ?? []
    },
  })

  const { data: maquettes } = useQuery({
    queryKey: ['maquettes-campus-all'],
    queryFn: async () => {
      const r = await api.get('/maquettes/campus/')
      const all = (r.data as { results: MaquetteCampus[] }).results ?? []
      // Trier: ACTIVE en premier, puis BROUILLON
      return all
        .filter(m => m.statut !== 'CLOTUREE')
        .sort((a, b) => {
          if (a.statut === 'ACTIVE' && b.statut !== 'ACTIVE') return -1
          if (b.statut === 'ACTIVE' && a.statut !== 'ACTIVE') return 1
          return 0
        })
    },
  })

  const maquettesActives = (maquettes ?? []).filter(m => m.statut === 'ACTIVE')

  const genererMutation = useMutation({
    mutationFn: () => api.post('/reporting/bulletins/generer-semestre/', formGen),
    onSuccess: (r: { data: { status: string } }) => {
      toast.success(r.data.status)
      setModalGenerer(false)
      qc.invalidateQueries({ queryKey: ['bulletins'] })
    },
    onError: (error: { response?: { data?: { error?: string; help?: string; maquette_statut?: string } } }) => {
      const data = error.response?.data
      if (data?.help) {
        toast.error(`${data.error}\n\n${data.help}`)
      } else {
        toast.error(data?.error || 'Erreur lors de la génération')
      }
    },
  })

  const publierMutation = useMutation({
    mutationFn: (id: string) => api.post(`/reporting/bulletins/${id}/publier/`),
    onSuccess: () => { toast.success('Bulletin publié'); refetch() },
    onError: () => toast.error('Erreur lors de la publication'),
  })

  const publierTous = async () => {
    const aPublier = (bulletins ?? []).filter(b => b.statut === 'GENERE')
    if (!aPublier.length) { toast.error('Aucun bulletin généré à publier'); return }
    for (const b of aPublier) {
      await api.post(`/reporting/bulletins/${b.id}/publier/`)
    }
    toast.success(`${aPublier.length} bulletins publiés`)
    refetch()
  }

  const liste = bulletins ?? []
  const nbGeneres = liste.filter(b => b.statut === 'GENERE').length
  const nbPublies = liste.filter(b => b.statut === 'PUBLIE').length

  const maquetteOptions = (maquettes ?? []).map(m => ({
    value: m.id, label: `${m.maquette_code} — ${m.annee_libelle} [${m.statut}]`
  }))

  // Pré-sélectionner la première maquette active
  const firstActive = (maquettes ?? []).find(m => m.statut === 'ACTIVE')
  if (firstActive && !formGen.maquette_campus_id) {
    setFormGen(p => ({ ...p, maquette_campus_id: firstActive.id }))
  }

  // Message selon le role
  const RoleBanner = () => {
    if (userRole === 'DIRECTEUR') {
      return (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700 flex items-center gap-2">
          <Info size={18} />
          <span><strong>Mode consultation</strong> — Vous pouvez visualiser les bulletins. La génération et publication sont gérées par la Scolarité.</span>
        </div>
      )
    }
    if (userRole === 'SCOLARITE') {
      return (
        <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700 flex items-center gap-2">
          <Info size={18} />
          <span><strong>Mode gestion</strong> — Vous pouvez générer, publier et exporter les bulletins.</span>
        </div>
      )
    }
    return null
  }

  // Boutons selon le role
  const canGenerate = userRole === 'SCOLARITE' || userRole === 'DIRECTEUR'
  const canPublish = userRole === 'SCOLARITE'

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Bulletins & PV Jury</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Consultez, générez et publiez les bulletins semestriels
          </p>
        </div>
        <div className="flex gap-2">
          {/* Bouton Export CSV - visible pour tous */}
          {liste.length > 0 && (
            <button onClick={exportCSV}
              className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg text-sm font-medium hover:bg-gray-700">
              <Download size={16} /> Export CSV
            </button>
          )}
          
          {/* Bouton Publier - visible uniquement pour Scolarité */}
          {canPublish && nbGeneres > 0 && (
            <button onClick={publierTous}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700">
              <Send size={16} /> Publier tous ({nbGeneres})
            </button>
          )}
          
          {/* Bouton Générer - visible pour Scolarité et Directeur */}
          {canGenerate && (
            <button onClick={() => setModalGenerer(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
              <RefreshCw size={16} /> Générer bulletins
            </button>
          )}
        </div>
      </div>

      {/* Message selon le role */}
      <RoleBanner />

      {/* Guide workflow si aucune maquette active */}
      {(maquettes ?? []).length === 0 && (
        <div className="p-4 bg-orange-50 border border-orange-200 rounded-xl text-sm text-orange-700 space-y-2">
          <p className="font-semibold">Aucune maquette campus disponible</p>
          <p>Pour générer des bulletins, suivez ces étapes :</p>
          <ol className="list-decimal list-inside space-y-1 text-xs">
            <li>Le DG doit créer et publier une maquette institutionnelle (avec 30 crédits/semestre — CAMES)</li>
            <li>Vous devez créer une maquette campus depuis cette maquette publiée (<a href="/maquettes-campus" className="underline">Maquettes Campus</a>)</li>
            <li>Assigner les enseignants aux ECUEs</li>
            <li>Activer la maquette campus (fige les crédits)</li>
            <li>Inscrire les étudiants à cette maquette</li>
            <li>Revenir ici pour générer les bulletins</li>
          </ol>
        </div>
      )}

      {(maquettes ?? []).length > 0 && maquettesActives.length === 0 && (
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl text-sm text-yellow-700">
          <p className="font-semibold">Aucune maquette campus ACTIVE</p>
          <p className="text-xs mt-1">
            Vous avez {(maquettes ?? []).length} maquette(s) en brouillon.
            Activez-en une dans <a href="/maquettes-campus" className="underline">Maquettes Campus</a> pour pouvoir générer des bulletins.
            La génération nécessite aussi que des étudiants soient inscrits à la maquette.
          </p>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total', value: liste.length, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Générés', value: nbGeneres, color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: 'Publiés', value: nbPublies, color: 'text-green-600', bg: 'bg-green-50' },
        ].map(s => (
          <div key={s.label} className={`${s.bg} rounded-xl p-4 border border-gray-100`}>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-sm text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div className="flex gap-2">
        {[
          { val: '', label: 'Tous' },
          { val: 'GENERE', label: 'Générés' },
          { val: 'PUBLIE', label: 'Publiés' },
        ].map(f => (
          <button key={f.val} onClick={() => setFilterStatut(f.val)}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              filterStatut === f.val ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}>
            {f.label}
          </button>
        ))}
        <div className="ml-auto flex gap-2">
          {['', '1', '2'].map(s => (
            <button key={s} onClick={() => setFilterSemestre(s)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                filterSemestre === s ? 'bg-gray-700 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}>
              {s === '' ? 'S1+S2' : `S${s}`}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-400">Chargement...</div>
        ) : liste.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <FileText size={40} className="mx-auto mb-3 opacity-30" />
            <p>Aucun bulletin</p>
            <button onClick={() => setModalGenerer(true)} className="mt-2 text-blue-600 text-sm hover:underline">
              Générer les bulletins
            </button>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Matricule', 'Étudiant', 'Semestre', 'Moyenne', 'Crédits', 'Généré le', 'Statut', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {liste.map(b => (
                <tr key={b.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs text-blue-600">{b.etudiant_matricule ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-800">{b.etudiant_nom ?? '—'}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant="blue">S{b.semestre}</Badge>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {b.moyenne !== null ? (
                      <span className={`font-bold ${b.moyenne >= 10 ? 'text-green-600' : 'text-red-600'}`}>
                        {Number(b.moyenne).toFixed(2)}/20
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={b.credits_acquis >= 30 ? 'text-green-600 font-medium' : 'text-orange-600'}>
                      {b.credits_acquis}/{b.credits_total}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(b.date_generation)}</td>
                  <td className="px-4 py-3">
                    <Badge variant={b.statut === 'PUBLIE' ? 'green' : 'orange'}>
                      {b.statut === 'PUBLIE' ? 'Publié' : 'Généré'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {b.statut === 'GENERE' && (
                      <button onClick={() => publierMutation.mutate(b.id)}
                        disabled={publierMutation.isPending}
                        className="flex items-center gap-1 text-xs text-green-600 hover:text-green-700 px-2 py-1 border border-green-200 rounded-lg">
                        <Send size={12} /> Publier
                      </button>
                    )}
                    {b.statut === 'PUBLIE' && (
                      <span className="flex items-center gap-1 text-xs text-green-600">
                        <CheckCircle size={12} /> Publié le {formatDate(b.date_publication)}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal génération */}
      <Modal open={modalGenerer} onClose={() => setModalGenerer(false)} title="Générer les bulletins">
        <div className="space-y-4">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
            Génère les bulletins pour tous les étudiants de la maquette sélectionnée.
            Les bulletins existants seront mis à jour.
          </div>

          {maquettesActives.length === 0 && (
            <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-700">
              <p className="font-semibold">Aucune maquette ACTIVE</p>
              <p className="text-xs mt-1">
                Activez d'abord une maquette campus dans{' '}
                <a href="/maquettes-campus" className="underline">Maquettes Campus</a>.
              </p>
            </div>
          )}

          <FormField label="Maquette campus active" required
            hint={maquettesActives.length === 0 ? 'Aucune maquette active — activez-en une d\'abord' : `${maquettesActives.length} maquette(s) active(s) disponible(s)`}>
            <Select value={formGen.maquette_campus_id}
              onChange={e => setFormGen(p => ({ ...p, maquette_campus_id: e.target.value }))}
              options={maquetteOptions} placeholder="Sélectionner..." />
          </FormField>
          <FormField label="Semestre" required>
            <Select value={formGen.semestre}
              onChange={e => setFormGen(p => ({ ...p, semestre: e.target.value }))}
              options={[{ value: '1', label: 'Semestre 1' }, { value: '2', label: 'Semestre 2' }]} />
          </FormField>
          <div className="flex gap-2 pt-2">
            <button onClick={() => setModalGenerer(false)}
              className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
              Annuler
            </button>
            <button onClick={() => genererMutation.mutate()}
              disabled={!formGen.maquette_campus_id || genererMutation.isPending}
              className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
              {genererMutation.isPending ? 'Génération...' : 'Générer'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
