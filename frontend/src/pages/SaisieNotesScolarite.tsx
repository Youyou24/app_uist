/**
 * Saisie Notes — Scolarité
 * La Scolarité peut saisir des notes pour toutes les ECUEs du campus
 * (même logique que SaisieNotes enseignant mais sans filtre par enseignant)
 */

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Send, Save, AlertTriangle } from 'lucide-react'
import { notesAPI } from '@/services/api'
import api from '@/lib/axios'
import { Badge } from '@/components/ui/Badge'
import { formatNote } from '@/lib/utils'
import toast from 'react-hot-toast'

interface ECUEItem {
  id: string
  code_ecue: string
  intitule: string
  credits: number
  semestre: number
  ue_code: string
  filiere_code: string
  enseignant_nom: string | null
}

interface EtudiantItem {
  id: string
  matricule: string
  etudiant_nom: string
}

interface Filiere {
  id: string
  code: string
  nom: string
  grade: string
}

interface EtudiantProfileLite {
  id: string
  utilisateur: { id: string; matricule: string; full_name: string }
  filiere: string
  filiere_code: string
  niveau_actuel: string
  situation: string
}

// Scolarité ne saisit que les notes d'examens et de session de rattrapage.
// Les contrôles continus (DS1, DS2, TP, Projet) sont saisis par les enseignants.
const TYPES_EVAL = ['Examen', 'Rattrapage']

const NIVEAUX_PAR_GRADE: Record<string, string[]> = {
  LICENCE: ['L1', 'L2', 'L3'],
  MASTER: ['M1', 'M2'],
  BTS: ['BTS1', 'BTS2'],
}

