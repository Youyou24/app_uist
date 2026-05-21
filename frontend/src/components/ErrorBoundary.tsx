import { Component, type ReactNode } from 'react'
import { useRouteError, isRouteErrorResponse, useNavigate } from 'react-router-dom'
import { AlertTriangle, RefreshCw, ArrowLeft, ServerCrash, ShieldAlert, FileQuestion } from 'lucide-react'

interface Props { children: ReactNode }
interface State { hasError: boolean; error: Error | null }

// Erreurs DOM causées par extensions navigateur (Translate, Grammarly…)
const DOM_ERRORS = [
  'removeChild', 'insertBefore', 'NotFoundError',
  'appendChild', 'replaceChild', 'The node to be removed',
  'nœud à supprimer', 'node to be removed',
]

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    if (DOM_ERRORS.some(msg => error.message?.includes(msg))) {
      return { hasError: false, error: null }
    }
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    if (DOM_ERRORS.some(msg => error.message?.includes(msg))) {
      this.setState({ hasError: false, error: null })
      return
    }
    console.error('[ErrorBoundary]', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
          <div className="bg-white rounded-xl border border-red-200 p-8 max-w-md w-full text-center shadow-sm">
            <AlertTriangle size={40} className="text-red-500 mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Une erreur est survenue</h2>
            <p className="text-sm text-gray-500 mb-3">
              L'application a rencontré un problème inattendu.
            </p>
            {this.state.error?.message && (
              <p className="text-xs font-mono bg-gray-50 border border-gray-200 rounded p-2 mb-4 text-gray-600 text-left break-all">
                {this.state.error.message}
              </p>
            )}
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => window.history.back()}
                className="flex items-center gap-1.5 px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                <ArrowLeft size={15} /> Retour
              </button>
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null })
                  window.location.reload()
                }}
                className="flex items-center gap-1.5 px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                <RefreshCw size={15} /> Recharger
              </button>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

/**
 * RouteError — errorElement React Router
 * Gère les erreurs 404, 403, 500 et les erreurs JS de route
 */
export function RouteError() {
  const error = useRouteError()
  const navigate = useNavigate()

  // Erreur HTTP via React Router (loader/action)
  if (isRouteErrorResponse(error)) {
    const configs: Record<number, { icon: ReactNode; title: string; desc: string; color: string }> = {
      403: {
        icon: <ShieldAlert size={36} className="text-red-500" />,
        title: 'Accès refusé',
        desc: "Vous n'avez pas les permissions pour accéder à cette page.",
        color: 'border-red-200',
      },
      404: {
        icon: <FileQuestion size={36} className="text-blue-500" />,
        title: 'Page introuvable',
        desc: "Cette page n'existe pas ou a été déplacée.",
        color: 'border-blue-200',
      },
      500: {
        icon: <ServerCrash size={36} className="text-red-600" />,
        title: 'Erreur serveur',
        desc: "Une erreur interne est survenue. Réessayez dans quelques instants.",
        color: 'border-red-200',
      },
    }
    const cfg = configs[error.status] ?? {
      icon: <AlertTriangle size={36} className="text-orange-500" />,
      title: `Erreur ${error.status}`,
      desc: error.statusText || 'Une erreur est survenue.',
      color: 'border-orange-200',
    }

    return (
      <div className="flex items-center justify-center min-h-[400px] p-6">
        <div className={`bg-white rounded-xl border ${cfg.color} p-8 max-w-md w-full text-center shadow-sm`}>
          <div className="flex justify-center mb-3">{cfg.icon}</div>
          <p className="text-3xl font-bold text-gray-300 mb-1">{error.status}</p>
          <h2 className="text-lg font-semibold text-gray-800 mb-2">{cfg.title}</h2>
          <p className="text-sm text-gray-500 mb-5">{cfg.desc}</p>
          <div className="flex gap-2 justify-center">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-1.5 px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              <ArrowLeft size={15} /> Retour
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="flex items-center gap-1.5 px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Tableau de bord
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Erreur JS (crash de composant dans une route)
  const errMsg = error instanceof Error ? error.message : 'Erreur inattendue'
  return (
    <div className="flex items-center justify-center min-h-[400px] p-6">
      <div className="bg-white rounded-xl border border-orange-200 p-8 max-w-md w-full text-center shadow-sm">
        <AlertTriangle size={36} className="text-orange-500 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-gray-800 mb-2">Erreur de chargement</h2>
        <p className="text-sm text-gray-500 mb-2">Cette page n'a pas pu se charger correctement.</p>
        <p className="text-xs font-mono bg-gray-50 border border-gray-200 rounded p-2 mb-5 text-gray-600 text-left break-all">
          {errMsg}
        </p>
        <div className="flex gap-2 justify-center">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            <ArrowLeft size={15} /> Retour
          </button>
          <button
            onClick={() => window.location.reload()}
            className="flex items-center gap-1.5 px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            <RefreshCw size={15} /> Recharger
          </button>
        </div>
      </div>
    </div>
  )
}
