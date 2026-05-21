/**
 * Gestion Enseignants - Directeur
 * Le Directeur crée, modifie, désactive les comptes enseignants de son campus.
 * Documents requis pour enseignant université privée CI:
 * - CV, Photo identité, Diplôme (Licence min.), Pièce d'identité, Casier judiciaire
 * - Contrat de travail, Attestation employeur précédent (si applicable)
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { UserPlus, Pencil, Power, Search, GraduationCap, Phone, Mail, Download } from 'lucide-react'
import api from '@/lib/axios'
import { useAuthStore } from '@/stores/authStore'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { Badge } from '@/components/ui/Badge'
import { ErrorState, parseApiError } from '@/components/ui/ErrorState'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'
import { ProgressBar } from '@/components/ui/ProgressBar'
import toast from 'react-hot-toast'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Enseignant {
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
  est_actif: boolean
  date_creation: string
  // profil enseignant (via profile_enseignant)
  grade?: string
  specialite?: string
  diplome_max?: string
  type_contrat?: string
  heures_service_annuel?: number
}

interface EnseignantProfile {
  id: string
  utilisateur: Enseignant
  grade: string
  grade_display: string
  specialite: string
  diplome_max: string
  type_contrat: string
  contrat_display: string
  heures_service_annuel: number
  heures_effectuees: number
  date_prise_poste: string | null
}

const GRADES = [
  { value: 'ASSISTANT', label: 'Assistant' },
  { value: 'CHARGE', label: 'Chargé de Cours' },
  { value: 'MC', label: 'Maître de Conférences' },
  { value: 'PROFESSEUR', label: 'Professeur' },
  { value: 'VACATAIRE', label: 'Vacataire' },
  { value: 'PRO', label: 'Professionnel' },
]

const CONTRATS = [
  { value: 'PERMANENT', label: 'Permanent' },
  { value: 'CDD', label: 'CDD' },
  { value: 'VACATAIRE', label: 'Vacataire' },
]

const SEXES = [
  { value: 'M', label: 'Masculin' },
  { value: 'F', label: 'Féminin' },
]

// ─── Formulaire création/édition enseignant ───────────────────────────────────

function FormEnseignant({
  initial, onClose, onSuccess, campusId,
}: {
  initial?: EnseignantProfile
  onClose: () => void
  onSuccess: () => void
  campusId: string
}) {
  const isEdit = !!initial?.id
  const [form, setForm] = useState({
    // Identité
    first_name: initial?.utilisateur.first_name ?? '',
    last_name: initial?.utilisateur.last_name ?? '',
    email: initial?.utilisateur.email ?? '',
    telephone: initial?.utilisateur.telephone ?? '',
    sexe: initial?.utilisateur.sexe ?? 'M',
    date_naissance: initial?.utilisateur.date_naissance ?? '',
    nationalite: initial?.utilisateur.nationalite ?? 'Ivoirienne',
    adresse: '',
    // Profil enseignant
    grade: initial?.grade ?? 'ASSISTANT',
    specialite: initial?.specialite ?? '',
    diplome_max: initial?.diplome_max ?? '',
    type_contrat: initial?.type_contrat ?? 'PERMANENT',
    heures_service_annuel: String(initial?.heures_service_annuel ?? 192),
    date_prise_poste: initial?.date_prise_poste ?? '',
    etablissement_origine: '',
    // Compte
    password: '',
    password_confirm: '',
    role: 'ENSEIGNANT',
    campus: campusId,
  })

  const mutation = useMutation({
    mutationFn: () => {
      if (isEdit) {
        // Mise à jour profil enseignant
        return api.patch(`/auth/enseignants/${initial!.id}/`, {
          grade: form.grade,
          specialite: form.specialite,
          diplome_max: form.diplome_max,
          type_contrat: form.type_contrat,
          heures_service_annuel: Number(form.heures_service_annuel),
          date_prise_poste: form.date_prise_poste || null,
        })
      }
      // Création compte + profil
      return api.post('/auth/users/', {
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        username: form.email,
        telephone: form.telephone,
        sexe: form.sexe,
        date_naissance: form.date_naissance || null,
        nationalite: form.nationalite,
        role: 'ENSEIGNANT',
        campus: campusId,
        password: form.password,
        password_confirm: form.password_confirm,
        grade: form.grade,
        specialite: form.specialite,
        diplome_max: form.diplome_max,
        type_contrat: form.type_contrat,
        heures_service_annuel: Number(form.heures_service_annuel),
        date_prise_poste: form.date_prise_poste || null,
      })
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Profil mis à jour' : 'Enseignant créé')
      onSuccess()
      onClose()
    },
    onError: (e: { response?: { data?: Record<string, string | string[]> } }) => {
      const d = e.response?.data ?? {}
      const msg = Object.values(d).flat()[0] ?? 'Erreur'
      toast.error(String(msg))
    },
  })

  const f = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }))

  return (
    <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
      {/* Section identité */}
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Identité</p>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Nom" required>
            <Input value={form.last_name} onChange={f('last_name')} placeholder="KONÉ" disabled={isEdit} />
          </FormField>
          <FormField label="Prénom(s)" required>
            <Input value={form.first_name} onChange={f('first_name')} placeholder="Brahima" disabled={isEdit} />
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <FormField label="Email" required>
            <Input type="email" value={form.email} onChange={f('email')} placeholder="b.kone@uist.ci" disabled={isEdit} />
          </FormField>
          <FormField label="Téléphone">
            <Input value={form.telephone} onChange={f('telephone')} placeholder="+225 07 00 00 00 00" />
          </FormField>
        </div>
        <div className="grid grid-cols-3 gap-3 mt-3">
          <FormField label="Sexe">
            <Select value={form.sexe} onChange={f('sexe')} options={SEXES} />
          </FormField>
          <FormField label="Date naissance">
            <Input type="date" value={form.date_naissance} onChange={f('date_naissance')} />
          </FormField>
          <FormField label="Nationalité">
            <Input value={form.nationalite} onChange={f('nationalite')} />
          </FormField>
        </div>
      </div>

      {/* Section profil académique */}
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Profil académique</p>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Grade" required>
            <Select value={form.grade} onChange={f('grade')} options={GRADES} />
          </FormField>
          <FormField label="Type de contrat" required>
            <Select value={form.type_contrat} onChange={f('type_contrat')} options={CONTRATS} />
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <FormField label="Spécialité" hint="Ex: Informatique, Droit civil">
            <Input value={form.specialite} onChange={f('specialite')} placeholder="Développement Web" />
          </FormField>
          <FormField label="Diplôme le plus élevé" hint="Ex: Doctorat en Informatique">
            <Input value={form.diplome_max} onChange={f('diplome_max')} placeholder="Master en Informatique" />
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <FormField label="Quota horaire annuel (h)" hint="Défaut: 192h">
            <Input type="number" min="0" value={form.heures_service_annuel}
              onChange={f('heures_service_annuel')} />
          </FormField>
          <FormField label="Date prise de poste">
            <Input type="date" value={form.date_prise_poste} onChange={f('date_prise_poste')} />
          </FormField>
        </div>
      </div>

      {/* Documents requis (info) */}
      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-700">
        <p className="font-semibold mb-1">Documents requis (université privée CI) :</p>
        <ul className="space-y-0.5 list-disc list-inside">
          <li>CV détaillé + photo d'identité</li>
          <li>Diplôme(s) certifié(s) conforme(s) — Licence minimum</li>
          <li>Pièce d'identité nationale ou passeport</li>
          <li>Casier judiciaire datant de moins de 3 mois</li>
          <li>Attestation de l'employeur précédent (si applicable)</li>
          <li>Contrat de travail signé</li>
        </ul>
        <p className="mt-1 text-blue-500">Ces documents sont à conserver dans le dossier physique RH.</p>
      </div>

      {/* Mot de passe (création uniquement) */}
      {!isEdit && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Accès au compte</p>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Mot de passe" required hint="Min. 8 caractères">
              <Input type="password" value={form.password} onChange={f('password')} />
            </FormField>
            <FormField label="Confirmer" required>
              <Input type="password" value={form.password_confirm} onChange={f('password_confirm')} />
            </FormField>
          </div>
        </div>
      )}

      <div className="flex gap-2 pt-2 sticky bottom-0 bg-white pb-1">
        <button onClick={onClose}
          className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          Annuler
        </button>
        <button onClick={() => mutation.mutate()}
          disabled={
            mutation.isPending ||
            (!isEdit && (!form.first_name || !form.last_name || !form.email || !form.password))
          }
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
          {mutation.isPending ? '...' : isEdit ? 'Enregistrer' : 'Créer le compte'}
        </button>
      </div>
    </div>
  )
}

