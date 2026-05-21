/**
 * EmptyState — État vide cohérent pour toutes les listes/tableaux
 */

import { type LucideIcon, Inbox, Users, BookOpen, Calendar, FileText, GraduationCap } from 'lucide-react'

type EmptyVariant = 'default' | 'users' | 'documents' | 'edt' | 'notes' | 'maquettes'

const VARIANT_CONFIG: Record<EmptyVariant, { icon: LucideIcon; label: string }> = {
  default:    { icon: Inbox,          label: 'Aucun élément trouvé' },
  users:      { icon: Users,          label: 'Aucun utilisateur trouvé' },
  documents:  { icon: BookOpen,       label: 'Aucun document disponible' },
  edt:        { icon: Calendar,       label: "Aucun créneau d'EDT disponible" },
  notes:      { icon: GraduationCap,  label: 'Aucune note disponible' },
  maquettes:  { icon: FileText,       label: 'Aucune maquette disponible' },
}

interface EmptyStateProps {
  variant?: EmptyVariant
  title?: string
  description?: string
  action?: React.ReactNode
}

export function EmptyState({ variant = 'default', title, description, action }: EmptyStateProps) {
  const cfg = VARIANT_CONFIG[variant]
  const Icon = cfg.icon

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mb-3">
        <Icon size={24} className="text-gray-400" />
      </div>
      <p className="text-gray-600 font-medium">{title ?? cfg.label}</p>
      {description && <p className="text-sm text-gray-400 mt-1 max-w-xs">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
