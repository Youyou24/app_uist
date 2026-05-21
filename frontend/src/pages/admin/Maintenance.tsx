import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Settings, Database, HardDrive, RefreshCw, AlertCircle, CheckCircle, Play, Pause } from 'lucide-react'

export default function Maintenance() {
  const queryClient = useQueryClient()
  const [selectedAction, setSelectedAction] = useState('')

  const backupMutation = useMutation({
    mutationFn: async () => {
      // Simuler un backup
      await new Promise(resolve => setTimeout(resolve, 2000))
      return { success: true }
    },
    onSuccess: () => {
      alert('Backup terminé avec succès')
    }
  })

  const cacheClearMutation = useMutation({
    mutationFn: async () => {
      await new Promise(resolve => setTimeout(resolve, 1500))
      return { success: true }
    },
    onSuccess: () => {
      alert('Cache vidé avec succès')
    }
  })

  const restartServiceMutation = useMutation({
    mutationFn: async (service: string) => {
      await new Promise(resolve => setTimeout(resolve, 3000))
      return { success: true }
    },
    onSuccess: () => {
      alert('Service redémarré avec succès')
    }
  })

  const maintenanceActions = [
    {
      id: 'backup',
      name: 'Sauvegarde Base de Données',
      description: 'Créer une sauvegarde complète de la base de données',
      icon: Database,
      danger: false,
      action: () => backupMutation.mutate()
    },
    {
      id: 'cache',
      name: 'Vider le Cache',
      description: 'Supprimer tous les fichiers cache et Redis',
      icon: HardDrive,
      danger: false,
      action: () => cacheClearMutation.mutate()
    },
    {
      id: 'restart-api',
      name: 'Redémarrer API Server',
      description: 'Redémarrer le serveur API Django',
      icon: RefreshCw,
      danger: true,
      action: () => restartServiceMutation.mutate('api')
    },
    {
      id: 'restart-worker',
      name: 'Redémarrer Background Workers',
      description: 'Redémarrer les workers Celery',
      icon: RefreshCw,
      danger: true,
      action: () => restartServiceMutation.mutate('worker')
    },
  ]

  const systemStatus = {
    database: { status: 'running', lastBackup: '2026-05-18 06:00:00', size: '2.3 GB' },
    cache: { status: 'running', memory: '256 MB', hitRate: '94%' },
    api: { status: 'running', uptime: '15d 4h 23m', requests: '1.2M' },
    workers: { status: 'running', active: 4, queued: 12 },
  }

  const getStatusBadge = (status: string) => (
    <span className={`px-2 py-1 text-xs rounded-full ${
      status === 'running' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
    }`}>
      {status === 'running' ? 'Actif' : 'Inactif'}
    </span>
  )

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Maintenance Système</h1>
        <p className="text-gray-600 mt-1">Gestion de la maintenance et des opérations système</p>
      </div>

      {/* System Status */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Settings className="w-5 h-5" />
          État des Services
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-900">Base de Données</span>
              {getStatusBadge(systemStatus.database.status)}
            </div>
            <div className="space-y-1 text-xs text-gray-600">
              <p>Dernier backup: {systemStatus.database.lastBackup}</p>
              <p>Taille: {systemStatus.database.size}</p>
            </div>
          </div>

          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-900">Cache (Redis)</span>
              {getStatusBadge(systemStatus.cache.status)}
            </div>
            <div className="space-y-1 text-xs text-gray-600">
              <p>Mémoire: {systemStatus.cache.memory}</p>
              <p>Hit rate: {systemStatus.cache.hitRate}</p>
            </div>
          </div>

          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-900">API Server</span>
              {getStatusBadge(systemStatus.api.status)}
            </div>
            <div className="space-y-1 text-xs text-gray-600">
              <p>Uptime: {systemStatus.api.uptime}</p>
              <p>Requêtes: {systemStatus.api.requests}</p>
            </div>
          </div>

          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-900">Background Workers</span>
              {getStatusBadge(systemStatus.workers.status)}
            </div>
            <div className="space-y-1 text-xs text-gray-600">
              <p>Actifs: {systemStatus.workers.active}</p>
              <p>En attente: {systemStatus.workers.queued}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Maintenance Actions */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Actions de Maintenance</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {maintenanceActions.map((action) => {
            const Icon = action.icon
            return (
              <div key={action.id} className="p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    action.danger ? 'bg-red-100' : 'bg-blue-100'
                  }`}>
                    <Icon className={`w-5 h-5 ${action.danger ? 'text-red-600' : 'text-blue-600'}`} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{action.name}</h3>
                    <p className="text-sm text-gray-600 mt-1">{action.description}</p>
                  </div>
                </div>
                <button
                  onClick={action.action}
                  disabled={backupMutation.isPending || cacheClearMutation.isPending || restartServiceMutation.isPending}
                  className={`mt-3 w-full py-2 rounded-lg text-sm font-medium ${
                    action.danger
                      ? 'bg-red-600 text-white hover:bg-red-700'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  } disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
                >
                  {(backupMutation.isPending || cacheClearMutation.isPending || restartServiceMutation.isPending) ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      En cours...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      Exécuter
                    </>
                  )}
                </button>
              </div>
            )
          })}
        </div>

        {/* Warning */}
        <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
          <div>
            <p className="font-medium text-yellow-900">Attention</p>
            <p className="text-sm text-yellow-700 mt-1">
              Les actions de maintenance peuvent affecter le fonctionnement du système. Assurez-vous d'avoir une sauvegarde récente avant d'exécuter des actions critiques.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
