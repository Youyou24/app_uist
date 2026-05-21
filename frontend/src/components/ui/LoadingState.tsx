/**
 * LoadingState — Skeleton/spinner cohérent pour tous les écrans
 */

interface LoadingStateProps {
  message?: string
  rows?: number   // Nombre de lignes skeleton
  compact?: boolean
}

export function LoadingState({ message = 'Chargement...', rows = 4, compact = false }: LoadingStateProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-400 py-4 justify-center">
        <span className="w-4 h-4 border-2 border-blue-300 border-t-blue-600 rounded-full animate-spin" />
        {message}
      </div>
    )
  }

  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-gray-200 rounded-lg shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3 bg-gray-200 rounded w-1/3" />
            <div className="h-2.5 bg-gray-100 rounded w-2/3" />
          </div>
          <div className="w-16 h-6 bg-gray-100 rounded-full" />
        </div>
      ))}
      <p className="text-center text-xs text-gray-400 pt-1">{message}</p>
    </div>
  )
}

export function TableSkeleton({ cols = 5, rows = 5 }: { cols?: number; rows?: number }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden animate-pulse">
      {/* Header */}
      <div className="grid gap-3 px-4 py-3 bg-gray-50 border-b border-gray-200"
        style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-3 bg-gray-200 rounded" />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="grid gap-3 px-4 py-3 border-b border-gray-100 last:border-0"
          style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: cols }).map((_, j) => (
            <div key={j} className="h-3 bg-gray-100 rounded" style={{ width: `${60 + Math.random() * 40}%` }} />
          ))}
        </div>
      ))}
    </div>
  )
}
