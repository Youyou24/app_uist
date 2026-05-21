/**
 * Bibliothèque - Page partagée tous rôles
 * Story 7.1-7.3: Upload (enseignant/admin), CRUD (admin), lecture (étudiant/parent)
 *
 * Permissions:
 * - Admin (DG, Directeur, Scolarité, Comptabilité, Communication, RH): CRUD complet + publier
 * - Enseignant: Upload ses propres docs, voir tous les publiés
 * - Étudiant/Parent: Lecture seule (docs publiés de leur filière)
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Upload, Trash2, Eye, EyeOff, Download, Plus, Search, Filter } from 'lucide-react'
import api from '@/lib/axios'
import { useAuthStore } from '@/stores/authStore'
import { ErrorState, parseApiError } from '@/components/ui/ErrorState'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { Badge } from '@/components/ui/Badge'
import toast from 'react-hot-toast'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Document {
  id: string
  titre: string
  description: string
  type_document: string
  type_display: string
  filiere: string
  filiere_code: string
  niveau: string
  ecue: string | null
  annee_academique: string | null
  fichier: string
  fichier_pdf: string | null
  conversion_status: 'PENDING' | 'DONE' | 'SKIPPED' | 'FAILED'
  taille_fichier: number
  format_fichier: string
  acces: 'GRATUIT' | 'PAYANT'
  prix: number
  uploade_par: string
  uploade_par_nom: string
  nb_telechargements: number
  est_publie: boolean
  date_upload: string
}

interface Filiere { id: string; code: string; nom: string }

const TYPES_DOC = [
  { value: 'COURS', label: 'Cours / Polycopié' },
  { value: 'TD', label: 'Travaux Dirigés' },
  { value: 'TP', label: 'Travaux Pratiques' },
  { value: 'SUJET', label: "Sujet d'examen" },
  { value: 'CORRIGE', label: 'Corrigé' },
  { value: 'THESE', label: 'Thèse / Mémoire' },
  { value: 'AUTRE', label: 'Autre' },
]

const NIVEAUX = ['', 'L1', 'L2', 'L3', 'M1', 'M2', 'BTS1', 'BTS2']

const TYPE_COLORS: Record<string, string> = {
  COURS: 'blue', TD: 'green', TP: 'purple',
  SUJET: 'orange', CORRIGE: 'red', THESE: 'gray', AUTRE: 'gray',
}

function formatTaille(octets: number): string {
  if (octets < 1024) return `${octets} o`
  if (octets < 1024 * 1024) return `${(octets / 1024).toFixed(0)} Ko`
  return `${(octets / (1024 * 1024)).toFixed(1)} Mo`
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
}

// ─── Formulaire upload/création ───────────────────────────────────────────────

function FormDocument({
  initial, onClose, onSuccess, filieres, isAdmin,
}: {
  initial?: Document
  onClose: () => void
  onSuccess: () => void
  filieres: Filiere[]
  isAdmin: boolean
}) {
  const isEdit = !!initial?.id
  const [form, setForm] = useState<{
    titre: string
    description: string
    type_document: string
    filiere: string
    niveau: string
    acces: 'GRATUIT' | 'PAYANT'
    prix: string
    est_publie: boolean
  }>({
    titre: initial?.titre ?? '',
    description: initial?.description ?? '',
    type_document: initial?.type_document ?? 'COURS',
    filiere: initial?.filiere ?? '',
    niveau: initial?.niveau ?? '',
    acces: (initial?.acces ?? 'GRATUIT') as 'GRATUIT' | 'PAYANT',
    prix: String(initial?.prix ?? '0'),
    est_publie: initial?.est_publie ?? isAdmin,
  })
  const [fichier, setFichier] = useState<File | null>(null)

  const mutation = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)))
      if (fichier) fd.append('fichier', fichier)
      if (isEdit) {
        // Ne pas forcer Content-Type — axios gère le boundary automatiquement
        return api.patch(`/library/documents/${initial!.id}/`, fd)
      }
      return api.post('/library/documents/', fd)
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Document mis à jour' : 'Document uploadé')
      onSuccess()
      onClose()
    },
    onError: (e: { response?: { data?: Record<string, string[]> } }) => {
      const msg = Object.values(e.response?.data ?? {}).flat()[0] ?? 'Erreur'
      toast.error(String(msg))
    },
  })

  const filiereOptions = filieres.map(f => ({ value: f.id, label: `${f.code} — ${f.nom}` }))
  const niveauOptions = NIVEAUX.map(n => ({ value: n, label: n || 'Tous niveaux' }))

  return (
    <div className="space-y-4">
      <FormField label="Titre" required>
        <Input value={form.titre} onChange={e => setForm(p => ({ ...p, titre: e.target.value }))}
          placeholder="Ex: Cours d'Analyse Mathématique L1" />
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Type de document" required>
          <Select value={form.type_document}
            onChange={e => setForm(p => ({ ...p, type_document: e.target.value }))}
            options={TYPES_DOC} />
        </FormField>
        <FormField label="Niveau">
          <Select value={form.niveau}
            onChange={e => setForm(p => ({ ...p, niveau: e.target.value }))}
            options={niveauOptions} />
        </FormField>
      </div>

      <FormField label="Filière" required>
        <Select value={form.filiere}
          onChange={e => setForm(p => ({ ...p, filiere: e.target.value }))}
          options={filiereOptions} placeholder="Sélectionner..." />
      </FormField>

      <FormField label="Description">
        <Input value={form.description}
          onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
          placeholder="Description optionnelle..." />
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Accès">
          <Select value={form.acces}
            onChange={e => setForm(p => ({ ...p, acces: e.target.value as 'GRATUIT' | 'PAYANT' }))}
            options={[{ value: 'GRATUIT', label: 'Gratuit' }, { value: 'PAYANT', label: 'Payant' }]} />
        </FormField>
        {form.acces === 'PAYANT' && (
          <FormField label="Prix (FCFA)">
            <Input type="number" min="0" value={form.prix}
              onChange={e => setForm(p => ({ ...p, prix: e.target.value }))} />
          </FormField>
        )}
      </div>

      {!isEdit && (
        <FormField
          label="Fichier (tout format, max 50 Mo)"
          required
          hint="Word, PowerPoint, Excel, images, etc. — conversion automatique en PDF côté serveur.">
          <input type="file"
            title="Fichier à uploader (tout format accepté)"
            aria-label="Fichier à uploader"
            onChange={e => setFichier(e.target.files?.[0] ?? null)}
            className="w-full text-sm text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
        </FormField>
      )}

      {isAdmin && (
        <div className="flex items-center gap-2">
          <input type="checkbox" id="est_publie" checked={form.est_publie}
            onChange={e => setForm(p => ({ ...p, est_publie: e.target.checked }))}
            className="rounded border-gray-300 text-blue-600" />
          <label htmlFor="est_publie" className="text-sm text-gray-700">Publier immédiatement</label>
        </div>
      )}

      {!isAdmin && !isEdit && (
        <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg text-xs text-orange-700">
          Votre document sera soumis à validation avant publication.
        </div>
      )}

      <div className="flex gap-2 pt-2">
        <button onClick={onClose}
          className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          Annuler
        </button>
        <button onClick={() => mutation.mutate()}
          disabled={!form.titre || !form.filiere || (!isEdit && !fichier) || mutation.isPending}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
          {mutation.isPending ? '...' : isEdit ? 'Enregistrer' : 'Uploader'}
        </button>
      </div>
    </div>
  )
}

// ─── Page principale ──────────────────────────────────────────────────────────

export default function Bibliotheque() {
  const qc = useQueryClient()
  const { user } = useAuthStore()
  const role = user?.role ?? ''

  const isAdmin = ['DG', 'DIRECTEUR', 'SCOLARITE', 'COMPTABILITE', 'COMMUNICATION', 'RH', 'SUPER_ADMIN'].includes(role)
  const isEnseignant = role === 'ENSEIGNANT'
  const canUpload = isAdmin || isEnseignant
  const canCRUD = isAdmin

  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterNiveau, setFilterNiveau] = useState('')
  const [filterAcces, setFilterAcces] = useState('')
  const [modalCreate, setModalCreate] = useState(false)
  const [editDoc, setEditDoc] = useState<Document | null>(null)

  const params: Record<string, string> = {}
  if (search) params.search = search
  if (filterType) params.type_document = filterType
  if (filterNiveau) params.niveau = filterNiveau
  if (filterAcces) params.acces = filterAcces

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['bibliotheque', params],
    queryFn: async () => {
      const r = await api.get('/library/documents/', { params })
      return (r.data as { results: Document[] }).results ?? []
    },
  })

  const { data: filieres } = useQuery({
    queryKey: ['filieres-list'],
    queryFn: async () => {
      const r = await api.get('/academic/filieres/')
      return (r.data as { results: Filiere[] }).results ?? []
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/library/documents/${id}/`),
    onSuccess: () => { toast.success('Document supprimé'); refetch() },
    onError: () => toast.error('Erreur lors de la suppression'),
  })

  const publierMutation = useMutation({
    mutationFn: ({ id, pub }: { id: string; pub: boolean }) =>
      api.post(`/library/documents/${id}/${pub ? 'publier' : 'depublier'}/`),
    onSuccess: () => { toast.success('Statut mis à jour'); refetch() },
    onError: () => toast.error('Erreur'),
  })

  const telechargerMutation = useMutation({
    mutationFn: (id: string) => api.post(`/library/documents/${id}/telecharger/`),
    onSuccess: (r: { data: { url: string; titre: string } }) => {
      window.open(r.data.url, '_blank')
    },
    onError: () => toast.error('Erreur lors du téléchargement'),
  })

  const docs = data ?? []
  const filieresList = filieres ?? []

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <BookOpen size={22} className="text-blue-600" />
            Bibliothèque
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {docs.length} document(s) disponible(s)
          </p>
        </div>
        {canUpload && (
          <button onClick={() => setModalCreate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            <Plus size={16} />
            {isAdmin ? 'Ajouter un document' : 'Proposer un document'}
          </button>
        )}
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Rechercher..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <select value={filterType} onChange={e => setFilterType(e.target.value)}
            aria-label="Filtrer par type de document"
            title="Filtrer par type de document"
            className="py-2 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Tous les types</option>
            {TYPES_DOC.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <select value={filterNiveau} onChange={e => setFilterNiveau(e.target.value)}
            aria-label="Filtrer par niveau d'étude"
            title="Filtrer par niveau d'étude"
            className="py-2 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Tous niveaux</option>
            {['L1', 'L2', 'L3', 'M1', 'M2', 'BTS1', 'BTS2'].map(n => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          <select value={filterAcces} onChange={e => setFilterAcces(e.target.value)}
            aria-label="Filtrer par type d'accès"
            title="Filtrer par type d'accès"
            className="py-2 px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Tout accès</option>
            <option value="GRATUIT">Gratuit</option>
            <option value="PAYANT">Payant</option>
          </select>
        </div>
      </div>

      {/* Grille documents */}
      {isLoading ? (
        <LoadingState rows={3} message="Chargement des documents..." />
      ) : docs.length === 0 ? (
        <EmptyState
          variant="documents"
          description={canUpload ? 'Aucun document disponible. Ajoutez le premier.' : 'Aucun document publié pour le moment.'}
          action={canUpload ? (
            <button onClick={() => setModalCreate(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
              Ajouter un document
            </button>
          ) : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {docs.map(doc => (
            <div key={doc.id}
              className={`bg-white rounded-xl border transition-colors p-5 ${
                !doc.est_publie ? 'border-orange-200 bg-orange-50/30' : 'border-gray-200 hover:border-gray-300'
              }`}>
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Badge variant={(TYPE_COLORS[doc.type_document] ?? 'gray') as 'blue' | 'green' | 'purple' | 'orange' | 'red' | 'gray'}>
                    {doc.type_display}
                  </Badge>
                  {doc.niveau && (
                    <span className="text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                      {doc.niveau}
                    </span>
                  )}
                </div>
                {!doc.est_publie && (
                  <span className="text-xs text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full">
                    En attente
                  </span>
                )}
              </div>

              {/* Titre */}
              <p className="font-semibold text-gray-800 text-sm mb-1 line-clamp-2">{doc.titre}</p>
              {doc.description && (
                <p className="text-xs text-gray-500 mb-3 line-clamp-2">{doc.description}</p>
              )}

              {/* Meta */}
              <div className="space-y-1 text-xs text-gray-500 mb-4">
                <p>Filière: <span className="font-mono text-blue-600">{doc.filiere_code}</span></p>
                <p>Par: {doc.uploade_par_nom} · {formatDate(doc.date_upload)}</p>
                <p className="flex items-center gap-2">
                  <span>{doc.format_fichier} · {formatTaille(doc.taille_fichier)}</span>
                  <span>· {doc.nb_telechargements} téléchargement(s)</span>
                </p>
                {doc.conversion_status === 'DONE' && (
                  <p className="text-emerald-600 text-[11px]">✓ PDF disponible</p>
                )}
                {doc.conversion_status === 'PENDING' && (
                  <p className="text-amber-600 text-[11px]">Conversion PDF en attente…</p>
                )}
                {doc.conversion_status === 'FAILED' && (
                  <p className="text-red-500 text-[11px]">Conversion PDF échouée — fichier original disponible</p>
                )}
                {doc.acces === 'PAYANT' && (
                  <p className="text-orange-600 font-medium">{Number(doc.prix).toLocaleString('fr-FR')} FCFA</p>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                {/* Télécharger */}
                {(doc.est_publie || doc.uploade_par === user?.id) && (
                  <button onClick={() => telechargerMutation.mutate(doc.id)}
                    disabled={telechargerMutation.isPending}
                    className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-700 disabled:opacity-50">
                    <Download size={12} /> Télécharger
                  </button>
                )}

                {/* Admin: publier/dépublier */}
                {canCRUD && (
                  <button onClick={() => publierMutation.mutate({ id: doc.id, pub: !doc.est_publie })}
                    disabled={publierMutation.isPending}
                    className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs border transition-colors ${
                      doc.est_publie
                        ? 'border-orange-200 text-orange-600 hover:bg-orange-50'
                        : 'border-green-200 text-green-600 hover:bg-green-50'
                    }`}>
                    {doc.est_publie ? <EyeOff size={12} /> : <Eye size={12} />}
                    {doc.est_publie ? 'Dépublier' : 'Publier'}
                  </button>
                )}

                {/* Admin ou propriétaire: modifier */}
                {(canCRUD || (isEnseignant && doc.uploade_par === user?.id)) && (
                  <button type="button" onClick={() => setEditDoc(doc)}
                    aria-label={`Modifier le document ${doc.titre}`}
                    title="Modifier le document"
                    className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50">
                    <Filter size={14} />
                  </button>
                )}

                {/* Admin: supprimer */}
                {canCRUD && (
                  <button type="button" onClick={() => {
                    if (confirm(`Supprimer "${doc.titre}" ?`)) deleteMutation.mutate(doc.id)
                  }}
                    aria-label={`Supprimer le document ${doc.titre}`}
                    title="Supprimer le document"
                    className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 ml-auto">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal création */}
      <Modal open={modalCreate} onClose={() => setModalCreate(false)}
        title={isAdmin ? 'Ajouter un document' : 'Proposer un document'} size="lg">
        <FormDocument
          onClose={() => setModalCreate(false)}
          onSuccess={() => qc.invalidateQueries({ queryKey: ['bibliotheque'] })}
          filieres={filieresList}
          isAdmin={isAdmin}
        />
      </Modal>

      {/* Modal édition */}
      {editDoc && (
        <Modal open={!!editDoc} onClose={() => setEditDoc(null)} title="Modifier le document" size="lg">
          <FormDocument
            initial={editDoc}
            onClose={() => setEditDoc(null)}
            onSuccess={() => { qc.invalidateQueries({ queryKey: ['bibliotheque'] }); setEditDoc(null) }}
            filieres={filieresList}
            isAdmin={isAdmin}
          />
        </Modal>
      )}
    </div>
  )
}
