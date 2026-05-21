/**
 * Mon Profil — page personnelle de chaque utilisateur
 * Chaque rôle voit et modifie ses propres informations.
 * Sections : Identité · Contact · Sécurité (mot de passe)
 */

import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { User, Camera, Save, Lock, Eye, EyeOff, CheckCircle } from 'lucide-react'
import api from '@/lib/axios'
import { useAuthStore } from '@/stores/authStore'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { Badge } from '@/components/ui/Badge'
import { ErrorState, parseApiError } from '@/components/ui/ErrorState'
import { LoadingState } from '@/components/ui/LoadingState'
import toast from 'react-hot-toast'

interface Profil {
  id: string
  matricule: string
  username: string
  email: string
  first_name: string
  last_name: string
  full_name: string
  role: string
  role_display: string
  photo: string | null
  telephone: string
  sexe: string
  date_naissance: string | null
  lieu_naissance: string
  nationalite: string
  adresse: string
  campus: { id: string; nom: string; code: string } | null
  est_actif: boolean
  email_verifie: boolean
  date_creation: string
  derniere_connexion: string | null
}

const SEXES = [
  { value: '', label: 'Non précisé' },
  { value: 'M', label: 'Masculin' },
  { value: 'F', label: 'Féminin' },
  { value: 'AUTRE', label: 'Autre' },
]

const ROLE_COLORS: Record<string, 'blue' | 'green' | 'purple' | 'orange' | 'gray'> = {
  DG: 'purple', DIRECTEUR: 'blue', SCOLARITE: 'blue',
  ENSEIGNANT: 'green', ETUDIANT: 'orange', PARENT: 'gray',
  COMPTABILITE: 'orange', COMMUNICATION: 'blue', RH: 'orange',
  SUPER_ADMIN: 'purple',
}

