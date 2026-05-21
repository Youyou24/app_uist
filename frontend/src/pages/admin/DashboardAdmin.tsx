import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Shield, Server, Database, AlertTriangle, CheckCircle, Users, Activity, Clock } from 'lucide-react'

export default function DashboardAdmin() {
  const navigate = useNavigate()

  const [selectedPeriod, setSelectedPeriod] = useState('7d')


  // Simuler des données système
  const systemStats = {
    uptime: '99.9%',
    activeUsers: 156,
    totalUsers: 1243,
    apiCalls: 45678,
    errors: 12,
    warnings: 45,
    databaseSize: '2.3 GB',
    storageUsed: '45%'
  }

  const recentActivity = [
    { id: 1, action: 'Login réussi', user: 'admin', time: '2 min ago', status: 'success' },
    { id: 2, action: 'Migration exécutée', user: 'system', time: '15 min ago', status: 'success' },
    { id: 3, action: 'Tentative intrusion', user: 'unknown', time: '1h ago', status: 'error' },
    { id: 4, action: 'Backup automatique', user: 'system', time: '2h ago', status: 'success' },
    { id: 5, action: 'API rate limit', user: 'user_123', time: '3h ago', status: 'warning' },
  ]

  const systemHealth = [
    { name: 'API Server', status: 'healthy', uptime: '99.9%' },
    { name: 'Database', status: 'healthy', uptime: '99.8%' },
    { name: 'Redis Cache', status: 'healthy', uptime: '99.9%' },
    { name: 'WebSocket', status: 'healthy', uptime: '99.7%' },
    { name: 'File Storage', status: 'warning', uptime: '95.2%' },
  ]

  return (
    <div className="p-6">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard Admin</h1>
          <p className="text-gray-600 mt-1">Vue d'ensemble du système et infrastructure</p>
        </div>
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center gap-2"
        >
          ← Retour
        </button>
      </div>

      {/* Stats Grid */}




      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Uptime Système</p>
              <p className="text-2xl font-bold text-gray-900">{systemStats.uptime}</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
              <Server className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Utilisateurs Actifs</p>
              <p className="text-2xl font-bold text-gray-900">{systemStats.activeUsers}</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Appels API (24h)</p>
              <p className="text-2xl font-bold text-gray-900">{systemStats.apiCalls.toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
              <Activity className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Erreurs (24h)</p>
              <p className="text-2xl font-bold text-red-600">{systemStats.errors}</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>
      </div>

      {/* System Health */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Shield className="w-5 h-5" />
          Santé du Système
        </h2>
        <div className="space-y-3">
          {systemHealth.map((service) => (
            <div key={service.name} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                {service.status === 'healthy' ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-yellow-600" />
                )}
                <span className="font-medium text-gray-900">{service.name}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className={`px-2 py-1 text-xs rounded-full ${
                  service.status === 'healthy' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {service.status}
                </span>
                <span className="text-sm text-gray-600">{service.uptime}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Activité Récente
          </h2>
          <div className="space-y-3">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg">
                <div className="flex items-center gap-3">
                  {activity.status === 'success' ? (
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  ) : activity.status === 'error' ? (
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-yellow-600" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-gray-900">{activity.action}</p>
                    <p className="text-xs text-gray-500">{activity.user}</p>
                  </div>
                </div>
                <span className="text-xs text-gray-500">{activity.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Database Info */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Database className="w-5 h-5" />
            Base de Données
          </h2>
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-600">Taille totale</span>
                <span className="font-medium text-gray-900">{systemStats.databaseSize}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: systemStats.storageUsed }}></div>
              </div>
              <span className="text-xs text-gray-500 mt-1">{systemStats.storageUsed} utilisé</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500">Tables</p>
                <p className="text-lg font-bold text-gray-900">24</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500">Migrations</p>
                <p className="text-lg font-bold text-gray-900">18</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500">Connexions</p>
                <p className="text-lg font-bold text-gray-900">45</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500">Backups</p>
                <p className="text-lg font-bold text-gray-900">7</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
