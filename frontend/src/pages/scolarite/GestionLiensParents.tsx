/**
 * Gestion Liens Parents-Étudiants — Scolarité
 *
 * Workflow:
 * 1. Scolarité recherche un étudiant (matricule/nom)
 * 2. Scolarité recherche un parent (matricule/nom)
 * 3. Scolarité crée le lien avec le type de relation
 * 4. Le parent peut alors voir les notes/EDT/bulletins de l'étudiant
 *
 * Qui assigne: SCOLARITE (et DIRECTEUR pour son campus)
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Users, Search, Plus, Trash2, Link, UserCheck, GraduationCap, UserPlus } from 'lucide-react'
import api from '@/lib/axios'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { Badge } from '@/components/ui/Badge'
import { ErrorState, parseApiError } from '@/components/ui/ErrorState'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'
import toast from 'react-hot-toast'

interface LienParent {
  id: string
  parent: string
  parent_nom: string
  etudiant: string
  etudiant_utilisateur_id: string
  etudiant_nom: string
  etudiant_matricule: string
  filiere_code: string
  filiere_nom: string
  niveau_actuel: string
  situation_display: string
  relation: string
  relation_display: string
  contact: string
  est_actif: boolean
  date_creation: string
}

interface UserResult {
  id: string
  matricule: string
  full_name: string
  role: string
  campus_nom: string | null
}

interface EtudiantResult {
  id: string           // EtudiantProfile ID
  utilisateur: { id: string; matricule: string; full_name: string }
  filiere_code: string
  filiere_nom: string
  niveau_actuel: string
  situation_display: string
}

const RELATIONS = [
  { value: 'PERE', label: 'Père' },
  { value: 'MERE', label: 'Mère' },
  { value: 'TUTEUR', label: 'Tuteur légal' },
  { value: 'AUTRE', label: 'Autre' },
]

export default function GestionLiensParents() {
  const qc = useQueryClient()
  const [modalOpen, setModalOpen] = useState(false)
  const [searchLiens, setSearchLiens] = useState('')

  // Formulaire de création
  const [searchParent, setSearchParent] = useState('')
  const [searchEtudiant, setSearchEtudiant] = useState('')
  const [parentSelectionne, setParentSelectionne] = useState<UserResult | null>(null)
  const [etudiantSelectionne, setEtudiantSelectionne] = useState<EtudiantResult | null>(null)
  const [relation, setRelation] = useState('PERE')
  const [contact, setContact] = useState('')
  const [modalNouveauParent, setModalNouveauParent] = useState(false)

  // ── Liste des liens existants ──────────────────────────────────────────
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['liens-parents', searchLiens],
    queryFn: async () => {
      const r = await api.get('/auth/liens-parents/', {
        params: searchLiens ? { search: searchLiens } : {},
      })
      return (r.data as { results: LienParent[] }).results ?? []
    },
  })

  // ── Recherche parents (rôle PARENT) ───────────────────────────────────
  const { data: parentsResults } = useQuery({
    queryKey: ['search-parents', searchParent],
    queryFn: async () => {
      if (searchParent.length < 3) return []
      const r = await api.get('/auth/users/', { params: { role: 'PARENT', search: searchParent } })
      return (r.data as { results: UserResult[] }).results ?? []
    },
    enabled: searchParent.length >= 3,
  })

  // ── Recherche étudiants ────────────────────────────────────────────────
  const { data: etudiantsResults } = useQuery({
    queryKey: ['search-etudiants', searchEtudiant],
    queryFn: async () => {
      if (searchEtudiant.length < 3) return []
      const r = await api.get('/auth/etudiants/search/', { params: { q: searchEtudiant } })
      return (r.data as EtudiantResult[]) ?? []
    },
    enabled: searchEtudiant.length >= 3,
  })

  // ── Créer lien ─────────────────────────────────────────────────────────
  const creerLien = useMutation({
    mutationFn: () => api.post('/auth/liens-parents/', {
      parent: parentSelectionne!.id,
      etudiant: etudiantSelectionne!.id,
      relation,
      contact,
      est_actif: true,
    }),
    onSuccess: () => {
      toast.success(`Lien créé : ${parentSelectionne!.full_name} → ${etudiantSelectionne!.utilisateur.full_name}`)
      qc.invalidateQueries({ queryKey: ['liens-parents'] })
      setModalOpen(false)
      resetForm()
    },
    onError: (e) => {
      const { message } = parseApiError(e)
      toast.error(message || 'Erreur lors de la création du lien')
    },
  })

  // ── Supprimer lien ─────────────────────────────────────────────────────
  const supprimerLien = useMutation({
    mutationFn: (id: string) => api.delete(`/auth/liens-parents/${id}/`),
    onSuccess: () => {
      toast.success('Lien supprimé')
      qc.invalidateQueries({ queryKey: ['liens-parents'] })
    },
    onError: () => toast.error('Erreur lors de la suppression'),
  })

  const resetForm = () => {
    setSearchParent('')
    setSearchEtudiant('')
    setParentSelectionne(null)
    setEtudiantSelectionne(null)
    setRelation('PERE')
    setContact('')
  }

  const liens = data ?? []

  if (isError) {
    const { code, message } = parseApiError(error)
    return <ErrorState code={code} message={message} onRetry={refetch} />
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Link size={22} className="text-blue-600" />
            Liens Parents-Étudiants
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Assignez un parent à un étudiant pour lui donner accès au suivi scolaire
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setModalOpen(true) }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          <Plus size={16} /> Nouveau lien
        </button>
      </div>

      {/* Info workflow */}
      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
        <strong>Workflow :</strong> Scolarité crée le lien Parent → Étudiant.
        Le parent peut ensuite consulter les notes, l'EDT, les bulletins et les finances de son enfant.
      </div>

      {/* Recherche */}
      <div className="relative max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Rechercher par nom, matricule..."
          value={searchLiens}
          onChange={e => setSearchLiens(e.target.value)}
          className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Liste */}
      {isLoading ? (
        <LoadingState rows={4} message="Chargement des liens..." />
      ) : liens.length === 0 ? (
        <EmptyState
          variant="users"
          title="Aucun lien parent-étudiant"
          description="Créez le premier lien pour permettre à un parent de suivre son enfant."
          action={
            <button onClick={() => { resetForm(); setModalOpen(true) }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
              Créer un lien
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Parent</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Relation</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Étudiant</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Filière / Niveau</th>
                <th className="px-4 py-3 text-left text-gray-600 font-medium">Statut</th>
                <th className="px-4 py-3 text-center text-gray-600 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {liens.map(lien => (
                <tr key={lien.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold text-xs">
                        {lien.parent_nom[0]}
                      </div>
                      <span className="font-medium text-gray-800">{lien.parent_nom}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="blue">{lien.relation_display}</Badge>
                    {lien.contact && (
                      <p className="text-[11px] text-gray-500 font-mono mt-0.5">{lien.contact}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-gray-800">{lien.etudiant_nom}</p>
                      <p className="font-mono text-xs text-blue-600">{lien.etudiant_matricule}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600 text-xs">
                    <p>{lien.filiere_code} — {lien.filiere_nom}</p>
                    <p className="text-gray-400">{lien.niveau_actuel}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={lien.est_actif ? 'green' : 'red'}>
                      {lien.est_actif ? 'Actif' : 'Inactif'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => {
                        if (confirm(`Supprimer le lien ${lien.parent_nom} → ${lien.etudiant_nom} ?`))
                          supprimerLien.mutate(lien.id)
                      }}
                      className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded"
                      title="Supprimer le lien"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal création lien */}
      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); resetForm() }}
        title="Assigner un parent à un étudiant"
      >
        <div className="space-y-5">

          {/* Étape 1 — Sélectionner le parent */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                <Users size={15} className="text-purple-500" /> 1. Sélectionner le parent
              </p>
              <button type="button" onClick={() => setModalNouveauParent(true)}
                className="flex items-center gap-1 text-xs text-purple-600 hover:text-purple-700 px-2 py-1 border border-purple-200 rounded-lg hover:bg-purple-50">
                <UserPlus size={12} /> Nouveau parent
              </button>
            </div>
            <input
              type="text"
              placeholder="Rechercher par nom ou matricule (min. 3 caractères)..."
              value={searchParent}
              onChange={e => { setSearchParent(e.target.value); setParentSelectionne(null) }}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {parentsResults && parentsResults.length > 0 && !parentSelectionne && (
              <div className="mt-1 border border-gray-200 rounded-lg overflow-hidden max-h-40 overflow-y-auto">
                {parentsResults.map(p => (
                  <button key={p.id} onClick={() => { setParentSelectionne(p); setSearchParent(p.full_name) }}
                    className="w-full flex items-center gap-3 px-3 py-2 hover:bg-blue-50 text-left border-b border-gray-100 last:border-0">
                    <div className="w-7 h-7 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 text-xs font-bold shrink-0">
                      {p.full_name[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">{p.full_name}</p>
                      <p className="text-xs text-gray-500 font-mono">{p.matricule}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {parentSelectionne && (
              <div className="mt-2 flex items-center gap-2 p-2 bg-purple-50 border border-purple-200 rounded-lg">
                <UserCheck size={16} className="text-purple-600" />
                <span className="text-sm font-medium text-purple-700">{parentSelectionne.full_name}</span>
                <span className="text-xs text-purple-500 font-mono">{parentSelectionne.matricule}</span>
                <button onClick={() => { setParentSelectionne(null); setSearchParent('') }}
                  className="ml-auto text-xs text-purple-400 hover:text-purple-600">✕</button>
              </div>
            )}
          </div>

          {/* Étape 2 — Sélectionner l'étudiant */}
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
              <GraduationCap size={15} className="text-blue-500" /> 2. Sélectionner l'étudiant
            </p>
            <input
              type="text"
              placeholder="Rechercher par nom ou matricule (min. 3 caractères)..."
              value={searchEtudiant}
              onChange={e => { setSearchEtudiant(e.target.value); setEtudiantSelectionne(null) }}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {etudiantsResults && etudiantsResults.length > 0 && !etudiantSelectionne && (
              <div className="mt-1 border border-gray-200 rounded-lg overflow-hidden max-h-40 overflow-y-auto">
                {etudiantsResults.map(e => (
                  <button key={e.id} onClick={() => { setEtudiantSelectionne(e); setSearchEtudiant(e.utilisateur.full_name) }}
                    className="w-full flex items-center gap-3 px-3 py-2 hover:bg-blue-50 text-left border-b border-gray-100 last:border-0">
                    <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-bold shrink-0">
                      {e.utilisateur.full_name[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">{e.utilisateur.full_name}</p>
                      <p className="text-xs text-gray-500">
                        <span className="font-mono">{e.utilisateur.matricule}</span>
                        {' · '}{e.filiere_code} {e.niveau_actuel}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {etudiantSelectionne && (
              <div className="mt-2 flex items-center gap-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                <UserCheck size={16} className="text-blue-600" />
                <span className="text-sm font-medium text-blue-700">{etudiantSelectionne.utilisateur.full_name}</span>
                <span className="text-xs text-blue-500 font-mono">{etudiantSelectionne.utilisateur.matricule}</span>
                <span className="text-xs text-blue-400">{etudiantSelectionne.filiere_code} · {etudiantSelectionne.niveau_actuel}</span>
                <button onClick={() => { setEtudiantSelectionne(null); setSearchEtudiant('') }}
                  className="ml-auto text-xs text-blue-400 hover:text-blue-600">✕</button>
              </div>
            )}
          </div>

          {/* Étape 3 — Type de relation */}
          <FormField label="3. Type de relation" required>
            <Select value={relation} options={RELATIONS.map(r => ({ value: r.value, label: r.label }))} onChange={e => setRelation(e.target.value)} />
          </FormField>

          {/* Étape 4 — Contact (téléphone) */}
          <FormField label="4. Contact (téléphone du parent pour cet étudiant)"
            hint="Facultatif — utile pour joindre le parent en cas d'urgence">
            <input type="tel" value={contact}
              onChange={e => setContact(e.target.value)}
              placeholder="+225 07 00 00 00 00"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </FormField>

          {/* Résumé avant validation */}
          {parentSelectionne && etudiantSelectionne && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
              <p className="font-medium mb-1">Récapitulatif du lien :</p>
              <p>
                <span className="font-semibold">{parentSelectionne.full_name}</span>
                {' '}({RELATIONS.find(r => r.value === relation)?.label}){' '}
                → <span className="font-semibold">{etudiantSelectionne.utilisateur.full_name}</span>
                {' '}({etudiantSelectionne.filiere_code} {etudiantSelectionne.niveau_actuel})
              </p>
            </div>
          )}

          <div className="flex gap-2 justify-end pt-2">
            <button type="button" onClick={() => { setModalOpen(false); resetForm() }}
              className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">
              Annuler
            </button>
            <button type="button"
              onClick={() => creerLien.mutate()}
              disabled={!parentSelectionne || !etudiantSelectionne || creerLien.isPending}
              className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <Link size={15} />
              {creerLien.isPending ? 'Création...' : 'Créer le lien'}
            </button>
          </div>
        </div>
      </Modal>

      {modalNouveauParent && (
        <Modal open onClose={() => setModalNouveauParent(false)} title="Créer un compte parent" size="md">
          <FormNouveauParent
            onClose={() => setModalNouveauParent(false)}
            onCreated={(parent) => {
              setParentSelectionne(parent)
              setSearchParent(parent.full_name)
              setModalNouveauParent(false)
              qc.invalidateQueries({ queryKey: ['search-parents'] })
            }}
          />
        </Modal>
      )}
    </div>
  )
}

// ─── Création d'un compte Parent ─────────────────────────────────────────────

function FormNouveauParent({
  onClose, onCreated,
}: {
  onClose: () => void
  onCreated: (parent: UserResult) => void
}) {
  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '', telephone: '',
    sexe: 'M', nationalite: 'Ivoirienne',
    password: '', password_confirm: '',
  })

  const mutation = useMutation({
    mutationFn: async () => {
      const payload: Record<string, unknown> = {
        first_name: form.first_name,
        last_name: form.last_name,
        telephone: form.telephone,
        sexe: form.sexe,
        nationalite: form.nationalite,
        role: 'PARENT',
        password: form.password,
        password_confirm: form.password_confirm,
      }
      // Email facultatif : auto-généré côté backend si vide
      if (form.email) {
        payload.email = form.email
        payload.username = form.email
      }
      const r = await api.post('/auth/users/', payload)
      return r.data as { id: string; matricule: string; full_name: string; role: string; campus: string | null }
    },
    onSuccess: (created) => {
      toast.success(`Parent créé — ${created.matricule}`)
      onCreated({
        id: created.id,
        matricule: created.matricule,
        full_name: created.full_name,
        role: created.role,
        campus_nom: null,
      })
    },
    onError: (e: { response?: { data?: Record<string, string | string[]> } }) => {
      const d = e.response?.data ?? {}
      toast.error(String(Object.values(d).flat()[0] ?? 'Erreur lors de la création'))
    },
  })

  const f = (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm(p => ({ ...p, [k]: e.target.value }))

  const mdpMismatch = !!form.password_confirm && form.password !== form.password_confirm
  const canSubmit = form.first_name && form.last_name && form.password
    && form.password === form.password_confirm

  return (
    <div className="space-y-3">
      <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg text-xs text-purple-700">
        Création d'un compte <strong>Parent / Tuteur</strong>. L'email est facultatif —
        un identifiant sera généré à partir du matricule si laissé vide.
      </div>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Nom" required>
          <Input value={form.last_name} onChange={f('last_name')} placeholder="KONÉ" />
        </FormField>
        <FormField label="Prénom(s)" required>
          <Input value={form.first_name} onChange={f('first_name')} placeholder="Aïcha" />
        </FormField>
      </div>

      <FormField label="Email" hint="Facultatif">
        <Input type="email" value={form.email} onChange={f('email')} placeholder="parent@email.ci" />
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Téléphone">
          <Input value={form.telephone} onChange={f('telephone')} placeholder="+225 07 00 00 00 00" />
        </FormField>
        <FormField label="Sexe">
          <Select value={form.sexe} onChange={f('sexe')}
            options={[{ value: 'M', label: 'Masculin' }, { value: 'F', label: 'Féminin' }]} />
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
      {mdpMismatch && (
        <p className="text-xs text-red-600 -mt-2">Les mots de passe ne correspondent pas.</p>
      )}

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onClose}
          className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          Annuler
        </button>
        <button type="button"
          onClick={() => mutation.mutate()}
          disabled={!canSubmit || mutation.isPending}
          className="flex-1 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
          {mutation.isPending ? 'Création…' : 'Créer le parent'}
        </button>
      </div>
    </div>
  )
}
