/**
 * HttpError — Écrans d'erreur HTTP et système réutilisables
 * Couvre: 400, 401, 403, 404, 500, réseau, timeout
 */

import { useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { AlertTriangle, Lock, WifiOff, ServerCrash, FileQuestion, ShieldOff, RefreshCw, ArrowLeft, Home } from 'lucide-react'

interface HttpErrorProps {
  code?: number
  message?: string
  /** Afficher le bouton retour */
  showBack?: boolean
  /** Afficher le bouton accueil */
  showHome?: boolean
  /** Callback retry optionnel */
  onRetry?: () => void
}

const ERROR_CONFIG: Record<number | string, {
  icon: React.ElementType
  color: string
  bg: string
  border: string
  title: string
  description: string
}> = {
  400: {
    icon: AlertTriangle,
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    title: 'Requête invalide',
    description: 'Les données envoyées sont incorrectes ou incomplètes. Vérifiez les champs du formulaire.',
  },
  401: {
    icon: Lock,
    color: 'text-yellow-600',
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
    title: 'Session expirée',
    description: 'Votre session a expiré. Veuillez vous reconnecter pour continuer.',
  },
  403: {
    icon: ShieldOff,
    color: 'text-red-600',
    bg: 'bg-red-50',
    border: 'border-red-200',
    title: 'Accès refusé',
    description: "Vous n'avez pas les permissions nécessaires pour accéder à cette ressource.",
  },
  404: {
    icon: FileQuestion,
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    title: 'Ressource introuvable',
    description: "La page ou la ressource demandée n'existe pas ou a été déplacée.",
  },
  500: {
    icon: ServerCrash,
    color: 'text-red-700',
    bg: 'bg-red-50',
    border: 'border-red-200',
    title: 'Erreur serveur',
    description: 'Une erreur interne est survenue. Notre équipe a été notifiée. Réessayez dans quelques instants.',
  },
  503: {
    icon: ServerCrash,
    color: 'text-gray-600',
    bg: 'bg-gray-50',
    border: 'border-gray-200',
    title: 'Service indisponible',
    description: 'Le serveur est temporairement indisponible (maintenance ou surcharge). Réessayez dans quelques minutes.',
  },
  network: {
    icon: WifiOff,
    color: 'text-gray-600',
    bg: 'bg-gray-50',
    border: 'border-gray-200',
    title: 'Problème de connexion',
    description: 'Impossible de se connecter au serveur. Vérifiez votre connexion internet.',
  },
  timeout: {
    icon: RefreshCw,
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    title: 'Délai expiré',
    description: 'Le serveur met trop de temps à répondre. Réessayez.',
  },
}

export function HttpError({ code, message, showBack, showHome, onRetry }: HttpErrorProps) {
  const navigate = useNavigate()

  const config = ERROR_CONFIG[code ?? '500']
  const Icon = config.icon

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-8">
      <div className={cn('rounded-2xl p-8 border', config.bg, config.border)}>
        <div className="flex flex-col items-center text-center">
          <Icon className={cn('w-16 h-16 mb-4', config.color)} />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{config.title}</h1>
          <p className="text-gray-600 max-w-md mb-2">{message ?? config.description}</p>
          <div className="flex gap-3 mt-6">
            {showBack && (
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <ArrowLeft size={18} />
                Retour
              </button>
            )}
            {showHome && (
              <button
                onClick={() => navigate('/')}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
              >
                <Home size={18} />
                Accueil
              </button>
            )}
            {onRetry && (
              <button
                onClick={onRetry}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
              >
                <RefreshCw size={18} />
                Réessayer
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}