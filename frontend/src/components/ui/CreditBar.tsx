import { cn } from '@/lib/utils'
import { CREDITS_MIN_SEMESTRE } from '@/types'
import { ProgressBar } from './ProgressBar'

interface CreditBarProps {
  /** Crédits actuellement acquis/définis */
  acquis: number
  /** Total attendu (30 pour CAMES) */
  total?: number
  label?: string
  showAlert?: boolean
  className?: string
}

const SEUIL_CAMES = CREDITS_MIN_SEMESTRE  // 30 crédits/semestre (CAMES CI)

/**
 * Barre de progression crédits CAMES
 * - Vert : acquis === total (exactement 30 — CAMES CI)
 * - Orange : acquis < total (insuffisant)
 * - Rouge : acquis > total (dépassement — erreur)
 */
export function CreditBar({ acquis, total = SEUIL_CAMES, label, showAlert = true, className }: CreditBarProps) {
  const depasse = acquis > total
  const valide = acquis === total
  const insuffisant = acquis < total

  // Largeur de la barre : cap à 100% visuellement, mais on signale le dépassement
  const pct = total > 0 ? Math.min(100, (acquis / total) * 100) : 0

  const barColor = depasse ? 'bg-red-500' : valide ? 'bg-green-500' : acquis >= total * 0.8 ? 'bg-orange-400' : 'bg-red-400'
  const textColor = depasse ? 'text-red-600' : valide ? 'text-green-600' : 'text-orange-600'

  return (
    <div className={cn('space-y-1', className)}>
      {label && (
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">{label}</span>
          <span className={cn('font-semibold', textColor)}>
            {acquis}/{total} crédits
            {valide && ' ✅'}
            {depasse && ' ⛔'}
          </span>
        </div>
      )}
      <ProgressBar value={pct} color={barColor} trackClassName="bg-gray-200" />
      {showAlert && depasse && (
        <p className="text-xs text-red-600 font-medium">
          ⛔ Dépassement de {acquis - total} crédit{acquis - total > 1 ? 's' : ''} — le total doit être exactement {total}
        </p>
      )}
      {showAlert && insuffisant && acquis > 0 && (
        <p className="text-xs text-orange-600">
          ⚠️ Il manque {total - acquis} crédit{total - acquis > 1 ? 's' : ''} pour atteindre {total} (règle CAMES)
        </p>
      )}
      {showAlert && acquis === 0 && (
        <p className="text-xs text-gray-400">Aucune UE définie pour ce semestre</p>
      )}
    </div>
  )
}
