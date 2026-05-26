import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { auditAPI } from '@/services/api'
import { FileText, Download, Filter } from 'lucide-react'

export default function LogsAudit() {
  const [page, setPage] = useState(1)
  const [action, setAction] = useState('')
  const [utilisateur, setUtilisateur] = useState('')

  const { data: logs, isLoading } = useQuery({
    queryKey: ['audit-logs', page, action, utilisateur],
    queryFn: () => auditAPI.listLogs({ page: page.toString(), action, utilisateur }).then(r => r.data)
  })

  const exportLogs = () => {
    auditAPI.exportLogs({ action, utilisateur }).then((response) => {
      const blob = response.data
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'audit-logs.csv'
      a.click()
      window.URL.revokeObjectURL(url)
    })
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Logs d'Audit</h1>
          <p className="text-gray-600 mt-1">Journal des actions et traçabilité du système</p>
        </div>
        <button
          onClick={exportLogs}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          Exporter
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-gray-500" />
          <input
            type="text"
            placeholder="Filtrer par action..."
            value={action}
            onChange={(e) => setAction(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg"
          />
          <input
            type="text"
            placeholder="Filtrer par utilisateur..."
            value={utilisateur}
            onChange={(e) => setUtilisateur(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        {isLoading ? (
          <div className="p-8 text-center">Chargement...</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Utilisateur</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {logs?.results?.map((log: any) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {new Date(log.timestamp).toLocaleString('fr-FR')}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{log.utilisateur_nom || '-'}</div>
                    <div className="text-sm text-gray-500">{log.utilisateur_role || '-'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                      {log.action_display || log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700 text-sm max-w-md truncate">
                    {log.description}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-sm">{log.ip_address || '-'}</td>
                </tr>
              ))}
              {(!logs?.results || logs.results.length === 0) && !isLoading && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-gray-400 text-sm">
                    Aucun log d'audit. Les actions futures (création, modification, suppression, connexion) seront tracées ici.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