export default function MonProfil() {
  const qc = useQueryClient()
  const { user: authUser, setUser } = useAuthStore()
  const fileRef = useRef<HTMLInputElement>(null)

  // ── Chargement profil ──────────────────────────────────────────────────
  const { data: profil, isLoading } = useQuery<Profil>({
    queryKey: ['mon-profil'],
    queryFn: () => api.get('/auth/me/').then(r => r.data),
  })

  // ── État formulaire identité ───────────────────────────────────────────
  const [form, setForm] = useState<Partial<Profil>>({})
  const [editMode, setEditMode] = useState(false)

  // Initialiser le formulaire quand le profil charge
  const getForm = () => ({
    first_name: form.first_name ?? profil?.first_name ?? '',
    last_name: form.last_name ?? profil?.last_name ?? '',
    telephone: form.telephone ?? profil?.telephone ?? '',
    sexe: form.sexe ?? profil?.sexe ?? '',
    date_naissance: form.date_naissance ?? profil?.date_naissance ?? '',
    lieu_naissance: form.lieu_naissance ?? profil?.lieu_naissance ?? '',
    nationalite: form.nationalite ?? profil?.nationalite ?? '',
    adresse: form.adresse ?? profil?.adresse ?? '',
  })

  // ── Mutation mise à jour profil ────────────────────────────────────────
  const updateMutation = useMutation({
    mutationFn: (data: Partial<Profil>) => api.patch('/auth/me/', data),
    onSuccess: (r: { data: Profil }) => {
      toast.success('Profil mis à jour')
      qc.invalidateQueries({ queryKey: ['mon-profil'] })
      // Mettre à jour le store auth avec le nouveau nom
      if (authUser) {
        setUser({
          ...authUser,
          first_name: r.data.first_name,
          last_name: r.data.last_name,
          full_name: r.data.full_name,
        })
      }
      setEditMode(false)
      setForm({})
    },
    onError: (e: { response?: { data?: Record<string, string | string[]> } }) => {
      const d = e.response?.data ?? {}
      toast.error(String(Object.values(d).flat()[0] ?? 'Erreur lors de la mise à jour'))
    },
  })

  // ── Upload photo ───────────────────────────────────────────────────────
  const photoMutation = useMutation({
    mutationFn: (file: File) => {
      const fd = new FormData()
      fd.append('photo', file)
      return api.patch('/auth/me/', fd)
    },
    onSuccess: (r: { data: Profil }) => {
      toast.success('Photo mise à jour')
      qc.invalidateQueries({ queryKey: ['mon-profil'] })
      if (authUser) setUser({ ...authUser, photo: r.data.photo })
    },
    onError: () => toast.error('Erreur lors de l\'upload'),
  })

  // ── Changement mot de passe ────────────────────────────────────────────
  const [pwForm, setPwForm] = useState({ old_password: '', new_password: '', new_password_confirm: '' })
  const [showPw, setShowPw] = useState(false)
  const [pwSection, setPwSection] = useState(false)

  const pwMutation = useMutation({
    mutationFn: () => api.post('/auth/change-password/', pwForm),
    onSuccess: () => {
      toast.success('Mot de passe modifié')
      setPwForm({ old_password: '', new_password: '', new_password_confirm: '' })
      setPwSection(false)
    },
    onError: (e: { response?: { data?: Record<string, string | string[]> } }) => {
      const d = e.response?.data ?? {}
      toast.error(String(Object.values(d).flat()[0] ?? 'Erreur'))
    },
  })

  if (isLoading || !profil) {
    return <LoadingState rows={3} message="Chargement du profil..." />
  }

  const f = getForm()

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Mon Profil</h1>

      {/* ── Carte identité principale ─────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-start gap-5">
          {/* Avatar + upload photo */}
          <div className="relative shrink-0">
            <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center overflow-hidden border-2 border-blue-200">
              {profil.photo ? (
                <img src={profil.photo} alt="Photo" className="w-full h-full object-cover" />
              ) : (
                <User size={32} className="text-blue-500" />
              )}
            </div>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={photoMutation.isPending}
              className="absolute -bottom-1 -right-1 w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center hover:bg-blue-700 shadow-sm disabled:opacity-50"
              title="Changer la photo"
            >
              <Camera size={13} />
            </button>
            <input
              ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) photoMutation.mutate(f) }}
            />
          </div>

          {/* Infos principales */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-gray-800">{profil.full_name}</h2>
                <p className="font-mono text-sm text-blue-600 mt-0.5">{profil.matricule}</p>
              </div>
              <Badge variant={ROLE_COLORS[profil.role] ?? 'gray'}>
                {profil.role_display}
              </Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500">
              <span>{profil.email}</span>
              {profil.campus && <span>· {profil.campus.nom}</span>}
              <span className="flex items-center gap-1">
                {profil.email_verifie
                  ? <><CheckCircle size={11} className="text-green-500" /> Email vérifié</>
                  : 'Email non vérifié'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Formulaire infos personnelles ─────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-semibold text-gray-800">Informations personnelles</h3>
          {!editMode ? (
            <button
              onClick={() => setEditMode(true)}
              className="text-sm text-blue-600 hover:text-blue-700 px-3 py-1.5 border border-blue-200 rounded-lg hover:bg-blue-50"
            >
              Modifier
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => { setEditMode(false); setForm({}) }}
                className="text-sm text-gray-600 px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={() => updateMutation.mutate(f)}
                disabled={updateMutation.isPending}
                className="flex items-center gap-1.5 text-sm text-white bg-blue-600 px-3 py-1.5 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                <Save size={14} />
                {updateMutation.isPending ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Nom">
              {editMode
                ? <Input value={f.last_name} onChange={e => setForm(p => ({ ...p, last_name: e.target.value }))} />
                : <p className="py-2 text-gray-800">{profil.last_name || '—'}</p>}
            </FormField>
            <FormField label="Prénom(s)">
              {editMode
                ? <Input value={f.first_name} onChange={e => setForm(p => ({ ...p, first_name: e.target.value }))} />
                : <p className="py-2 text-gray-800">{profil.first_name || '—'}</p>}
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Téléphone">
              {editMode
                ? <Input value={f.telephone} onChange={e => setForm(p => ({ ...p, telephone: e.target.value }))} placeholder="+225 07 00 00 00 00" />
                : <p className="py-2 text-gray-800">{profil.telephone || '—'}</p>}
            </FormField>
            <FormField label="Sexe">
              {editMode
                ? <Select value={f.sexe} onChange={e => setForm(p => ({ ...p, sexe: e.target.value }))} options={SEXES} />
                : <p className="py-2 text-gray-800">{SEXES.find(s => s.value === profil.sexe)?.label || '—'}</p>}
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Date de naissance">
              {editMode
                ? <Input type="date" value={f.date_naissance ?? ''} onChange={e => setForm(p => ({ ...p, date_naissance: e.target.value }))} />
                : <p className="py-2 text-gray-800">{profil.date_naissance ? new Date(profil.date_naissance).toLocaleDateString('fr-FR') : '—'}</p>}
            </FormField>
            <FormField label="Lieu de naissance">
              {editMode
                ? <Input value={f.lieu_naissance} onChange={e => setForm(p => ({ ...p, lieu_naissance: e.target.value }))} />
                : <p className="py-2 text-gray-800">{profil.lieu_naissance || '—'}</p>}
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Nationalité">
              {editMode
                ? <Input value={f.nationalite} onChange={e => setForm(p => ({ ...p, nationalite: e.target.value }))} />
                : <p className="py-2 text-gray-800">{profil.nationalite || '—'}</p>}
            </FormField>
            <FormField label="Adresse">
              {editMode
                ? <Input value={f.adresse} onChange={e => setForm(p => ({ ...p, adresse: e.target.value }))} />
                : <p className="py-2 text-gray-800">{profil.adresse || '—'}</p>}
            </FormField>
          </div>
        </div>

        {/* Champs non modifiables */}
        <div className="mt-5 pt-4 border-t border-gray-100 grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Email</p>
            <p className="text-gray-700">{profil.email}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Identifiant</p>
            <p className="font-mono text-gray-700">{profil.username}</p>
          </div>
          {profil.campus && (
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Campus</p>
              <p className="text-gray-700">{profil.campus.nom}</p>
            </div>
          )}
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Compte créé le</p>
            <p className="text-gray-700">{new Date(profil.date_creation).toLocaleDateString('fr-FR')}</p>
          </div>
        </div>
      </div>

      {/* ── Sécurité — changement mot de passe ────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock size={18} className="text-gray-500" />
            <h3 className="font-semibold text-gray-800">Sécurité</h3>
          </div>
          {!pwSection && (
            <button
              onClick={() => setPwSection(true)}
              className="text-sm text-blue-600 hover:text-blue-700 px-3 py-1.5 border border-blue-200 rounded-lg hover:bg-blue-50"
            >
              Changer le mot de passe
            </button>
          )}
        </div>

        {pwSection && (
          <div className="mt-5 space-y-4">
            <FormField label="Mot de passe actuel" required>
              <div className="relative">
                <Input
                  type={showPw ? 'text' : 'password'}
                  value={pwForm.old_password}
                  onChange={e => setPwForm(p => ({ ...p, old_password: e.target.value }))}
                  placeholder="Votre mot de passe actuel"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </FormField>

            <div className="grid grid-cols-2 gap-4">
              <FormField label="Nouveau mot de passe" required hint="Min. 8 caractères">
                <Input
                  type={showPw ? 'text' : 'password'}
                  value={pwForm.new_password}
                  onChange={e => setPwForm(p => ({ ...p, new_password: e.target.value }))}
                />
              </FormField>
              <FormField label="Confirmer" required>
                <Input
                  type={showPw ? 'text' : 'password'}
                  value={pwForm.new_password_confirm}
                  onChange={e => setPwForm(p => ({ ...p, new_password_confirm: e.target.value }))}
                />
              </FormField>
            </div>

            {pwForm.new_password && pwForm.new_password_confirm &&
              pwForm.new_password !== pwForm.new_password_confirm && (
              <p className="text-xs text-red-600">Les mots de passe ne correspondent pas</p>
            )}

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => { setPwSection(false); setPwForm({ old_password: '', new_password: '', new_password_confirm: '' }) }}
                className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={() => pwMutation.mutate()}
                disabled={
                  !pwForm.old_password || !pwForm.new_password ||
                  pwForm.new_password !== pwForm.new_password_confirm ||
                  pwMutation.isPending
                }
                className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {pwMutation.isPending ? 'Modification...' : 'Modifier le mot de passe'}
              </button>
            </div>
          </div>
        )}

        {!pwSection && (
          <p className="mt-3 text-sm text-gray-500">
            Dernière connexion : {profil.derniere_connexion
              ? new Date(profil.derniere_connexion).toLocaleString('fr-FR')
              : '—'}
          </p>
        )}
      </div>
    </div>
  )
}