// ─── Page principale ──────────────────────────────────────────────────────────

export default function GestionEnseignants() {
  const qc = useQueryClient()
  const { user } = useAuthStore()
  const [search, setSearch] = useState('')
  const [modalCreate, setModalCreate] = useState(false)
  const [editProfile, setEditProfile] = useState<EnseignantProfile | null>(null)

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['enseignants-campus', search],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (search) params.search = search
      const r = await api.get('/auth/enseignants/', { params })
      return (r.data as { results: EnseignantProfile[] }).results ?? []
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

  const enseignants = data ?? []

  const [isExporting, setIsExporting] = useState(false)

  const handleExport = async (format: 'csv' | 'pdf') => {
    setIsExporting(true)
    try {
      const params: Record<string, string> = { limit: '5000' }
      if (search) params.search = search
      const r = await api.get('/auth/enseignants/', { params })
      const dataToExport = r.data.results ?? []

      const columns = [
        { header: 'Matricule', key: (r: EnseignantProfile) => r.utilisateur.matricule },
        { header: 'Nom complet', key: (r: EnseignantProfile) => r.utilisateur.full_name },
        { header: 'Email', key: (r: EnseignantProfile) => r.utilisateur.email },
        { header: 'Téléphone', key: (r: EnseignantProfile) => r.utilisateur.telephone || '' },
        { header: 'Grade', key: 'grade_display' },
        { header: 'Contrat', key: 'contrat_display' },
        { header: 'Spécialité', key: 'specialite' },
        { header: 'H. Service', key: (r: EnseignantProfile) => String(r.heures_service_annuel) },
        { header: 'Statut', key: (r: EnseignantProfile) => r.utilisateur.est_actif ? 'Actif' : 'Inactif' },
      ]

      if (format === 'csv') {
        const { exportToCSV } = await import('@/lib/exportUtils')
        exportToCSV(dataToExport, columns, 'Enseignants')
      } else {
        const { exportTableToPDF } = await import('@/lib/exportUtils')
        exportTableToPDF(dataToExport, columns, 'Liste des Enseignants', 'Enseignants')
      }
    } catch {
      toast.error('Erreur lors de l\'export')
    } finally {
      setIsExporting(false)
    }
  }

  if (isError) {
    const { code, message } = parseApiError(error)
    return <ErrorState code={code} message={message} onRetry={refetch} />
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <GraduationCap size={22} className="text-blue-600" />
            Enseignants
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {user?.campus?.nom} — {enseignants.length} enseignant(s)
          </p>
        </div>
        <div className="flex gap-2">
          {enseignants.length > 0 && (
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
          <button onClick={() => setModalCreate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            <UserPlus size={16} /> Nouvel enseignant
          </button>
        </div>
      </div>

      {/* Recherche */}
      <div className="relative max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Nom, email, matricule..."
          value={search} onChange={e => setSearch(e.target.value)}
          className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      {/* Liste */}
      {isLoading ? (
        <LoadingState rows={3} message="Chargement des enseignants..." />
      ) : enseignants.length === 0 ? (
        <EmptyState
          variant="users"
          title="Aucun enseignant sur ce campus"
          description={search ? `Aucun résultat pour "${search}"` : 'Commencez par créer le premier enseignant.'}
          action={
            <button onClick={() => setModalCreate(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
              Créer un enseignant
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {enseignants.map(prof => {
            const u = prof.utilisateur
            return (
              <div key={prof.id}
                className={`bg-white rounded-xl border p-5 transition-colors ${
                  u.est_actif ? 'border-gray-200 hover:border-gray-300' : 'border-red-200 bg-red-50/30'
                }`}>
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm">
                      {u.first_name?.[0]}{u.last_name?.[0]}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800 text-sm">{u.full_name}</p>
                      <p className="font-mono text-xs text-blue-600">{u.matricule}</p>
                    </div>
                  </div>
                  <Badge variant={u.est_actif ? 'green' : 'red'}>
                    {u.est_actif ? 'Actif' : 'Inactif'}
                  </Badge>
                </div>

                {/* Infos */}
                <div className="space-y-1.5 text-xs text-gray-500 mb-4">
                  <div className="flex items-center gap-1.5">
                    <GraduationCap size={12} />
                    <span>{prof.grade_display} · {prof.contrat_display}</span>
                  </div>
                  {prof.specialite && (
                    <p className="text-gray-600">{prof.specialite}</p>
                  )}
                  {prof.diplome_max && (
                    <p>{prof.diplome_max}</p>
                  )}
                  <div className="flex items-center gap-1.5">
                    <Mail size={12} />
                    <span className="truncate">{u.email}</span>
                  </div>
                  {u.telephone && (
                    <div className="flex items-center gap-1.5">
                      <Phone size={12} />
                      <span>{u.telephone}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 pt-1">
                    <div className="flex-1">
                      <ProgressBar
                        value={(prof.heures_effectuees / prof.heures_service_annuel) * 100}
                        color="bg-blue-500"
                        height="h-1.5"
                      />
                    </div>
                    <span className="text-gray-400 shrink-0">
                      {prof.heures_effectuees}h / {prof.heures_service_annuel}h
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button onClick={() => setEditProfile(prof)}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">
                    <Pencil size={12} /> Modifier
                  </button>
                  <button
                    onClick={() => toggleActive.mutate(u.id)}
                    disabled={toggleActive.isPending}
                    className={`flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg border transition-colors disabled:opacity-50 ${
                      u.est_actif
                        ? 'text-red-600 border-red-200 hover:bg-red-50'
                        : 'text-green-600 border-green-200 hover:bg-green-50'
                    }`}>
                    <Power size={12} />
                    {u.est_actif ? 'Désactiver' : 'Activer'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal création */}
      <Modal open={modalCreate} onClose={() => setModalCreate(false)}
        title="Nouvel enseignant" size="xl">
        <FormEnseignant
          onClose={() => setModalCreate(false)}
          onSuccess={() => qc.invalidateQueries({ queryKey: ['enseignants-campus'] })}
          campusId={user?.campus?.id ?? ''}
        />
      </Modal>

      {/* Modal édition */}
      {editProfile && (
        <Modal open={!!editProfile} onClose={() => setEditProfile(null)}
          title="Modifier l'enseignant" size="xl">
          <FormEnseignant
            initial={editProfile}
            onClose={() => setEditProfile(null)}
            onSuccess={() => { qc.invalidateQueries({ queryKey: ['enseignants-campus'] }); setEditProfile(null) }}
            campusId={user?.campus?.id ?? ''}
          />
        </Modal>
      )}
    </div>
  )
}
