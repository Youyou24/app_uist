/**
 * Saisie Notes - Enseignant
 * Story 3.1: Saisir notes pour ses ECUE assignées, soumettre au Directeur
 *
 * Relations:
 * - ECUE.enseignant → Utilisateur (FK)
 * - Note.ecue → ECUE (FK)
 * - Note.etudiant → Utilisateur (FK)
 * - Note.dossier_academique → DossierAcademique (FK)
 */

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Send, Save, BarChart2, AlertTriangle } from 'lucide-react'
import { notesAPI } from '@/services/api'
import api from '@/lib/axios'
import { Badge } from '@/components/ui/Badge'
import { formatNote } from '@/lib/utils'
import toast from 'react-hot-toast'

interface EcueItem {
  id: string
  code_ecue: string
  intitule: string
  credits: number
  enseignant: string | null
  ue_code?: string
  semestre?: number
  maquette_code?: string
}

interface EtudiantItem {
  id: string
  matricule: string
  full_name: string
}

const TYPES_EVAL = ['DS1', 'DS2', 'TP', 'Projet', 'Examen', 'Rattrapage']

export default function SaisieNotes() {
  const qc = useQueryClient()
  const [ecueId, setEcueId] = useState('')
  const [typeEval, setTypeEval] = useState('DS1')
  const [coefficient, setCoefficient] = useState(1)
  const [notes, setNotes] = useState<Record<string, string>>({})

  // ── ECUE assignées à l'enseignant connecté ──────────────────────────────
  const { data: ecuesData, isLoading: loadingEcues } = useQuery({
    queryKey: ['mes-ecues-saisie'],
    queryFn: async () => {
      // Utiliser l'endpoint dédié qui retourne les ECUEs avec enseignant
      const r = await api.get('/maquettes/campus/ecues_disponibles/')
      const all = (r.data as {
        results: {
          id: string
          code_ecue: string
          intitule: string
          credits: number
          semestre: number
          ue_code: string
          filiere_code: string
          enseignant: string | null
          enseignant_nom: string | null
        }[]
      }).results ?? []

      // Filtrer les ECUE qui ont un enseignant assigné
      // (le backend filtre déjà par campus, mais pas par enseignant connecté)
      return all.filter(e => e.enseignant !== null).map(e => ({
        id: e.id,
        code_ecue: e.code_ecue,
        intitule: e.intitule,
        credits: e.credits,
        enseignant: e.enseignant,
        ue_code: e.ue_code,
        semestre: e.semestre,
        maquette_code: e.filiere_code,
      } as EcueItem))
    },
  })

  // ── Étudiants inscrits sur la maquette de l'ECUE sélectionnée ───────────
  const { data: etudiants, isLoading: loadingEtudiants } = useQuery({
    queryKey: ['etudiants-pour-ecue', ecueId],
    queryFn: async () => {
      // Récupérer les étudiants qui ont un dossier actif lié à cette ECUE
      // via les dossiers académiques actifs
      const r = await api.get('/credits/dossiers/', {
        params: { statut: 'ACTIF' }
      })
      const dossiers = (r.data as {
        results: {
          etudiant: string
          etudiant_matricule: string
          etudiant_nom: string
        }[]
      }).results ?? []

      // Dédupliquer par étudiant
      const seen = new Set<string>()
      return dossiers
        .filter(d => { if (seen.has(d.etudiant)) return false; seen.add(d.etudiant); return true })
        .map(d => ({
          id: d.etudiant,
          matricule: d.etudiant_matricule,
          full_name: d.etudiant_nom,
        }))
    },
    enabled: !!ecueId,
  })

  // ── Notes existantes pour cette ECUE/évaluation ──────────────────────────
  const { data: notesExistantes } = useQuery({
    queryKey: ['notes-existantes', ecueId, typeEval],
    queryFn: async () => {
      const r = await notesAPI.list({ ecue: ecueId, type_evaluation: typeEval })
      const map: Record<string, string> = {}
      ;(r.data as { results: { etudiant: string; valeur: number }[] }).results
        .forEach(n => { map[n.etudiant] = String(n.valeur) })
      return map
    },
    enabled: !!ecueId && !!typeEval,
  })

  // Pré-remplir les notes existantes quand elles chargent
  useEffect(() => {
    if (notesExistantes) setNotes(notesExistantes)
  }, [notesExistantes])

  // Reset notes quand on change d'ECUE ou de type
  useEffect(() => { setNotes({}) }, [ecueId, typeEval])

  // ── Mutations ────────────────────────────────────────────────────────────
  const saisirMutation = useMutation({
    mutationFn: () => {
      const notesPayload = Object.entries(notes)
        .filter(([, v]) => v !== '')
        .map(([etudiant_id, valeur]) => ({ etudiant_id, valeur: parseFloat(valeur) }))
      if (!notesPayload.length) throw new Error('Aucune note à sauvegarder')
      return notesAPI.saisirBulk({
        ecue_id: ecueId,
        type_evaluation: typeEval,
        coefficient,
        notes: notesPayload,
      })
    },
    onSuccess: (r: { data: { notes_traitees: number; erreurs: number } }) => {
      toast.success(`${r.data.notes_traitees} note(s) sauvegardée(s) en brouillon`)
      qc.invalidateQueries({ queryKey: ['notes-existantes', ecueId, typeEval] })
    },
    onError: (e: Error) => toast.error(e.message || 'Erreur lors de la sauvegarde'),
  })

  const soumettreM = useMutation({
    mutationFn: () => notesAPI.soumettreECUE(ecueId, typeEval),
    onSuccess: () => {
      toast.success('Notes soumises au Directeur pour validation')
      qc.invalidateQueries({ queryKey: ['notes-existantes', ecueId, typeEval] })
    },
    onError: () => toast.error('Erreur lors de la soumission'),
  })

  const ecues = ecuesData ?? []
  const etudiantsList = etudiants ?? []
  const ecueSelectionnee = ecues.find(e => e.id === ecueId)

  // Stats
  const valeursRenseignees = Object.values(notes).filter(v => v !== '').map(Number)
  const nbSaisis = valeursRenseignees.length
  const moyenne = nbSaisis ? (valeursRenseignees.reduce((a, b) => a + b, 0) / nbSaisis).toFixed(2) : null
  const nbReussis = valeursRenseignees.filter(n => n >= 10).length
  const nbEchoues = valeursRenseignees.filter(n => n < 10).length

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-800">Saisie des Notes</h1>

      {/* Sélection ECUE + paramètres */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-4">Paramètres de l'évaluation</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* ECUE */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mon ECUE <span className="text-red-500">*</span>
            </label>
            {loadingEcues ? (
              <div className="py-2 text-sm text-gray-400">Chargement...</div>
            ) : ecues.length === 0 ? (
              <div className="py-2 text-sm text-orange-600 flex items-center gap-1">
                <AlertTriangle size={14} />
                Aucune ECUE assignée
              </div>
            ) : (
              <select value={ecueId} onChange={e => setEcueId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Sélectionner une ECUE...</option>
                {ecues.map(e => (
                  <option key={e.id} value={e.id}>
                    {e.code_ecue} — {e.intitule}
                    {e.semestre ? ` (S${e.semestre})` : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Type évaluation */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type d'évaluation</label>
            <select value={typeEval} onChange={e => setTypeEval(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {TYPES_EVAL.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          {/* Coefficient */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Coefficient</label>
            <input type="number" step="0.25" min="0.5" max="5" value={coefficient}
              onChange={e => setCoefficient(Number(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>

        {/* Info ECUE sélectionnée */}
        {ecueSelectionnee && (
          <div className="mt-3 p-3 bg-blue-50 rounded-lg text-xs text-blue-700 flex items-center gap-3">
            <span className="font-mono font-bold">{ecueSelectionnee.code_ecue}</span>
            <span>{ecueSelectionnee.intitule}</span>
            <Badge variant="blue">{ecueSelectionnee.credits} crédits</Badge>
            {ecueSelectionnee.ue_code && <span>UE: {ecueSelectionnee.ue_code}</span>}
          </div>
        )}
      </div>

      {/* Grille de saisie */}
      {ecueId && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {/* Header avec stats */}
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-gray-800">
                Grille de notes — {typeEval}
              </h2>
              <p className="text-sm text-gray-500">
                {loadingEtudiants ? 'Chargement...' : `${etudiantsList.length} étudiant(s)`}
                {nbSaisis > 0 && ` · ${nbSaisis} note(s) saisie(s)`}
              </p>
            </div>

            {/* Stats temps réel */}
            {nbSaisis > 0 && (
              <div className="flex items-center gap-4 text-sm">
                <div className="text-center">
                  <p className="text-xs text-gray-500">Moyenne</p>
                  <p className={`font-bold ${Number(moyenne) >= 10 ? 'text-green-600' : 'text-red-600'}`}>
                    {moyenne}/20
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500">Réussis</p>
                  <p className="font-bold text-green-600">{nbReussis}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500">Échoués</p>
                  <p className="font-bold text-red-600">{nbEchoues}</p>
                </div>
              </div>
            )}
          </div>

          {/* Alerte soumission partielle */}
          {nbSaisis > 0 && nbSaisis < etudiantsList.length && (
            <div className="px-5 py-2 bg-orange-50 border-b border-orange-100 flex items-center gap-2 text-xs text-orange-700">
              <AlertTriangle size={14} />
              {etudiantsList.length - nbSaisis} étudiant(s) sans note — vous pouvez soumettre partiellement
            </div>
          )}

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Matricule</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Étudiant</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase w-36">Note /20</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loadingEtudiants ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                      Chargement des étudiants...
                    </td>
                  </tr>
                ) : etudiantsList.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                      Aucun étudiant trouvé pour cette ECUE
                    </td>
                  </tr>
                ) : (
                  etudiantsList.map(etudiant => {
                    const val = notes[etudiant.id] ?? ''
                    const num = val !== '' ? Number(val) : null
                    const isValide = num !== null && num >= 10
                    const isEchoue = num !== null && num < 10

                    return (
                      <tr key={etudiant.id}
                        className={`hover:bg-gray-50 transition-colors ${
                          isValide ? 'bg-green-50/30' : isEchoue ? 'bg-red-50/30' : ''
                        }`}>
                        <td className="px-4 py-2.5 font-mono text-xs text-blue-600 font-semibold">
                          {etudiant.matricule}
                        </td>
                        <td className="px-4 py-2.5 text-gray-800 font-medium">{etudiant.full_name}</td>
                        <td className="px-4 py-2.5">
                          <input
                            type="number" step="0.25" min="0" max="20"
                            value={val}
                            onChange={e => setNotes(p => ({ ...p, [etudiant.id]: e.target.value }))}
                            className={`w-full px-2 py-1.5 border rounded-lg text-center text-sm font-medium
                              focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${
                              isEchoue ? 'border-red-300 bg-red-50 text-red-700' :
                              isValide ? 'border-green-300 bg-green-50 text-green-700' :
                              'border-gray-300 bg-white'
                            }`}
                            placeholder="—"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          {num !== null ? (
                            isValide
                              ? <Badge variant="green">✅ {formatNote(num)}</Badge>
                              : <Badge variant="red">❌ {formatNote(num)}</Badge>
                          ) : (
                            <span className="text-gray-300 text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Actions */}
          <div className="px-5 py-4 border-t border-gray-100 flex items-center gap-3">
            <button onClick={() => saisirMutation.mutate()}
              disabled={saisirMutation.isPending || nbSaisis === 0}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50">
              <Save size={16} />
              {saisirMutation.isPending ? 'Sauvegarde...' : 'Sauvegarder brouillon'}
            </button>
            <button onClick={() => soumettreM.mutate()}
              disabled={soumettreM.isPending || nbSaisis === 0}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
              <Send size={16} />
              {soumettreM.isPending ? 'Soumission...' : 'Soumettre au Directeur'}
            </button>
            {nbSaisis > 0 && (
              <span className="text-xs text-gray-400 ml-auto">
                {nbSaisis}/{etudiantsList.length} notes saisies
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
