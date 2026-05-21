import { cn } from '@/lib/utils'

interface ProgressBarProps {
  /** Pourcentage 0-100 */
  value: number
  /** Classe Tailwind pour la couleur de la barre (bg-blue-500, etc.) */
  color?: string
  /** Hauteur Tailwind (h-1, h-1.5, h-2…) */
  height?: string
  /** Classe(s) additionnelle(s) pour le track */
  trackClassName?: string
}

/**
 * Barre de progression générique.
 *
 * Le `width: ${value}%` est un usage légitime d'inline style :
 * Tailwind ne peut pas pré-générer une classe pour une valeur calculée
 * au runtime. Le pattern est isolé ici pour limiter la duplication.
 */
export function ProgressBar({
  value,
  color = 'bg-blue-500',
  height = 'h-2',
  trackClassName,
}: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div className={cn(height, 'bg-gray-100 rounded-full overflow-hidden', trackClassName)}>
      <div
        className={cn('h-full rounded-full transition-all', color)}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
