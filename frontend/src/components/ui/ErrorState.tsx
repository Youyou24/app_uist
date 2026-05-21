/**
 * ErrorState — Composant réutilisable pour tous les états d'erreur HTTP/système
 * Couvre: 400, 401, 403, 404, 409, 422, 500, réseau, timeout
 */

import { AlertTriangle, Lock, WifiOff, ServerCrash, FileQuestion, RefreshCw, ArrowLeft, ShieldAlert, Clock } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { AxiosError } from 'axios'

export type ErrorCode = 400 | 401 | 403 | 404 | 409 | 422 | 500 | 'NETWORK' | 'TIMEOUT' | 'UNKNOWN'

interface ErrorConfig {
  icon: React.ReactNode
  title: string
  description: string
  color: string
  bgColor: string
  borderColor: string
}

const ERROR_CONFIGS: Record<ErrorCode, ErrorConfig> = {
  400: {
    icon: <AlertTriangle size={36} />,
    title: 'Requête invalide',
    description: 'Les données envoyées sont incorrectes ou incomplètes.',
    color: 'text-orange-500',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200',
  },
  401: {
    icon: <Lock size={36} />,
    title: 'Session expirée',
    description: 'Votre session a expiré. Veuillez vous reconnecter.',
    color: 'text-yellow-500',
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-200',
  },
  403: {
    icon: <ShieldAlert size={36} />,
    title: 'Accès refusé',
    description: "Vous n'avez pas les permissions nécessaires pour accéder à cette ressource.",
    color: 'text-red-500',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
  },
  404: {
    icon: <FileQuestion size={36} />,
    title: 'Ressource introuvable',
    description: "L'élément demandé n'existe pas ou a été supprimé.",
    color: 'text-blue-500',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
  },
  409: {
    icon: <AlertTriangle size={36} />,
    title: 'Conflit de données',
    description: 'Cette opération entre en conflit avec des données existantes.',
    color: 'text-purple-500',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
  },
  422: {
    icon: <AlertTriangle size={36} />,
    title: 'Données non traitables',
    description: 'Les données fournies ne respectent pas les règles métier.',
    color: 'text-orange-500',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200',
  },
  500: {
    icon: <ServerCrash size={36} />,
    title: 'Erreur serveur',
    description: 'Une erreur interne est survenue. L\'équipe technique a été notifiée.',
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
  },
  NETWORK: {
    icon: <WifiOff size={36} />,
    title: 'Connexion impossible',
    description: 'Impossible de joindre le serveur. Vérifiez votre connexion internet.',
    color: 'text-gray-500',
    bgColor: 'bg-gray-50',
    borderColor: 'border-gray-200',
  },
  TIMEOUT: {
    icon: <Clock size={36} />,
    title: 'Délai dépassé',
    description: 'La requête a pris trop de temps. Réessayez dans quelques instants.',
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-200',
  },
  UNKNOWN: {
    icon: <AlertTriangle size={36} />,
    title: 'Erreur inattendue',
    description: 'Une erreur inattendue est survenue.',
    color: 'text-gray-500',
    bgColor: 'bg-gray-50',
    borderColor: 'border-gray-200',
  },
}

interface ErrorStateProps {
  code?: ErrorCode
  message?: string        // Message serveur spécifique (ex: "Maquette déjà publiée")
  onRetry?: () => void    // Bouton "Réessayer"
  compact?: boolean       // Version inline (dans une card) vs pleine page
}

export function ErrorState({ code = 'UNKNOWN', message, onRetry, compact = false }: ErrorStateProps) {
  const navigate = useNavigate()
  const cfg = ERROR_CONFIGS[code]

  if (compact) {
    return (
      <div className={`rounded-lg border ${cfg.borderColor} ${cfg.bgColor} p-4 flex items-start gap-3`}>
        <span className={cfg.color}>{cfg.icon}</span>
        <div className="flex-1 min-w-0">
          <p className={`font-medium text-sm ${cfg.color}`}>{cfg.title}</p>
          <p className="text-xs text-gray-500 mt-0.5">{message || cfg.description}</p>
          {onRetry && (
            <button onClick={onRetry} className="mt-2 text-xs text-blue-600 hover:underline flex items-center gap-1">
              <RefreshCw size={12} /> Réessayer
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center min-h-[400px] p-6">
      <div className={`bg-white rounded-xl border ${cfg.borderColor} p-8 max-w-md w-full text-center shadow-sm`}>
        <div className={`${cfg.color} flex justify-center mb-4`}>{cfg.icon}</div>
        {code !== 'UNKNOWN' && typeof code === 'number' && (
          <p className={`text-4xl font-bold ${cfg.color} mb-1`}>{code}</p>
        )}
        <h2 className="text-lg font-semibold text-gray-800 mb-2">{cfg.title}</h2>
        <p className="text-sm text-gray-500 mb-1">{cfg.description}</p>
        {message && (
          <p className="text-xs font-mono bg-gray-50 border border-gray-200 rounded p-2 mt-2 text-gray-600 text-left">
            {message}
          </p>
        )}
        <div className="flex gap-2 justify-center mt-5">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            <ArrowLeft size={15} /> Retour
          </button>
          {onRetry && (
            <button
              onClick={onRetry}
              className="flex items-center gap-1.5 px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <RefreshCw size={15} /> Réessayer
            </button>
          )}
          {code === 401 && (
            <button
              onClick={() => window.location.href = '/login'}
              className="flex items-center gap-1.5 px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Se reconnecter
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * parseApiError — Extrait le code et message d'une erreur Axios
 */
export function parseApiError(error: unknown): { code: ErrorCode; message: string } {
  if (!error) return { code: 'UNKNOWN', message: 'Erreur inconnue' }

  const axiosErr = error as AxiosError<{ detail?: string; error?: string; [key: string]: unknown }>

  // Erreur réseau (pas de réponse)
  if (!axiosErr.response) {
    if (axiosErr.code === 'ECONNABORTED') return { code: 'TIMEOUT', message: 'Délai de connexion dépassé' }
    return { code: 'NETWORK', message: 'Impossible de joindre le serveur' }
  }

  const status = axiosErr.response.status
  const data = axiosErr.response.data

  // Extraire le message lisible
  let message = ''
  if (data?.detail) message = String(data.detail)
  else if (data?.error) message = String(data.error)
  else if (typeof data === 'string') message = data
  else {
    // Erreurs de validation DRF (champ: [message])
    const fields = Object.entries(data ?? {})
      .filter(([k]) => k !== 'status_code')
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
    message = fields.join(' | ')
  }

  const codeMap: Record<number, ErrorCode> = {
    400: 400, 401: 401, 403: 403, 404: 404,
    409: 409, 422: 422, 500: 500,
  }

  return {
    code: codeMap[status] ?? 'UNKNOWN',
    message: message || `Erreur ${status}`,
  }
}