export default function SaisieNotesScolarite() {
  const qc = useQueryClient()
  // Sélection en cascade : Filière → Niveau → ECUE → Type évaluation
  const [filiereId, setFiliereId] = useState('')
  const [niveau, setNiveau] = useState('')
  const [ecueId, setEcueId] = useState('')
  const [typeEval, setTypeEval] = useState('Examen')
  const [coefficient, setCoefficient] = useState(1)
  const [notes, setNotes] = useState<Record<string, string>>({})

  // Filières actives du campus
  const { data: filieres } = useQuery({
    queryKey: ['filieres-saisie-notes'],
    queryFn: async () => {
      const r = await api.get('/academic/filieres/?est_active=true')
      return (r.data as { results: Filiere[] }).results ?? []
    },
  })
  const filiereSelectionnee = (filieres ?? []).find(f => f.id === filiereId)
  const niveauxDispos = filiereSelectionnee
    ? NIVEAUX_PAR_GRADE[filiereSelectionnee.grade] ?? []
    : []

  // Toutes les ECUEs du campus (filtrées localement par filière + semestre du niveau)
  const { data: ecuesData, isLoading: loadingEcues } = useQuery({
    queryKey: ['ecues-campus-scolarite'],
    queryFn: async () => {
      const r = await api.get('/maquettes/campus/ecues_disponibles/')
      return (r.data as { results: ECUEItem[] }).results ?? []
    },
  })

  // Étudiants de la classe (filière + niveau) — la "liste de classe"
  const { data: etudiants, isLoading: loadingEtudiants } = useQuery({
    queryKey: ['classe-etudiants', filiereId, niveau],
    queryFn: async () => {
      const params: Record<string, string> = {
        filiere: filiereId,
        niveau_actuel: niveau,
        situation: 'ACTIF',
      }
      const r = await api.get('/auth/etudiants/', { params })
      return (r.data as { results: EtudiantProfileLite[] }).results
        .map(p => ({
          id: p.utilisateur.id,
          matricule: p.utilisateur.matricule,
          etudiant_nom: p.utilisateur.full_name,
        })) ?? []
    },
    enabled: !!filiereId && !!niveau,
  })

  // Notes existantes
  const { data: notesExistantes } = useQuery({
    queryKey: ['notes-existantes-scolarite', ecueId, typeEval],
    queryFn: async () => {
      const r = await notesAPI.list({ ecue: ecueId, type_evaluation: typeEval })
      const map: Record<string, string> = {}
      ;(r.data as { results: { etudiant: string; valeur: number }[] }).results
        .forEach(n => { map[n.etudiant] = String(n.valeur) })
      return map
    },
    enabled: !!ecueId && !!typeEval,
  })

  useEffect(() => {
    if (notesExistantes) setNotes(notesExistantes)
  }, [notesExistantes])

  useEffect(() => { setNotes({}) }, [ecueId, typeEval])

  const saisirMutation = useMutation({
    mutationFn: () => {
      const payload = Object.entries(notes)
        .filter(([, v]) => v !== '')
        .map(([etudiant_id, valeur]) => ({ etudiant_id, valeur: parseFloat(valeur) }))
      if (!payload.length) throw new Error('Aucune note à sauvegarder')
      return notesAPI.saisirBulk({ ecue_id: ecueId, type_evaluation: typeEval, coefficient, notes: payload })
    },
    onSuccess: (r: { data: { notes_traitees: number } }) => {
      toast.success(`${r.data.notes_traitees} note(s) sauvegardée(s)`)
      qc.invalidateQueries({ queryKey: ['notes-existantes-scolarite', ecueId, typeEval] })
    },
    onError: (e: Error) => toast.error(e.message || 'Erreur'),
  })

  const soumettreM = useMutation({
    mutationFn: () => notesAPI.soumettreECUE(ecueId, typeEval),
    onSuccess: () => toast.success('Notes soumises au Directeur'),
    onError: () => toast.error('Erreur lors de la soumission'),
  })

  // ECUE de la classe : filtrée par filière (semestre déduit du niveau si possible)
  const ecuesToutes = ecuesData ?? []
  const ecues = filiereSelectionnee
    ? ecuesToutes.filter(e => e.filiere_code === filiereSelectionnee.code)
    : []
  const etudiantsList = etudiants ?? []
  const ecueSelectionnee = ecues.find(e => e.id === ecueId)

  // Reset enchaîné des sélecteurs
  const onChangeFiliere = (id: string) => {
    setFiliereId(id)
    setNiveau('')
    setEcueId('')
    setNotes({})
  }
  const onChangeNiveau = (n: string) => {
    setNiveau(n)
    setEcueId('')
    setNotes({})
  }

  const valeursRenseignees = Object.values(notes).filter(v => v !== '').map(Number)
  const nbSaisis = valeursRenseignees.length
  const moyenne = nbSaisis ? (valeursRenseignees.reduce((a, b) => a + b, 0) / nbSaisis).toFixed(2) : null

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-800">Saisie des Notes</h1>

      {/* Sélection Classe + ECUE */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <div>
          <h2 className="font-semibold text-gray-700">Classe à évaluer</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Saisie par classe : choisissez d'abord la filière et le niveau, puis l'ECUE.
            La grille affichera uniquement les étudiants inscrits dans cette classe.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. Filière */}
          <div>
            <label htmlFor="select-filiere" className="block text-sm font-medium text-gray-700 mb-1">
              Filière <span className="text-red-500">*</span>
            </label>
            <select id="select-filiere" value={filiereId}
              onChange={e => onChangeFiliere(e.target.value)}
              title="Filière de la classe"
              aria-label="Filière de la classe"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Sélectionner une filière...</option>
              {(filieres ?? []).map(f => (
                <option key={f.id} value={f.id}>{f.code} — {f.nom}</option>
              ))}
            </select>
          </div>

          {/* 2. Niveau */}
          <div>
            <label htmlFor="select-niveau" className="block text-sm font-medium text-gray-700 mb-1">
              Niveau <span className="text-red-500">*</span>
            </label>
            <select id="select-niveau" value={niveau}
              onChange={e => onChangeNiveau(e.target.value)}
              disabled={!filiereId}
              title="Niveau d'étude"
              aria-label="Niveau d'étude"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-400">
              <option value="">{filiereId ? 'Sélectionner un niveau...' : 'Choisir la filière d\'abord'}</option>
              {niveauxDispos.map(n => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>

          {/* 3. Effectif classe (lecture seule) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Effectif de la classe</label>
            <div className="px-3 py-2 border border-gray-200 bg-gray-50 rounded-lg text-sm text-gray-700">
              {!filiereId || !niveau
                ? <span className="text-gray-400">—</span>
                : loadingEtudiants
                  ? 'Chargement…'
                  : `${etudiantsList.length} étudiant(s) inscrit(s)`}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 4. ECUE */}
          <div>
            <label htmlFor="select-ecue" className="block text-sm font-medium text-gray-700 mb-1">
              ECUE <span className="text-red-500">*</span>
            </label>
            {loadingEcues ? (
              <div className="py-2 text-sm text-gray-400">Chargement...</div>
            ) : (
              <select id="select-ecue" value={ecueId} onChange={e => setEcueId(e.target.value)}
                disabled={!filiereId || !niveau}
                title="ECUE à évaluer"
                aria-label="ECUE à évaluer"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-400">
                <option value="">
                  {!filiereId || !niveau ? 'Choisir filière + niveau d\'abord' : 'Sélectionner une ECUE...'}
                </option>
                {ecues.map(e => (
                  <option key={e.id} value={e.id}>
                    S{e.semestre} · {e.code_ecue} — {e.intitule}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div>
            <label htmlFor="select-type-eval" className="block text-sm font-medium text-gray-700 mb-1">
              Type d'évaluation
            </label>
            <select id="select-type-eval" value={typeEval} onChange={e => setTypeEval(e.target.value)}
              aria-label="Type d'évaluation"
              title="Type d'évaluation"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {TYPES_EVAL.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="input-coefficient" className="block text-sm font-medium text-gray-700 mb-1">
              Coefficient
            </label>
            <input id="input-coefficient" type="number" step="0.25" min="0.5" max="5" value={coefficient}
              onChange={e => setCoefficient(Number(e.target.value))}
              aria-label="Coefficient de l'évaluation"
              title="Coefficient de l'évaluation"
              placeholder="1"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>
        {ecueSelectionnee && (
          <div className="mt-3 p-3 bg-blue-50 rounded-lg text-xs text-blue-700 flex items-center gap-3">
            <span className="font-mono font-bold">{ecueSelectionnee.code_ecue}</span>
            <span>{ecueSelectionnee.intitule}</span>
            <Badge variant="blue">{ecueSelectionnee.credits} crédits</Badge>
            {ecueSelectionnee.enseignant_nom && <span>· {ecueSelectionnee.enseignant_nom}</span>}
          </div>
        )}
      </div>

      {/* Grille de saisie */}
      {ecueId && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-gray-800">Grille — {typeEval}</h2>
              <p className="text-sm text-gray-500">
                {loadingEtudiants ? 'Chargement...' : `${etudiantsList.length} étudiant(s)`}
                {nbSaisis > 0 && ` · ${nbSaisis} note(s) · Moy: ${moyenne}/20`}
              </p>
            </div>
          </div>

          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Matricule</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Étudiant</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase w-36">Note /20</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Résultat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loadingEtudiants ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">Chargement...</td></tr>
              ) : etudiantsList.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                  <AlertTriangle size={20} className="mx-auto mb-2 text-orange-400" />
                  Aucun étudiant inscrit — inscrivez des étudiants d'abord
                </td></tr>
              ) : (
                etudiantsList.map(etudiant => {
                  const val = notes[etudiant.id] ?? ''
                  const num = val !== '' ? Number(val) : null
                  return (
                    <tr key={etudiant.id} className={`hover:bg-gray-50 ${num !== null && num >= 10 ? 'bg-green-50/20' : num !== null ? 'bg-red-50/20' : ''}`}>
                      <td className="px-4 py-2.5 font-mono text-xs text-blue-600 font-semibold">{etudiant.matricule}</td>
                      <td className="px-4 py-2.5 text-gray-800">{etudiant.etudiant_nom}</td>
                      <td className="px-4 py-2.5">
                        <input
                          type="number" step="0.25" min="0" max="20" value={val}
                          onChange={e => setNotes(p => ({ ...p, [etudiant.id]: e.target.value }))}
                          className={`w-full px-2 py-1.5 border rounded-lg text-center text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                            num !== null && num < 10 ? 'border-red-300 bg-red-50 text-red-700' :
                            num !== null ? 'border-green-300 bg-green-50 text-green-700' :
                            'border-gray-300'
                          }`}
                          placeholder="—"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {num !== null ? (
                          num >= 10
                            ? <Badge variant="green">✅ {formatNote(num)}</Badge>
                            : <Badge variant="red">❌ {formatNote(num)}</Badge>
                        ) : <span className="text-gray-300 text-xs">—</span>}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>

          <div className="px-5 py-4 border-t border-gray-100 flex items-center gap-3">
            <button type="button" onClick={() => saisirMutation.mutate()}
              disabled={saisirMutation.isPending || nbSaisis === 0}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50">
              <Save size={16} />
              {saisirMutation.isPending ? 'Sauvegarde...' : 'Sauvegarder brouillon'}
            </button>
            <button type="button" onClick={() => soumettreM.mutate()}
              disabled={soumettreM.isPending || nbSaisis === 0}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
              <Send size={16} />
              {soumettreM.isPending ? 'Soumission...' : 'Soumettre au Directeur'}
            </button>
            {nbSaisis > 0 && (
              <span className="text-xs text-gray-400 ml-auto">{nbSaisis}/{etudiantsList.length} notes saisies</span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
