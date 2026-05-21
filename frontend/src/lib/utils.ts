import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { CREDITS_MIN_SEMESTRE } from '@/types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Couleur barre crédits CAMES: vert ≥30, orange 24-29, rouge <24 */
export function getCreditColor(acquis: number, total: number = CREDITS_MIN_SEMESTRE): string {
  const pct = total > 0 ? (acquis / total) * 100 : 0
  if (acquis >= CREDITS_MIN_SEMESTRE) return 'text-green-600'
  if (pct >= 80) return 'text-orange-500'
  return 'text-red-600'
}

export function getCreditBgColor(acquis: number): string {
  if (acquis >= CREDITS_MIN_SEMESTRE) return 'bg-green-500'
  if (acquis >= 24) return 'bg-orange-400'  // 80% de 30
  return 'bg-red-500'
}

export function formatNote(note: number | null): string {
  if (note === null || note === undefined) return '-'
  return note.toFixed(2)
}

export function getMention(moyenne: number | null): string {
  if (!moyenne) return ''
  if (moyenne >= 20) return 'Excellente'
  if (moyenne >= 16) return 'Très Bien'
  if (moyenne >= 14) return 'Bien'
  if (moyenne >= 12) return 'Assez Bien'
  if (moyenne >= 10) return 'Passable'
  return 'Ajourné'
}

export function getMentionColor(moyenne: number | null): string {
  if (!moyenne) return 'text-gray-500'
  if (moyenne >= 16) return 'text-purple-600'
  if (moyenne >= 14) return 'text-blue-600'
  if (moyenne >= 12) return 'text-green-600'
  if (moyenne >= 10) return 'text-yellow-600'
  return 'text-red-600'
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric'
  })
}

export function formatMontant(montant: number): string {
  return new Intl.NumberFormat('fr-CI', {
    style: 'currency', currency: 'XOF', minimumFractionDigits: 0
  }).format(montant)
}
