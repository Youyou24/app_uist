/**
 * Utilisateurs DG - Vue globale multi-campus
 * Tous les utilisateurs (hors Super Admin) avec filtres dynamiques
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Users, Search, RefreshCw, UserPlus, Download, Pencil, Trash2 } from 'lucide-react'
import api from '@/lib/axios'
import { useAuthStore } from '@/stores/authStore'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select } from '@/components/ui/FormField'
import toast from 'react-hot-toast'

interface Utilisateur {
  id: string
  matricule: string
  full_name: string
  first_name: string
  last_name: string
  email: string
  telephone: string
  sexe: string
  date_naissance: string | null
  nationalite: string
  role: string
  role_display: string
  campus: string | null
  campus_nom: string | null
  campus_code: string | null
  est_actif: boolean
  email_verifie: boolean
  date_creation: string
  derniere_connexion: string | null
}

interface PaginatedResponse {
  results: Utilisateur[]
  count: number
  next: string | null
  previous: string | null
}

interface Campus {
  id: string
  code: string
  nom: string
}

const ROLES = [
  { value: '', label: 'Tous les rôles' },
  { value: 'DG', label: 'Directeur Général' },
  { value: 'DIRECTEUR', label: 'Directeur' },
  { value: 'SCOLARITE', label: 'Scolarité' },
  { value: 'COMPTABILITE', label: 'Comptabilité' },
  { value: 'COMMUNICATION', label: 'Communication' },
  { value: 'RH', label: 'Ressources Humaines' },
  { value: 'ENSEIGNANT', label: 'Enseignant' },
  { value: 'ETUDIANT', label: 'Étudiant' },
  { value: 'PARENT', label: 'Parent/Tuteur' },
]

const ROLE_COLORS: Record<string, string> = {
  DG: 'bg-purple-100 text-purple-700',
  DIRECTEUR: 'bg-blue-100 text-blue-700',
  SCOLARITE: 'bg-cyan-100 text-cyan-700',
  COMPTABILITE: 'bg-yellow-100 text-yellow-700',
  COMMUNICATION: 'bg-pink-100 text-pink-700',
  RH: 'bg-orange-100 text-orange-700',
  ENSEIGNANT: 'bg-green-100 text-green-700',
  ETUDIANT: 'bg-indigo-100 text-indigo-700',
  PARENT: 'bg-gray-100 text-gray-700',
}

function formatDate(d: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function FormUtilisateur({
  onClose, onSuccess, campusList, userRole, defaultCampusId
}: {
  onClose: () => void
  onSuccess: () => void
  campusList: Campus[]
  userRole: string
  defaultCampusId: string | null
}) {
  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '', telephone: '',
    sexe: 'M', date_naissance: '', nationalite: 'Ivoirienne',
    role: userRole === 'DG'
      ? 'DIRECTEUR'
      : userRole === 'DIRECTEUR' ? 'SCOLARITE' : 'SCOLARITE',
    campus: defaultCampusId || '',
    password: '', password_confirm: ''
  })

  const mutation = useMutation({
    mutationFn: () => api.post('/auth/users/', {
      ...form,
      username: form.email,
      date_naissance: form.date_naissance || null,
      campus: form.campus || null,
    }),
    onSuccess: () => { toast.success('Utilisateur créé'); onSuccess(); onClose() },
    onError: (e: any) => {
      const d = e.response?.data ?? {}
      toast.error(String(Object.values(d).flat()[0] ?? 'Erreur lors de la création'))
    },
  })

  const f = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }))

  // DG peut créer tous les rôles SAUF Étudiant, Parent, DG et Super Admin.
  // Directeur Académique : uniquement Scolarité, Comptabilité, Enseignant (de son campus).
  const allowedRoles = userRole === 'DG'
    ? [
        { value: 'DIRECTEUR', label: 'Directeur Académique' },
        { value: 'ENSEIGNANT', label: 'Enseignant' },
        { value: 'SCOLARITE', label: 'Scolarité' },
        { value: 'COMPTABILITE', label: 'Comptabilité' },
        { value: 'COMMUNICATION', label: 'Communication' },
        { value: 'RH', label: 'Ressources Humaines' },
      ]
    : userRole === 'DIRECTEUR'
      ? [
          { value: 'SCOLARITE', label: 'Scolarité' },
          { value: 'COMPTABILITE', label: 'Comptabilité' },
          { value: 'ENSEIGNANT', label: 'Enseignant' },
        ]
      : ROLES.filter(r => ['SCOLARITE', 'COMPTABILITE', 'COMMUNICATION', 'RH', 'ENSEIGNANT'].includes(r.value))

  const campusOptions = campusList.map(c => ({ value: c.id, label: `${c.code} — ${c.nom}` }))

  // DG peut différer l'attribution du campus uniquement pour un DIRECTEUR (« directement ou non »).
  // Pour tous les autres rôles le campus reste obligatoire.
  const campusRequired = !(userRole === 'DG' && form.role === 'DIRECTEUR')

  return (
    <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Nom" required>
          <Input value={form.last_name} onChange={f('last_name')} placeholder="Nom" />
        </FormField>
        <FormField label="Prénom(s)" required>
          <Input value={form.first_name} onChange={f('first_name')} placeholder="Prénoms" />
        </FormField>
      </div>
      <FormField label="Email" required>
        <Input type="email" value={form.email} onChange={f('email')} placeholder="email@uist.ci" />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Téléphone">
          <Input value={form.telephone} onChange={f('telephone')} />
        </FormField>
        <FormField label="Sexe">
          <Select value={form.sexe} onChange={f('sexe')} options={[{value:'M',label:'Masculin'},{value:'F',label:'Féminin'}]} />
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
        <FormField label="Rôle" required>
          <Select value={form.role} onChange={f('role')} options={allowedRoles} />
        </FormField>
        <FormField
          label={campusRequired ? 'Campus' : 'Campus (facultatif)'}
          required={campusRequired}
          hint={!campusRequired ? "Vous pourrez attribuer ce Directeur à un campus plus tard." : undefined}>
          <Select
            value={form.campus}
            onChange={f('campus')}
            options={campusOptions}
            placeholder={campusRequired ? 'Sélectionner...' : 'À attribuer plus tard'}
            disabled={userRole !== 'DG'} // Directeur ne peut créer que dans son propre campus
          />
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
      {form.password_confirm && form.password !== form.password_confirm && (
        <p className="text-xs text-red-600 -mt-2">Les mots de passe ne correspondent pas.</p>
      )}
      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onClose} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={
            !form.first_name || !form.last_name || !form.email ||
            !form.password || !form.password_confirm ||
            form.password !== form.password_confirm ||
            (campusRequired && !form.campus) ||
            mutation.isPending
          }
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {mutation.isPending ? 'Création...' : 'Créer l\'utilisateur'}
        </button>
      </div>
    </div>
  )
}

export default function UtilisateursDG() {
  const qc = useQueryClient()
  const { user } = useAuthStore()
  const [search, setSearch] = useState('')
  const [filterRole, setFilterRole] = useState('')
  const [filterCampus, setFilterCampus] = useState('')
  const [filterActif, setFilterActif] = useState('')
  const [selected, setSelected] = useState<Utilisateur | null>(null)
  const [modalCreate, setModalCreate] = useState(false)

  const params: Record<string, string> = {}
  if (search) params.search = search
  if (filterRole) params.role = filterRole
  if (filterCampus) params.campus = filterCampus
  if (filterActif !== '') params.est_actif = filterActif

  const { data, isLoading, refetch, isFetching } = useQuery<PaginatedResponse>({
    queryKey: ['dg-utilisateurs', params],
    queryFn: () => api.get('/auth/users/', { params }).then(r => r.data),
  })

  const { data: campusList } = useQuery<Campus[]>({
    queryKey: ['campus-list'],
    queryFn: () => api.get('/core/campus/').then(r => r.data.results),
  })

  const [isExporting, setIsExporting] = useState(false)

  const handleExport = async (format: 'csv' | 'pdf') => {
    setIsExporting(true)
    try {
      const exportParams = { ...params, limit: 5000 }
      const res = await api.get('/auth/users/', { params: exportParams })
      const dataToExport = res.data.results

      const columns = [
        { header: 'Matricule', key: 'matricule' },
        { header: 'Nom complet', key: 'full_name' },
        { header: 'Email', key: 'email' },
        { header: 'Rôle', key: 'role_display' },
        { header: 'Campus', key: (r: any) => r.campus_nom || 'Multi-campus' },
        { header: 'Statut', key: (r: any) => r.est_actif ? 'Actif' : 'Inactif' },
        { header: 'Téléphone', key: 'telephone' }
      ]

      if (format === 'csv') {
        const { exportToCSV } = await import('@/lib/exportUtils')
        exportToCSV(dataToExport, columns, 'Utilisateurs')
      } else {
        const { exportTableToPDF } = await import('@/lib/exportUtils')
        exportTableToPDF(dataToExport, columns, 'Liste des Utilisateurs', 'Utilisateurs')
      }
    } catch (e) {
      toast.error('Erreur lors de l\'export')
    } finally {
      setIsExporting(false)
    }
  }

  const utilisateurs = data?.results ?? []
  const total = data?.count ?? 0

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Users size={22} className="text-blue-600" />
            Utilisateurs
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {user?.role === 'DG' ? 'Vue globale multi-campus' : `Campus: ${user?.campus?.nom}`} — {total} utilisateur(s)
          </p>
        </div>
        <div className="flex gap-2">
          {total > 0 && (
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
            <UserPlus size={16} /> Créer utilisateur
          </button>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label="Rafraîchir la liste des utilisateurs"
            title="Rafraîchir la liste"
            className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Recherche */}
          <div className="relative md:col-span-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Nom, email, matricule..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Rôle */}
          <select
            value={filterRole}
            onChange={e => setFilterRole(e.target.value)}
            aria-label="Filtrer par rôle"
            title="Filtrer par rôle"
            className="py-2 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>

          {/* Campus */}
          <select
            value={filterCampus}
            onChange={e => setFilterCampus(e.target.value)}
            aria-label="Filtrer par campus"
            title="Filtrer par campus"
            className="py-2 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Tous les campus</option>
            <option value="null">Sans campus (DG/Global)</option>
            {(campusList ?? []).map(c => (
              <option key={c.id} value={c.id}>{c.code} — {c.nom}</option>
            ))}
          </select>

          {/* Statut */}
          <select
            value={filterActif}
            onChange={e => setFilterActif(e.target.value)}
            aria-label="Filtrer par statut du compte"
            title="Filtrer par statut du compte"
            className="py-2 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Tous les statuts</option>
            <option value="true">Actifs</option>
            <option value="false">Inactifs</option>
          </select>
        </div>
      </div>

      {/* Tableau */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Matricule', 'Nom complet', 'Email', 'Rôle', 'Campus', 'Statut', 'Dernière connexion'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-gray-400">
                    Chargement...
                  </td>
                </tr>
              ) : utilisateurs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-gray-400">
                    <Users size={32} className="mx-auto mb-2 opacity-30" />
                    Aucun utilisateur trouvé
                  </td>
                </tr>
              ) : (
                utilisateurs.map(u => (
                  <tr
                    key={u.id}
                    onClick={() => setSelected(u)}
                    className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-blue-600 font-semibold">
                      {u.matricule}
                    </td>
                    <td className="px-4 py-3 text-gray-800 font-medium">{u.full_name}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[u.role] ?? 'bg-gray-100 text-gray-600'}`}>
                        {u.role_display}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {u.campus_code ? (
                        <span className="font-mono text-blue-600">{u.campus_code}</span>
                      ) : (
                        <span className="text-gray-400 italic">Multi-campus</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${u.est_actif ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                        {u.est_actif ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">
                      {formatDate(u.derniere_connexion)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {total > 0 && (
          <div className="px-4 py-3 border-t border-gray-100 text-xs text-gray-400">
            {utilisateurs.length} / {total} utilisateur(s) affiché(s)
          </div>
        )}
      </div>

      {/* Panneau détail */}
      {selected && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-end" onClick={() => setSelected(null)}>
          <div
            className="w-full max-w-md h-full bg-white shadow-xl overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-bold text-gray-800 text-lg">Détail utilisateur</h2>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
            </div>
            <div className="p-6 space-y-4">
              {/* Avatar + nom */}
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xl">
                  {selected.first_name?.[0]}{selected.last_name?.[0]}
                </div>
                <div>
                  <p className="font-bold text-gray-800 text-lg">{selected.full_name}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[selected.role] ?? 'bg-gray-100 text-gray-600'}`}>
                    {selected.role_display}
                  </span>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <Row label="Matricule" value={<span className="font-mono text-blue-600">{selected.matricule}</span>} />
                <Row label="Email" value={selected.email} />
                <Row label="Téléphone" value={selected.telephone || '—'} />
                <Row label="Sexe" value={selected.sexe || '—'} />
                <Row label="Date de naissance" value={formatDate(selected.date_naissance)} />
                <Row label="Nationalité" value={selected.nationalite || '—'} />
                <Row label="Campus" value={selected.campus_nom ?? 'Non attribué'} />
                <Row label="Email vérifié" value={selected.email_verifie ? 'Oui' : 'Non'} />
                <Row label="Compte" value={
                  <span className={`px-2 py-0.5 rounded-full text-xs ${selected.est_actif ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                    {selected.est_actif ? 'Actif' : 'Inactif'}
                  </span>
                } />
                <Row label="Créé le" value={formatDate(selected.date_creation)} />
                <Row label="Dernière connexion" value={formatDate(selected.derniere_connexion)} />
              </div>

              {user?.role === 'DG' && selected.role === 'DIRECTEUR' && (
                <AssignCampusBlock
                  userId={selected.id}
                  currentCampusId={selected.campus}
                  campusList={campusList ?? []}
                  onAssigned={(c) => {
                    setSelected({
                      ...selected,
                      campus: c?.id ?? null,
                      campus_nom: c?.nom ?? null,
                      campus_code: c?.code ?? null,
                    })
                    qc.invalidateQueries({ queryKey: ['dg-utilisateurs'] })
                  }}
                />
              )}

              {canManage(user?.role, selected) && selected.id !== user?.id && (
                <UserActionsBlock
                  utilisateur={selected}
                  onEdited={(updated) => {
                    setSelected({ ...selected, ...updated })
                    qc.invalidateQueries({ queryKey: ['dg-utilisateurs'] })
                  }}
                  onDeleted={() => {
                    setSelected(null)
                    qc.invalidateQueries({ queryKey: ['dg-utilisateurs'] })
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal création */}
      <Modal open={modalCreate} onClose={() => setModalCreate(false)} title="Créer un utilisateur" size="lg">
        <FormUtilisateur
          onClose={() => setModalCreate(false)}
          onSuccess={() => qc.invalidateQueries({ queryKey: ['dg-utilisateurs'] })}
          campusList={campusList ?? []}
          userRole={user?.role ?? 'DIRECTEUR'}
          defaultCampusId={user?.campus?.id ?? null}
        />
      </Modal>
    </div>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between items-start gap-2 py-2 border-b border-gray-50">
      <span className="text-gray-500 shrink-0">{label}</span>
      <span className="text-gray-800 text-right">{value}</span>
    </div>
  )
}

function AssignCampusBlock({
  userId, currentCampusId, campusList, onAssigned,
}: {
  userId: string
  currentCampusId: string | null
  campusList: Campus[]
  onAssigned: (campus: Campus | null) => void
}) {
  const [selectedCampusId, setSelectedCampusId] = useState<string>(currentCampusId ?? '')

  const mutation = useMutation({
    mutationFn: (campusId: string | null) =>
      api.patch(`/auth/users/${userId}/assign-campus/`, { campus_id: campusId }),
    onSuccess: () => {
      const c = campusList.find(x => x.id === selectedCampusId) ?? null
      toast.success(c ? `Campus ${c.code} attribué` : 'Campus retiré')
      onAssigned(c)
    },
    onError: (e: { response?: { data?: { error?: string } } }) =>
      toast.error(e.response?.data?.error ?? "Impossible d'attribuer le campus"),
  })

  return (
    <div className="mt-5 pt-4 border-t border-gray-100">
      <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
        Attribution du campus
      </p>
      <p className="text-xs text-gray-500 mb-3">
        En tant que DG, vous pouvez attribuer (ou retirer) un campus à ce Directeur Académique.
      </p>
      <div className="flex gap-2">
        <select
          value={selectedCampusId}
          onChange={e => setSelectedCampusId(e.target.value)}
          title="Campus à attribuer au Directeur"
          aria-label="Campus à attribuer au Directeur"
          className="flex-1 py-2 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">— Non attribué —</option>
          {campusList.map(c => (
            <option key={c.id} value={c.id}>{c.code} — {c.nom}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => mutation.mutate(selectedCampusId || null)}
          disabled={mutation.isPending || selectedCampusId === (currentCampusId ?? '')}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {mutation.isPending ? '…' : 'Appliquer'}
        </button>
      </div>
    </div>
  )
}

function canManage(actorRole: string | undefined, target: Utilisateur): boolean {
  if (actorRole === 'DG') {
    return !['SUPER_ADMIN', 'DG', 'ETUDIANT', 'PARENT'].includes(target.role)
  }
  if (actorRole === 'DIRECTEUR') {
    return ['SCOLARITE', 'COMPTABILITE', 'ENSEIGNANT'].includes(target.role)
  }
  return false
}

function UserActionsBlock({
  utilisateur, onEdited, onDeleted,
}: {
  utilisateur: Utilisateur
  onEdited: (patch: Partial<Utilisateur>) => void
  onDeleted: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/auth/users/${utilisateur.id}/`),
    onSuccess: () => { toast.success('Utilisateur supprimé'); onDeleted() },
    onError: (e: { response?: { data?: { detail?: string } } }) =>
      toast.error(e.response?.data?.detail ?? 'Suppression impossible'),
  })

  return (
    <div className="mt-5 pt-4 border-t border-gray-100">
      <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3">
        Actions
      </p>
      <div className="flex gap-2">
        <button type="button"
          onClick={() => setEditing(true)}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50">
          <Pencil size={14} /> Modifier
        </button>
        <button type="button"
          onClick={() => setConfirmDelete(true)}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 border border-red-200 text-red-600 rounded-lg text-sm hover:bg-red-50">
          <Trash2 size={14} /> Supprimer
        </button>
      </div>

      {editing && (
        <Modal open onClose={() => setEditing(false)} title={`Modifier — ${utilisateur.full_name}`} size="md">
          <FormEditUtilisateur
            initial={utilisateur}
            onClose={() => setEditing(false)}
            onSuccess={(patch) => { onEdited(patch); setEditing(false) }}
          />
        </Modal>
      )}

      {confirmDelete && (
        <Modal open onClose={() => setConfirmDelete(false)} title="Confirmer la suppression" size="md">
          <div className="space-y-4">
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
              <p className="font-medium">Supprimer définitivement {utilisateur.full_name} ?</p>
              <p className="mt-1 text-red-700">
                L'opération est irréversible. Elle peut échouer si l'utilisateur a un historique
                (notes, paiements…). Dans ce cas, désactivez plutôt le compte.
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmDelete(false)}
                className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
                Annuler
              </button>
              <button type="button"
                onClick={() => deleteMutation.mutate()}
                disabled={deleteMutation.isPending}
                className="flex-1 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50">
                {deleteMutation.isPending ? 'Suppression…' : 'Supprimer'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function FormEditUtilisateur({
  initial, onClose, onSuccess,
}: {
  initial: Utilisateur
  onClose: () => void
  onSuccess: (patch: Partial<Utilisateur>) => void
}) {
  const [form, setForm] = useState({
    first_name: initial.first_name ?? '',
    last_name: initial.last_name ?? '',
    telephone: initial.telephone ?? '',
    sexe: initial.sexe ?? 'M',
    date_naissance: initial.date_naissance ?? '',
    nationalite: initial.nationalite ?? '',
    est_actif: initial.est_actif,
  })

  const mutation = useMutation({
    mutationFn: () => api.patch(`/auth/users/${initial.id}/`, {
      ...form,
      date_naissance: form.date_naissance || null,
    }),
    onSuccess: (r: { data: Utilisateur }) => {
      toast.success('Utilisateur mis à jour')
      onSuccess(r.data)
    },
    onError: (e: { response?: { data?: Record<string, string[] | string> } }) => {
      const raw = e.response?.data
      const msg = raw && typeof raw === 'object'
        ? String(Object.values(raw).flat()[0] ?? 'Erreur')
        : 'Erreur'
      toast.error(msg)
    },
  })

  const f = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }))

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Nom" required>
          <Input value={form.last_name} onChange={f('last_name')} />
        </FormField>
        <FormField label="Prénom(s)" required>
          <Input value={form.first_name} onChange={f('first_name')} />
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Téléphone">
          <Input value={form.telephone} onChange={f('telephone')} />
        </FormField>
        <FormField label="Sexe">
          <Select value={form.sexe} onChange={f('sexe')}
            options={[{ value: 'M', label: 'Masculin' }, { value: 'F', label: 'Féminin' }]} />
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
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={form.est_actif}
          onChange={e => setForm(p => ({ ...p, est_actif: e.target.checked }))}
          className="rounded border-gray-300 text-blue-600" />
        Compte actif
      </label>
      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onClose}
          className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
        <button type="button" onClick={() => mutation.mutate()}
          disabled={!form.first_name || !form.last_name || mutation.isPending}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
          {mutation.isPending ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </div>
  )
}
