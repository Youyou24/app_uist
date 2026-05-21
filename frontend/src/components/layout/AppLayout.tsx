import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { LogOut, User } from 'lucide-react'
import { cn } from '@/lib/utils'

const navByRole: Record<string, { to: string; label: string }[]> = {
  // Étudiant: consulte ses résultats, son EDT, la bibliothèque
  ETUDIANT: [
    { to: '/dashboard', label: 'Tableau de bord' },
    { to: '/notes', label: 'Mes Notes' },
    { to: '/credits', label: 'Mes Crédits' },
    { to: '/mes-bulletins', label: 'Mes Bulletins' },
    { to: '/edt', label: 'Mon EDT' },
    { to: '/bibliotheque', label: 'Bibliothèque' },
  ],
  // Enseignant: gère ses ECUE, saisit les notes, voit son EDT, déclare ses indisponibilités
  ENSEIGNANT: [
    { to: '/dashboard', label: 'Tableau de bord' },
    { to: '/mes-ecue', label: 'Mes ECUE' },
    { to: '/notes/mes-notes', label: 'Saisie Notes' },
    { to: '/mon-edt', label: 'Mon EDT' },
    { to: '/disponibilites', label: 'Disponibilités' },
    { to: '/bibliotheque', label: 'Bibliothèque' },
  ],
  // Parent: suit ses enfants uniquement
  PARENT: [
    { to: '/dashboard', label: 'Tableau de bord' },
    { to: '/enfants', label: 'Mes Enfants' },
    { to: '/bibliotheque', label: 'Bibliothèque' },
  ],
  // Scolarité: gère inscriptions, notes, bulletins/PV, EDT campus, liens parents
  // PAS d'accès aux maquettes ni à la validation DG
  SCOLARITE: [
    { to: '/dashboard', label: 'Tableau de bord' },
    { to: '/etudiants', label: 'Étudiants' },
    { to: '/liens-parents', label: 'Liens Parents' },
    { to: '/notes/saisie', label: 'Saisie Notes' },
    { to: '/bulletins', label: 'Bulletins / PV' },
    { to: '/edt-gestion', label: 'EDT Gestion' },
    { to: '/bibliotheque', label: 'Bibliothèque' },
  ],
  // Comptabilité: gère uniquement les finances
  COMPTABILITE: [
    { to: '/dashboard', label: 'Tableau de bord' },
    { to: '/finances', label: 'Finances' },
    { to: '/paiements', label: 'Paiements' },
    { to: '/bibliotheque', label: 'Bibliothèque' },
  ],
  // Directeur: adapte maquettes, assigne enseignants, valide notes, consulte bulletins/EDT
  // PAS d'inscriptions (Scolarité), PAS de création bulletins (Scolarité)
  DIRECTEUR: [
    { to: '/dashboard', label: 'Tableau de bord' },
    { to: '/maquettes-campus', label: 'Maquettes Campus' },
    { to: '/assignation-cours', label: 'Assignation Cours' },
    { to: '/enseignants', label: 'Enseignants' },
    { to: '/edt-campus', label: 'EDT' },
    { to: '/notes/validation', label: 'Validation Notes' },
    { to: '/rapports-campus', label: 'Rapports' },
    { to: '/utilisateurs', label: 'Utilisateurs' },
    { to: '/bibliotheque', label: 'Bibliothèque' },
  ],
  // DG: crée maquettes institutionnelles, gère filières, valide/publie EDT, rapports globaux, utilisateurs
  DG: [
    { to: '/dashboard', label: 'Tableau de bord' },
    { to: '/maquettes', label: 'Maquettes' },
    { to: '/filieres', label: 'Filières' },
    { to: '/edt-validation', label: 'Validation EDT' },
    { to: '/rapports', label: 'Rapports' },
    { to: '/utilisateurs', label: 'Utilisateurs' },
    { to: '/bibliotheque', label: 'Bibliothèque' },
  ],
  COMMUNICATION: [
    { to: '/dashboard', label: 'Tableau de bord' },
    { to: '/bibliotheque', label: 'Bibliothèque' },
  ],
  RH: [
    { to: '/dashboard', label: 'Tableau de bord' },
    { to: '/bibliothèque', label: 'Bibliothèque' },
  ],
  SUPER_ADMIN: [
    { to: '/dashboard', label: 'Accueil' },
    // Admin système
    { to: '/admin-dashboard', label: 'Dashboard Système' },
    { to: '/admin-logs', label: 'Logs Système' },
    { to: '/admin-maintenance', label: 'Maintenance' },
    // DG
    { to: '/campus', label: 'Campus' },
    { to: '/maquettes', label: 'Maquettes' },
    { to: '/filieres', label: 'Filières' },
    { to: '/niveaux', label: 'Niveaux' },
    { to: '/annees', label: 'Années' },
    { to: '/grilles-tarifaires', label: 'Grilles Tarifaires' },
    { to: '/utilisateurs', label: 'Utilisateurs' },
    { to: '/rapports', label: 'Rapports' },
    { to: '/audit-logs', label: 'Audit' },
    { to: '/bibliotheque', label: 'Bibliothèque' },
  ],

}


export function AppLayout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const navItems = navByRole[user?.role ?? ''] ?? []

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
        {/* Logo */}
        <div className="p-4 border-b border-gray-200">
          <h1 className="text-lg font-bold text-blue-700">UIST-2ITS</h1>
          <p className="text-xs text-gray-500">{user?.campus?.nom ?? 'Multi-campus'}</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center px-3 py-2 rounded-lg text-sm transition-colors',
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-100'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* User info */}
        <div className="p-3 border-t border-gray-200">
          <NavLink
            to="/profil"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2 px-2 py-2 rounded-lg transition-colors mb-1',
                isActive ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-100'
              )
            }
          >
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
              {user?.photo
                ? <img src={user.photo} alt="" className="w-full h-full rounded-full object-cover" />
                : <User size={16} className="text-blue-600" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-800 truncate">{user?.full_name}</p>
              <p className="text-xs text-gray-500">{user?.role_display}</p>
            </div>
          </NavLink>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut size={16} />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6">
          <div />
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600">{user?.matricule}</span>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
