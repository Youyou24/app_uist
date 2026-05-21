import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, Filter, Search, AlertTriangle, Info, CheckCircle, XCircle } from 'lucide-react'

type LogLevel = 'INFO' | 'WARNING' | 'ERROR'

type LogRow = {
  id: number
  timestamp: string
  level: LogLevel
  message: string
  user: string
  ip: string
}

export default function LogsSysteme() {
  const navigate = useNavigate()

  const [level, setLevel] = useState<LogLevel | ''>('')
  const [search, setSearch] = useState('')
  const [exportFormat, setExportFormat] = useState<'CSV' | 'PDF'>('CSV')

  // Simuler des logs système (en français)
  const logs: LogRow[] = [
    {
      id: 1,
      timestamp: '2026-05-18 12:23:45',
      level: 'INFO',
      message: "Connexion de l'administrateur réussie",
      user: 'admin',
      ip: '192.168.1.100'
    },
    {
      id: 2,
      timestamp: '2026-05-18 12:20:30',
      level: 'WARNING',
      message: "Limite de requêtes API atteinte pour user_123",
      user: 'user_123',
      ip: '192.168.1.105'
    },
    {
      id: 3,
      timestamp: '2026-05-18 12:15:00',
      level: 'ERROR',
      message: 'Délai dépassé lors de la connexion à la base de données',
      user: 'system',
      ip: '127.0.0.1'
    },
    {
      id: 4,
      timestamp: '2026-05-18 12:10:15',
      level: 'INFO',
      message: 'Sauvegarde terminée avec succès',
      user: 'system',
      ip: '127.0.0.1'
    },
    {
      id: 5,
      timestamp: '2026-05-18 12:05:00',
      level: 'ERROR',
      message: 'Échec de tentative de connexion — identifiants invalides',
      user: 'unknown',
      ip: '192.168.1.200'
    },
    {
      id: 6,
      timestamp: '2026-05-18 12:00:00',
      level: 'INFO',
      message: 'Maintenance planifiée démarrée',
      user: 'system',
      ip: '127.0.0.1'
    },
    {
      id: 7,
      timestamp: '2026-05-18 11:55:30',
      level: 'WARNING',
      message: 'Forte utilisation mémoire détectée (85%)',
      user: 'system',
      ip: '127.0.0.1'
    },
    {
      id: 8,
      timestamp: '2026-05-18 11:50:00',
      level: 'INFO',
      message: "Nouvel utilisateur enregistré : etudiant_456",
      user: 'scolarite',
      ip: '192.168.1.150'
    },
    {
      id: 9,
      timestamp: '2026-05-18 11:45:00',
      level: 'ERROR',
      message: 'Délai dépassé — passerelle de paiement',
      user: 'system',
      ip: '127.0.0.1'
    },
    {
      id: 10,
      timestamp: '2026-05-18 11:40:00',
      level: 'INFO',
      message: 'Génération des bulletins terminée pour 45 étudiants',
      user: 'directeur',
      ip: '192.168.1.120'
    }
  ]


  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      if (level && log.level !== level) return false
      if (
        search &&
        !log.message.toLowerCase().includes(search.toLowerCase()) &&
        !log.user.toLowerCase().includes(search.toLowerCase())
      ) {
        return false
      }
      return true
    })
  }, [logs, level, search])


  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'ERROR':
        return <XCircle className="w-4 h-4 text-red-600" />
      case 'WARNING':
        return <AlertTriangle className="w-4 h-4 text-yellow-600" />
      case 'INFO':
        return <Info className="w-4 h-4 text-blue-600" />
      default:
        return <CheckCircle className="w-4 h-4 text-green-600" />
    }
  }

  const getLevelClass = (level: string) => {
    switch (level) {
      case 'ERROR':
        return 'bg-red-100 text-red-800'
      case 'WARNING':
        return 'bg-yellow-100 text-yellow-800'
      case 'INFO':
        return 'bg-blue-100 text-blue-800'
      default:
        return 'bg-green-100 text-green-800'
    }
  }

  const escapeCSVCell = (v: unknown) => {
    const s = String(v ?? '')
    return `"${s.replace(/"/g, '""')}"`
  }

  const exportLogsCSV = (rows: LogRow[]) => {
    const header = ['timestamp', 'level', 'message', 'user', 'ip']
    const csvRows = rows.map((log) => [
      log.timestamp,
      log.level,
      log.message,
      log.user,
      log.ip,
    ].map(escapeCSVCell).join(','))

    const csv = [header.join(','), ...csvRows].join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'logs-systeme.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportLogsPDF = (rows: LogRow[]) => {
    const w = window.open('', '_blank')
    if (!w) return

    const tr = rows
      .map(
        (log) => `
          <tr>
            <td class="mono">${log.timestamp}</td>
            <td>${log.level}</td>
            <td>${log.message}</td>
            <td>${log.user}</td>
            <td class="mono">${log.ip}</td>
          </tr>
        `
      )
      .join('')

    const html = `
      <html>
        <head>
          <title>Logs système</title>
          <style>
            body{font-family: Arial, sans-serif; padding:20px;}
            h1{font-size:20px; margin:0 0 10px 0;}
            table{width:100%; border-collapse:collapse; font-size:12px;}
            th,td{border:1px solid #ddd; padding:6px; text-align:left;}
            th{background:#f3f4f6;}
            .mono{font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;}
          </style>
        </head>
        <body>
          <h1>Logs système</h1>
          <p>Généré le : ${new Date().toLocaleString('fr-FR')}</p>
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Niveau</th>
                <th>Message</th>
                <th>Utilisateur</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              ${tr}
            </tbody>
          </table>
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>
    `

    w.document.open()
    w.document.write(html)
    w.document.close()
  }


  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Logs Système</h1>
          <p className="text-gray-600 mt-1">Journal des événements système et sécurité</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center gap-2"
          >
            ← Retour
          </button>

          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-gray-700">Format</label>
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as 'CSV' | 'PDF')}
              className="px-4 py-2 border border-gray-300 rounded-lg"
            >
              <option value="CSV">CSV</option>
              <option value="PDF">PDF</option>
            </select>
            <button
              onClick={() => (exportFormat === 'CSV' ? exportLogsCSV(filteredLogs) : exportLogsPDF(filteredLogs))}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Exporter
            </button>
          </div>
        </div>
      </div>


      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-gray-500" />
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as LogLevel | '')}
            className="px-4 py-2 border border-gray-300 rounded-lg"
          >
            <option value="">Tous les niveaux</option>
            <option value="ERROR">Erreur</option>
            <option value="WARNING">Avertissement</option>
            <option value="INFO">Info</option>
          </select>
          <div className="flex-1 relative">
            <Search className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher dans les logs..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-xl border border-gray-200">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Timestamp</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Niveau</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Message</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Utilisateur</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredLogs.map((log) => (
              <tr key={log.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm text-gray-600 font-mono">{log.timestamp}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 text-xs rounded-full flex items-center gap-1 w-fit ${getLevelClass(log.level)}`}>
                    {getLevelIcon(log.level)}
                    {log.level}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-900">{log.message}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{log.user}</td>
                <td className="px-4 py-3 text-sm text-gray-500 font-mono">{log.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-4 flex items-center justify-between">
        <p className="text-sm text-gray-600">
          Affichage de 1 à {filteredLogs.length} sur {filteredLogs.length} logs
        </p>
        <div className="flex gap-2">
          <button className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50" disabled>
            Précédent
          </button>
          <button className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50" disabled>
            Suivant
          </button>
        </div>
      </div>
    </div>
  )
}
