/**
 * Espace Parent - E11-S05
 * Suivi enfants liés: notes, EDT, bulletins, finances
 */

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/authStore'
import api from '@/lib/axios'
import { CreditBar } from '@/components/ui/CreditBar'
import { Badge } from '@/components/ui/Badge'
import { formatNote, getMention, getMentionColor, formatMontant } from '@/lib/utils'
import { CREDITS_MIN_SEMESTRE } from '@/types'

interface Enfant {
  id: string  // EtudiantProfile ID
  utilisateur_id: string  // Utilisateur ID (pour filtres API)
  matricule: string
  full_name: string
  photo: string | null
  filiere_code: string
  filiere_nom: string
  niveau_actuel: string
  situation: string
  situation_display: string
}

export default function EspaceParent() {
  const { user } = useAuthStore()
  const [enfantSelectionne, setEnfantSelectionne] = useState<Enfant | null>(null)
  const [onglet, setOnglet] = useState<'notes' | 'edt' | 'credits' | 'finances' | 'bulletins'>('notes')

  // Enfants liés au parent
  const { data: liensData } = useQuery({
    queryKey: ['mes-enfants'],
    queryFn: () => api.get('/auth/liens-parents/').then((r: {
      data: {
        results: {
          etudiant: string
          etudiant_utilisateur_id: string
          etudiant_nom: string
          etudiant_matricule: string
          filiere_code: string
          filiere_nom: string
          niveau_actuel: string
          situation: string
          situation_display: string
        }[]
      }
    }) =>
      r.data.results.map(l => ({
        id: l.etudiant,
        utilisateur_id: l.etudiant_utilisateur_id,
        matricule: l.etudiant_matricule,
        full_name: l.etudiant_nom,
        photo: null,
        filiere_code: l.filiere_code,
        filiere_nom: l.filiere_nom,
        niveau_actuel: l.niveau_actuel,
        situation: l.situation,
        situation_display: l.situation_display,
      } as Enfant))
    ),
  })

  const enfants = liensData ?? []

  // Sélectionner automatiquement le premier enfant
  if (enfants.length > 0 && !enfantSelectionne) {
    setEnfantSelectionne(enfants[0])
  }

  // Notes de l'enfant sélectionné
  const { data: notesData } = useQuery({
    queryKey: ['notes-enfant', enfantSelectionne?.utilisateur_id],
    queryFn: () => api.get(`/notes/?statut=VALIDEE&etudiant=${enfantSelectionne!.utilisateur_id}`)
      .then((r: { data: { results: { id: string; ecue_code: string; ecue_intitule: string; ecue_credits: number; valeur: number; type_evaluation: string }[] } }) => r.data.results),
    enabled: !!enfantSelectionne?.utilisateur_id,
  })

  // Dossier académique
  const { data: dossier } = useQuery({
    queryKey: ['dossier-enfant', enfantSelectionne?.utilisateur_id],
    queryFn: () => api.get(`/credits/dossiers/?etudiant=${enfantSelectionne!.utilisateur_id}`)
      .then((r: { data: { results: { id: string; credits_acquis_s1: number; credits_total_s1: number; credits_acquis_s2: number; credits_total_s2: number; moyenne_s1: number | null; moyenne_s2: number | null; decision: string; decision_display: string; taux_reussite: number }[] } }) => r.data.results[0]),
    enabled: !!enfantSelectionne?.utilisateur_id,
  })

  // Finances
  const { data: financeData } = useQuery({
    queryKey: ['finance-enfant', enfantSelectionne?.utilisateur_id],
    queryFn: () => api.get(`/finance/dossiers/?etudiant=${enfantSelectionne!.utilisateur_id}`)
      .then((r: { data: { results: { montant_du: number; montant_paye: number; solde_restant: number; taux_paiement: number; statut_display: string }[] } }) => r.data.results[0]),
    enabled: !!enfantSelectionne?.utilisateur_id,
  })

  const notes = notesData ?? []

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Espace Parent</h1>
        <p className="text-sm text-gray-500">Bonjour {user?.first_name} — Suivi de vos enfants</p>
      </div>

      {enfants.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400">
          <p>Aucun enfant lié à votre compte.</p>
          <p className="text-sm mt-1">Contactez la scolarité pour établir le lien parental.</p>
        </div>
      )}

      {enfants.length > 0 && (
        <>
          {/* Sélection enfant */}
          {enfants.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {enfants.map((e: Enfant) => (
                <button key={e.id} onClick={() => setEnfantSelectionne(e)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border whitespace-nowrap transition-all ${
                    enfantSelectionne?.id === e.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}>
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">
                    {e.full_name[0]}
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium text-gray-800">{e.full_name}</p>
                    <p className="text-xs text-gray-500">{e.filiere_code} · {e.niveau_actuel}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Fiche enfant */}
          {enfantSelectionne && (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              {/* Header enfant */}
              <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-lg">
                  {enfantSelectionne.full_name[0]}
                </div>
                <div>
                  <h2 className="font-semibold text-gray-800">{enfantSelectionne.full_name}</h2>
                  <p className="text-sm text-gray-500">
                    {enfantSelectionne.matricule} · {enfantSelectionne.filiere_nom} · {enfantSelectionne.niveau_actuel}
                  </p>
                </div>
                <div className="ml-auto">
                  <Badge variant={enfantSelectionne.situation === 'ACTIF' ? 'green' : 'orange'}>
                    {enfantSelectionne.situation_display}
                  </Badge>
                </div>
              </div>

              {/* Onglets */}
              <div className="flex border-b border-gray-100">
                {[
                  { key: 'notes', label: 'Notes' },
                  { key: 'edt', label: 'Emploi du Temps' },
                  { key: 'credits', label: 'Crédits' },
                  { key: 'finances', label: 'Finances' },
                  { key: 'bulletins', label: 'Bulletins' },
                ].map(tab => (
                  <button key={tab.key} onClick={() => setOnglet(tab.key as typeof onglet)}
                    className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                      onglet === tab.key ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}>
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-5">
                {/* Notes */}
                {onglet === 'notes' && (
                  <div className="space-y-3">
                    {notes.length === 0 ? (
                      <p className="text-gray-400 text-sm text-center py-4">Aucune note validée</p>
                    ) : (
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-3 py-2 text-left text-gray-600">ECUE</th>
                            <th className="px-3 py-2 text-left text-gray-600">Évaluation</th>
                            <th className="px-3 py-2 text-center text-gray-600">Note</th>
                            <th className="px-3 py-2 text-center text-gray-600">Crédits</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {notes.map((n: { id: string; ecue_code: string; ecue_intitule: string; ecue_credits: number; valeur: number; type_evaluation: string }) => (
                            <tr key={n.id}>
                              <td className="px-3 py-2">
                                <p className="font-mono text-xs text-blue-600">{n.ecue_code}</p>
                                <p className="text-xs text-gray-500">{n.ecue_intitule}</p>
                              </td>
                              <td className="px-3 py-2 text-gray-600 text-xs">{n.type_evaluation}</td>
                              <td className="px-3 py-2 text-center">
                                <span className={`font-bold ${n.valeur >= 10 ? 'text-green-600' : 'text-red-600'}`}>
                                  {formatNote(n.valeur)}/20
                                </span>
                              </td>
                              <td className="px-3 py-2 text-center text-gray-500 text-xs">{n.ecue_credits}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}

                {/* EDT */}
                {onglet === 'edt' && (
                  <EDTEnfant enfantId={enfantSelectionne.utilisateur_id} />
                )}

                {/* Crédits */}
                {onglet === 'credits' && dossier && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <h4 className="text-sm font-medium text-gray-600 mb-2">Semestre 1</h4>
                        <CreditBar acquis={dossier.credits_acquis_s1} total={dossier.credits_total_s1 || CREDITS_MIN_SEMESTRE} />
                        {dossier.moyenne_s1 && (
                          <p className={`text-sm mt-1 ${getMentionColor(dossier.moyenne_s1)}`}>
                            Moy: {formatNote(dossier.moyenne_s1)} — {getMention(dossier.moyenne_s1)}
                          </p>
                        )}
                      </div>
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <h4 className="text-sm font-medium text-gray-600 mb-2">Semestre 2</h4>
                        <CreditBar acquis={dossier.credits_acquis_s2} total={dossier.credits_total_s2 || CREDITS_MIN_SEMESTRE} />
                        {dossier.moyenne_s2 && (
                          <p className={`text-sm mt-1 ${getMentionColor(dossier.moyenne_s2)}`}>
                            Moy: {formatNote(dossier.moyenne_s2)} — {getMention(dossier.moyenne_s2)}
                          </p>
                        )}
                      </div>
                    </div>
                    {dossier.decision !== 'EN_COURS' && (
                      <div className={`p-3 rounded-lg border text-sm ${
                        dossier.decision === 'PASSAGE_DEFINITIF' ? 'bg-green-50 border-green-200 text-green-700' :
                        dossier.decision === 'PASSAGE_AVEC_DETTES' ? 'bg-orange-50 border-orange-200 text-orange-700' :
                        'bg-red-50 border-red-200 text-red-700'
                      }`}>
                        <strong>Décision :</strong> {dossier.decision_display} — {dossier.taux_reussite}% de réussite
                      </div>
                    )}
                  </div>
                )}

                {/* Finances */}
                {onglet === 'finances' && (
                  <div>
                    {financeData ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-3">
                          {[
                            { label: 'Total dû', value: formatMontant(financeData.montant_du), color: 'text-gray-800' },
                            { label: 'Payé', value: formatMontant(financeData.montant_paye), color: 'text-green-600' },
                            { label: 'Restant', value: formatMontant(financeData.solde_restant), color: financeData.solde_restant > 0 ? 'text-red-600' : 'text-green-600' },
                          ].map(s => (
                            <div key={s.label} className="p-3 bg-gray-50 rounded-lg text-center">
                              <p className="text-xs text-gray-500">{s.label}</p>
                              <p className={`font-bold text-sm ${s.color}`}>{s.value}</p>
                            </div>
                          ))}
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full">
                          <div className={`h-full rounded-full ${financeData.taux_paiement >= 100 ? 'bg-green-500' : 'bg-orange-400'}`}
                            style={{ width: `${Math.min(100, financeData.taux_paiement)}%` }} />
                        </div>
                        <p className="text-sm text-center text-gray-600">
                          {financeData.taux_paiement}% payé — {financeData.statut_display}
                        </p>
                      </div>
                    ) : (
                      <p className="text-gray-400 text-sm text-center py-4">Aucun dossier financier</p>
                    )}
                  </div>
                )}

                {/* Bulletins */}
                {onglet === 'bulletins' && (
                  <BulletinsEnfant enfantId={enfantSelectionne.utilisateur_id} />
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function BulletinsEnfant({ enfantId }: { enfantId: string }) {
  const { data } = useQuery({
    queryKey: ['bulletins-enfant', enfantId],
    queryFn: () => api.get(`/reporting/bulletins/?etudiant=${enfantId}&statut=PUBLIE`)
      .then((r: { data: { results: { id: string; semestre: number; moyenne: number | null; credits_acquis: number; credits_total: number; mention: string; statut_display: string }[] } }) => r.data.results),
  })

  const bulletins = data ?? []

  if (bulletins.length === 0) {
    return <p className="text-gray-400 text-sm text-center py-4">Aucun bulletin publié</p>
  }

  return (
    <div className="space-y-2">
      {bulletins.map((b: { id: string; semestre: number; moyenne: number | null; credits_acquis: number; credits_total: number; mention: string; statut_display: string }) => (
        <div key={b.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
          <div>
            <p className="font-medium text-gray-800 text-sm">Semestre {b.semestre}</p>
            <p className="text-xs text-gray-500">
              Moy: {b.moyenne ? formatNote(b.moyenne) : '—'}/20 · {b.credits_acquis}/{b.credits_total} crédits · {b.mention}
            </p>
          </div>
          <Badge variant="green">{b.statut_display}</Badge>
        </div>
      ))}
    </div>
  )
}

interface EDTItem {
  id: string
  ecue_code: string
  ecue_intitule: string
  jour: string
  jour_display: string
  heure_debut: string
  heure_fin: string
  type_cours: string
  type_cours_display: string
  salle_code: string | null
  enseignant_nom: string | null
}

const JOURS = ['LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI']
const JOURS_LABELS: Record<string, string> = {
  LUNDI: 'Lundi', MARDI: 'Mardi', MERCREDI: 'Mercredi',
  JEUDI: 'Jeudi', VENDREDI: 'Vendredi', SAMEDI: 'Samedi',
}

const TYPE_COLORS: Record<string, string> = {
  CM: 'bg-blue-100 text-blue-700',
  TD: 'bg-green-100 text-green-700',
  TP: 'bg-purple-100 text-purple-700',
}

function EDTEnfant({ enfantId }: { enfantId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['edt-enfant', enfantId],
    queryFn: () => api.get(`/scheduling/edt/?etudiant=${enfantId}`)
      .then((r: { data: { results: EDTItem[] } }) => r.data.results),
  })

  const edt = data ?? []
  const parJour = JOURS.reduce((acc, j) => {
    acc[j] = edt.filter(e => e.jour === j).sort((a, b) => a.heure_debut.localeCompare(b.heure_debut))
    return acc
  }, {} as Record<string, EDTItem[]>)

  const joursActifs = JOURS.filter(j => parJour[j].length > 0)

  if (isLoading) {
    return <p className="text-gray-400 text-sm text-center py-4">Chargement...</p>
  }

  if (edt.length === 0) {
    return (
      <div className="text-center py-6">
        <p className="text-gray-500 font-medium">Emploi du temps non disponible</p>
        <p className="text-sm text-gray-400 mt-1">
          L'emploi du temps n'a pas encore été publié par l'administration.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {joursActifs.map(jour => (
        <div key={jour} className="border border-gray-200 rounded-lg overflow-hidden">
          <div className="px-3 py-2 bg-gray-50 border-b border-gray-200">
            <span className="font-medium text-sm text-gray-700">{JOURS_LABELS[jour]}</span>
            <span className="text-xs text-gray-500 ml-2">({parJour[jour].length} cours)</span>
          </div>
          <div className="divide-y divide-gray-100">
            {parJour[jour].map(item => (
              <div key={item.id} className="flex items-center gap-3 px-3 py-2">
                <div className="text-xs text-gray-500 w-20 shrink-0">
                  {item.heure_debut.slice(0, 5)}–{item.heure_fin.slice(0, 5)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-blue-700">{item.ecue_code}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${TYPE_COLORS[item.type_cours] ?? 'bg-gray-100 text-gray-600'}`}>
                      {item.type_cours}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 truncate">{item.ecue_intitule}</p>
                  {item.enseignant_nom && (
                    <p className="text-xs text-gray-500">{item.enseignant_nom}</p>
                  )}
                  {item.salle_code && (
                    <p className="text-xs text-gray-400">Salle {item.salle_code}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
