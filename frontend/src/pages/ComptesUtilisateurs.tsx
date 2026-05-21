/**
 * Comptes Utilisateurs - Scolarité / Admin
 * Gestion des étudiants et comptes du campus
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { UserPlus, Search, Power, GraduationCap, Mail, Phone, Download } from 'lucide-react'
import api from '@/lib/axios'
import { useAuthStore } from '@/stores/authStore'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { Badge } from '@/components/ui/Badge'
import toast from 'react-hot-toast'

interface EtudiantProfile {
  id: string
  utilisateur: {
    id: string
    matricule: string
    full_name: string
    first_name: string
    last_name: string
    email: string
    telephone: string
    sexe: string
    date_naissance: string | null
    est_actif: boolean
    date_creation: string
  }
  filiere: string
  filiere_code: string
  filiere_nom: string
  niveau_actuel: string
  situation: string
  situation_display: string
}

interface Filiere { id: string; code: string; nom: string }

const NIVEAUX = ['L1', 'L2', 'L3', 'M1', 'M2', 'BTS1', 'BTS2']
const SEXES = [{ value: 'M', label: 'Masculin' }, { value: 'F', label: 'Féminin' }]

function FormEtudiant({
  onClose, onSuccess, campusId, filieres,
}: {
  onClose: () => void
  onSuccess: () => void
  campusId: string
  filieres: Filiere[]
}) {
  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '',
    telephone: '', sexe: 'M', date_naissance: '',
    nationalite: 'Ivoirienne',
    filiere_id: '', niveau: 'L1',
    password: '', password_confirm: '',
    role: 'ETUDIANT', campus: campusId,
  })

  const mutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {
        ...form,
        date_naissance: form.date_naissance || null,
      }
      // Email facultatif : si vide, on laisse le backend générer une adresse
      // synthétique basée sur le matricule, et on ne force pas le username.
      if (!form.email) {
        delete payload.email
        delete (payload as { username?: string }).username
      } else {
        payload.username = form.email
      }
      return api.post('/auth/users/', payload)
    },
    onSuccess: () => { toast.success('Étudiant créé'); onSuccess(); onClose() },
    onError: (e: { response?: { data?: Record<string, string | string[]> } }) => {
      const d = e.response?.data ?? {}
      toast.error(String(Object.values(d).flat()[0] ?? 'Erreur'))
    },
  })

  const f = (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm(p => ({ ...p, [k]: e.target.value }))

  const filiereOptions = filieres.map(f => ({ value: f.id, label: `${f.code} — ${f.nom}` }))
  const niveauOptions = NIVEAUX.map(n => ({ value: n, label: n }))

  return (
    <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Nom" required>
          <Input value={form.last_name} onChange={f('last_name')} placeholder="KONÉ" />
        </FormField>
        <FormField label="Prénom(s)" required>
          <Input value={form.first_name} onChange={f('first_name')} placeholder="Brahima" />
        </FormField>
      </div>
      <FormField label="Email" hint="Facultatif — sera généré automatiquement à partir du matricule si laissé vide">
        <Input type="email" value={form.email} onChange={f('email')} placeholder="b.kone@etudiant.uist.ci (optionnel)" />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Téléphone">
          <Input value={form.telephone} onChange={f('telephone')} placeholder="+225 07 00 00 00 00" />
        </FormField>
        <FormField label="Sexe">
          <Select value={form.sexe} onChange={f('sexe')} options={SEXES} />
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Date de naissance">
          <Input type="date" value={form.date_naissance} onChange={f('date_naissance')} />
        </FormField>
        <FormField label="Nationalité">
          <Input value={form.nationalite} onChange={f('nationalite')} />
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Filière" required>
          <Select value={form.filiere_id} onChange={f('filiere_id')} options={filiereOptions} placeholder="Sélectionner..." />
        </FormField>
        <FormField label="Niveau" required>
          <Select value={form.niveau} onChange={f('niveau')} options={niveauOptions} />
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Mot de passe" required hint="Min. 8 caractères">
          <Input type="password" value={form.password} onChange={f('password')} />
        </FormField>
        <FormField label="Confirmer" required>
          <Input type="password" value={form.password_confirm} onChange={f('password_confirm')} />
        </FormField>
      </div>
      <div className="flex gap-2 pt-2">
        <button onClick={onClose} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
        <button
          onClick={() => mutation.mutate()}
          disabled={!form.first_name || !form.last_name || !form.filiere_id || !form.password || form.password !== form.password_confirm || mutation.isPending}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {mutation.isPending ? 'Création...' : 'Créer le compte'}
        </button>
      </div>
    </div>
  )
}

export default function ComptesUtilisateurs() {
  const qc = useQueryClient()
  const { user } = useAuthStore()
  const [search, setSearch] = useState('')
  const [filterNiveau, setFilterNiveau] = useState('')
  const [filterFiliere, setFilterFiliere] = useState('')
  const [modalCreate, setModalCreate] = useState(false)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['etudiants-campus', search, filterNiveau, filterFiliere],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (search) params.search = search
      const r = await api.get('/auth/etudiants/', { params })
      return (r.data as { results: EtudiantProfile[]; count: number })
    },
  })

  const { data: filieres } = useQuery({
    queryKey: ['filieres-campus'],
    queryFn: async () => {
      const r = await api.get('/academic/filieres/')
      return (r.data as { results: Filiere[] }).results ?? []
    },
  })

  const toggleActive = useMutation({
    mutationFn: (id: string) => api.post(`/auth/users/${id}/toggle-active/`),
    onSuccess: (r: { data: { est_actif: boolean } }) => {
      toast.success(r.data.est_actif ? 'Compte activé' : 'Compte désactivé')
      refetch()
    },
    onError: () => toast.error('Erreur'),
  })

  const [isExporting, setIsExporting] = useState(false)

  const handleExport = async (format: 'csv' | 'pdf') => {
    setIsExporting(true)
    try {
      const params: Record<string, string> = { limit: '5000' }
      if (search) params.search = search
      
      const r = await api.get('/auth/etudiants/', { params })
      let dataToExport = r.data.results

      if (filterNiveau) dataToExport = dataToExport.filter((e: any) => e.niveau_actuel === filterNiveau)
      if (filterFiliere) dataToExport = dataToExport.filter((e: any) => e.filiere_code === filterFiliere)

      const columns = [
        { header: 'Matricule', key: (r: any) => r.utilisateur.matricule },
        { header: 'Nom complet', key: (r: any) => r.utilisateur.full_name },
        { header: 'Email', key: (r: any) => r.utilisateur.email },
        { header: 'Téléphone', key: (r: any) => r.utilisateur.telephone },
        { header: 'Filière', key: 'filiere_code' },
        { header: 'Niveau', key: 'niveau_actuel' },
        { header: 'Situation', key: 'situation_display' },
        { header: 'Statut', key: (r: any) => r.utilisateur.est_actif ? 'Actif' : 'Inactif' }
      ]

      if (format === 'csv') {
        const { exportToCSV } = await import('@/lib/exportUtils')
        exportToCSV(dataToExport, columns, 'Etudiants')
      } else {
        const { exportTableToPDF } = await import('@/lib/exportUtils')
        exportTableToPDF(dataToExport, columns, 'Liste des Étudiants', 'Etudiants')
      }
    } catch (e) {
      toast.error('Erreur lors de l\'export')
    } finally {
      setIsExporting(false)
    }
  }

  const etudiantsRaw = data?.results ?? []
  const etudiants = etudiantsRaw.filter(e => {
    if (filterNiveau && e.niveau_actuel !== filterNiveau) return false
    if (filterFiliere && e.filiere_code !== filterFiliere) return false
    return true
  })

  const filieresList = filieres ?? []
  const filieresCodes = [...new Set(filieresList.map(f => f.code))]

  // Stats agrégées (vue globale Scolarité)
  const totalEtudiants = etudiantsRaw.length
  const nbInscrits = etudiantsRaw.filter(e => e.situation === 'ACTIF').length
  const nbSuspendus = etudiantsRaw.filter(e => e.situation === 'SUSPENDU' || e.situation === 'EXCLU').length
  const parNiveau = NIVEAUX.reduce<Record<string, number>>((acc, n) => {
    acc[n] = etudiantsRaw.filter(e => e.niveau_actuel === n).length
    return acc
  }, {})
  const parFiliere = filieresCodes.map(code => ({
    code,
    nb: etudiantsRaw.filter(e => e.filiere_code === code).length,
  })).filter(x => x.nb > 0).sort((a, b) => b.nb - a.nb)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <GraduationCap size={22} className="text-blue-600" />
            Étudiants
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {user?.campus?.nom} — {data?.count ?? 0} étudiant(s)
          </p>
        </div>
        <div className="flex gap-2">
          {((data?.count ?? 0) > 0) && (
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
                <Download size={13} /> PDF
              </button>
            </div>
          )}
          <button
            onClick={() => setModalCreate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
          >
            <UserPlus size={16} /> Nouvel étudiant
          </button>
        </div>
      </div>

      {/* Vue globale Scolarité — KPIs étudiants */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="bg-blue-50 border border-blue-100 rounded-lg p-3">
          <p className="text-xs text-gray-600">Étudiants</p>
          <p className="text-2xl font-bold text-blue-700">{totalEtudiants}</p>
        </div>
        <div className="bg-green-50 border border-green-100 rounded-lg p-3">
          <p className="text-xs text-gray-600">Inscrits actifs</p>
          <p className="text-2xl font-bold text-green-700">{nbInscrits}</p>
        </div>
        <div className={`${nbSuspendus > 0 ? 'bg-red-50 border-red-100' : 'bg-gray-50 border-gray-100'} border rounded-lg p-3`}>
          <p className="text-xs text-gray-600">Suspendus / exclus</p>
          <p className={`text-2xl font-bold ${nbSuspendus > 0 ? 'text-red-700' : 'text-gray-400'}`}>{nbSuspendus}</p>
        </div>
        {NIVEAUX.filter(n => (parNiveau[n] ?? 0) > 0).map(n => (
          <div key={n} className="bg-white border border-gray-200 rounded-lg p-3">
            <p className="text-xs text-gray-600">{n}</p>
            <p className="text-2xl font-bold text-gray-800">{parNiveau[n]}</p>
          </div>
        ))}
      </div>

      {parFiliere.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-sm font-semibold text-gray-700 mb-3">Effectifs par filière</p>
          <div className="flex flex-wrap gap-2">
            {parFiliere.map(p => (
              <button
                type="button"
                key={p.code}
                onClick={() => setFilterFiliere(filterFiliere === p.code ? '' : p.code)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filterFiliere === p.code
                    ? 'bg-blue-600 text-white'
                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                }`}>
                {p.code} <span className="ml-1 opacity-70">· {p.nb}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filtres */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text" placeholder="Nom, matricule, email..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-56"
          />
        </div>
        <select value={filterFiliere} onChange={e => setFilterFiliere(e.target.value)}
          aria-label="Filtrer par filière"
          title="Filtrer par filière"
          className="py-2 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Toutes filières</option>
          {filieresCodes.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={filterNiveau} onChange={e => setFilterNiveau(e.target.value)}
          aria-label="Filtrer par niveau"
          title="Filtrer par niveau"
          className="py-2 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Tous niveaux</option>
          {NIVEAUX.map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-400">Chargement...</div>
        ) : etudiants.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <GraduationCap size={40} className="mx-auto mb-3 opacity-30" />
            <p>Aucun étudiant trouvé</p>
            <button onClick={() => setModalCreate(true)} className="mt-2 text-blue-600 text-sm hover:underline">
              Créer le premier étudiant
            </button>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Matricule', 'Nom complet', 'Filière', 'Niveau', 'Situation', 'Contact', 'Statut', 'Action'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {etudiants.map(e => {
                const u = e.utilisateur
                return (
                  <tr key={e.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-blue-600 font-semibold">{u.matricule}</td>
                    <td className="px-4 py-3 text-gray-800 font-medium">{u.full_name}</td>
                    <td className="px-4 py-3">
                      <Badge variant="blue">{e.filiere_code}</Badge>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{e.niveau_actuel}</td>
                    <td className="px-4 py-3">
                      <Badge variant={e.situation === 'ACTIF' ? 'green' : e.situation === 'EXCLU' ? 'red' : 'orange'}>
                        {e.situation_display}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 space-y-0.5">
                      <div className="flex items-center gap-1"><Mail size={11} />{u.email}</div>
                      {u.telephone && <div className="flex items-center gap-1"><Phone size={11} />{u.telephone}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.est_actif ? 'green' : 'red'}>
                        {u.est_actif ? 'Actif' : 'Inactif'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleActive.mutate(u.id)}
                        disabled={toggleActive.isPending}
                        className={`flex items-center gap-1 text-xs px-2 py-1 rounded-lg border transition-colors disabled:opacity-50 ${
                          u.est_actif
                            ? 'text-red-600 border-red-200 hover:bg-red-50'
                            : 'text-green-600 border-green-200 hover:bg-green-50'
                        }`}
                      >
                        <Power size={11} />
                        {u.est_actif ? 'Désactiver' : 'Activer'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modalCreate} onClose={() => setModalCreate(false)} title="Nouvel étudiant" size="lg">
        <FormEtudiant
          onClose={() => setModalCreate(false)}
          onSuccess={() => qc.invalidateQueries({ queryKey: ['etudiants-campus'] })}
          campusId={user?.campus?.id ?? ''}
          filieres={filieresList}
        />
      </Modal>
    </div>
  )
}
