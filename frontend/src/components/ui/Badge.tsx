import { cn } from '@/lib/utils'

interface BadgeProps {
  children: React.ReactNode
  variant?: 'green' | 'orange' | 'red' | 'blue' | 'gray' | 'purple'
  className?: string
}

const variants = {
  green: 'bg-green-100 text-green-700 border-green-200',
  orange: 'bg-orange-100 text-orange-700 border-orange-200',
  red: 'bg-red-100 text-red-700 border-red-200',
  blue: 'bg-blue-100 text-blue-700 border-blue-200',
  gray: 'bg-gray-100 text-gray-600 border-gray-200',
  purple: 'bg-purple-100 text-purple-700 border-purple-200',
}

export function Badge({ children, variant = 'gray', className }: BadgeProps) {
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border',
      variants[variant],
      className
    )}>
      {children}
    </span>
  )
}

export function statutMaquetteBadge(statut: string) {
  const map: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
    BROUILLON: { label: 'Brouillon', variant: 'gray' },
    PUBLIEE: { label: 'Publiée', variant: 'green' },
    ARCHIVEE: { label: 'Archivée', variant: 'orange' },
    ACTIVE: { label: 'Active', variant: 'green' },
    CLOTUREE: { label: 'Clôturée', variant: 'purple' },
  }
  const info = map[statut] ?? { label: statut, variant: 'gray' as const }
  return <Badge variant={info.variant}>{info.label}</Badge>
}
