import { createBrowserRouter, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { useEffect, useState, type ReactNode } from 'react'
import { useAuthStore } from '@/stores/authStore'
import { AppLayout } from '@/components/layout/AppLayout'
import { RouteError } from '@/components/ErrorBoundary'
import LoginPage from '@/pages/auth/LoginPage'
import Dashboard from '@/pages/Dashboard'
import LandingPage from '@/pages/LandingPage'

// Étudiant
import MesNotes from '@/pages/etudiant/MesNotes'
import MesCredits from '@/pages/etudiant/MesCredits'
import MonEDTEtudiant from '@/pages/etudiant/MonEDT'
import MonBulletin from '@/pages/etudiant/MonBulletin'
import DossierFinancierEtudiant from '@/pages/etudiant/DossierFinancier'

// DG
import MaquettesInstitutionnelles from '@/pages/dg/MaquettesInstitutionnelles'
import FilieresPage from '@/pages/dg/FilieresPage'
import RapportsDG from '@/pages/dg/RapportsDG'
import UtilisateursDG from '@/pages/dg/UtilisateursDG'
import ValidationEDT from '@/pages/dg/ValidationEDT'
import GestionNiveaux from '@/pages/dg/GestionNiveaux'
import GestionCampus from '@/pages/dg/GestionCampus'
import GestionAnnees from '@/pages/dg/GestionAnnees'
import LogsAudit from '@/pages/dg/LogsAudit'
import GrillesTarifaires from '@/pages/dg/GrillesTarifaires'

// Directeur
import MaquettesCampus from '@/pages/directeur/MaquettesCampus'
import ValidationNotes from '@/pages/directeur/ValidationNotes'
import BulletinsPV from '@/pages/directeur/Bulletins'
import EDTDirecteur from '@/pages/directeur/EDTDirecteur'
import RapportsDirecteur from '@/pages/directeur/RapportsDirecteur'
import GestionEnseignants from '@/pages/directeur/GestionEnseignants'
import AssignationCoursEnseignant from '@/pages/directeur/assignationCour.Enseignat'
import InscriptionsDirecteur from '@/pages/directeur/Inscriptions'
import PVJury from '@/pages/directeur/PV'
import GestionSalles from '@/pages/directeur/GestionSalles'

// Enseignant
import SaisieNotes from '@/pages/enseignant/SaisieNotes'
import MonEDT from '@/pages/enseignant/MonEDT'
import MesECUE from '@/pages/enseignant/MesECUE'
import Disponibilites from '@/pages/enseignant/Disponibilites'

// Partagé
import Bibliotheque from '@/pages/shared/Bibliotheque'

// Parent
import EspaceParent from '@/pages/parent/EspaceParent'
import NotesEnfant from '@/pages/parent/NotesEnfant'
import BulletinsEnfant from '@/pages/parent/BulletinsEnfant'
import FinancesEnfant from '@/pages/parent/FinancesEnfant'

// Admin (SUPER_ADMIN)
import DashboardAdmin from '@/pages/admin/DashboardAdmin'
import LogsSysteme from '@/pages/admin/LogsSysteme'
import Maintenance from '@/pages/admin/Maintenance'

// Scolarité / Comptabilité / Profil
import ComptesUtilisateurs from '@/pages/ComptesUtilisateurs'
import MonProfil from '@/pages/MonProfil'
import FinancesPage from '@/pages/FinancesPage'
import SaisieNotesScolarite from '@/pages/SaisieNotesScolarite'
import GestionLiensParents from '@/pages/scolarite/GestionLiensParents'
import FichesInscription from '@/pages/scolarite/FichesInscription'
import DossiersAcademiques from '@/pages/scolarite/DossiersAcademiques'
import BulletinsGeneration from '@/pages/scolarite/BulletinsGeneration'
import PaiementsScolarite from '@/pages/scolarite/Paiements'
import Parrainage from '@/pages/scolarite/Parrainage'
import type { Role } from '@/types'

const Placeholder = ({ title }: { title: string }) => (
  <div className="text-gray-500 p-8 text-center bg-white rounded-xl border border-gray-200">
    <p className="text-lg font-medium">{title}</p>
    <p className="text-sm mt-1 text-gray-400">En cours de développement</p>
  </div>
)

function RequireAuth() {
  const { isAuthenticated, checkAndRefreshToken } = useAuthStore()
  const navigate = useNavigate()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    if (!isAuthenticated) {
      setChecking(false)
      return
    }
    checkAndRefreshToken().then((valid) => {
      if (!valid) navigate('/login', { replace: true })
      setChecking(false)
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (checking) return null // ou un spinner minimal
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <Outlet />
}

function RequireRoles({ allowed, children }: { allowed: Role[]; children: ReactNode }) {
  const user = useAuthStore((s) => s.user)
  if (!user) return <Navigate to="/login" replace />
  // SUPER_ADMIN a accès à tout le système
  if (user.role === 'SUPER_ADMIN') return <>{children}</>
  if (!allowed.includes(user.role)) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage />, errorElement: <RouteError /> },
  { path: '/login', element: <LoginPage />, errorElement: <RouteError /> },
  {
    path: '/',
    element: <RequireAuth />,
    errorElement: <RouteError />,
    children: [
      {
        element: <AppLayout />,
        errorElement: <RouteError />,
        children: [
          { path: 'dashboard', element: <Dashboard />, errorElement: <RouteError /> },

          // ── Bibliothèque (partagée tous rôles) ────
          { path: 'bibliotheque', element: <Bibliotheque />, errorElement: <RouteError /> },

          // ── Profil (tous rôles) ───────────────────────────────────────
          { path: 'profil', element: <MonProfil />, errorElement: <RouteError /> },

          // ── Admin (SUPER_ADMIN) ─────────────────────────────────────
          { path: 'admin-dashboard', element: <RequireRoles allowed={['SUPER_ADMIN']}><DashboardAdmin /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'admin-logs', element: <RequireRoles allowed={['SUPER_ADMIN']}><LogsSysteme /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'admin-maintenance', element: <RequireRoles allowed={['SUPER_ADMIN']}><Maintenance /></RequireRoles>, errorElement: <RouteError /> },

          // ── Étudiant ──────────────────────────────
          { path: 'notes', element: <RequireRoles allowed={['ETUDIANT']}><MesNotes /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'credits', element: <RequireRoles allowed={['ETUDIANT']}><MesCredits /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'edt', element: <RequireRoles allowed={['ETUDIANT']}><MonEDTEtudiant /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'mes-bulletins', element: <RequireRoles allowed={['ETUDIANT']}><MonBulletin /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'dossier-financier', element: <RequireRoles allowed={['ETUDIANT']}><DossierFinancierEtudiant /></RequireRoles>, errorElement: <RouteError /> },
          // ── DG ────────────────────────────────────
          { path: 'maquettes', element: <RequireRoles allowed={['DG']}><MaquettesInstitutionnelles /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'filieres', element: <RequireRoles allowed={['DG']}><FilieresPage /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'edt-validation', element: <RequireRoles allowed={['DG']}><ValidationEDT /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'rapports', element: <RequireRoles allowed={['DG']}><RapportsDG /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'utilisateurs', element: <RequireRoles allowed={['DG', 'DIRECTEUR']}><UtilisateursDG /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'niveaux', element: <RequireRoles allowed={['DG']}><GestionNiveaux /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'campus', element: <RequireRoles allowed={['DG', 'SUPER_ADMIN']}><GestionCampus /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'annees', element: <RequireRoles allowed={['DG']}><GestionAnnees /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'audit-logs', element: <RequireRoles allowed={['DG']}><LogsAudit /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'grilles-tarifaires', element: <RequireRoles allowed={['DG']}><GrillesTarifaires /></RequireRoles>, errorElement: <RouteError /> },

          // ── Directeur ─────────────────────────────
          { path: 'maquettes-campus', element: <RequireRoles allowed={['DIRECTEUR']}><MaquettesCampus /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'assignation-cours', element: <RequireRoles allowed={['DIRECTEUR']}><AssignationCoursEnseignant /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'notes/validation', element: <RequireRoles allowed={['DIRECTEUR']}><ValidationNotes /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'edt-campus', element: <RequireRoles allowed={['DIRECTEUR']}><EDTDirecteur /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'rapports-campus', element: <RequireRoles allowed={['DIRECTEUR']}><RapportsDirecteur /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'enseignants', element: <RequireRoles allowed={['DIRECTEUR']}><GestionEnseignants /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'pv-jury', element: <RequireRoles allowed={['DIRECTEUR']}><PVJury /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'salles', element: <RequireRoles allowed={['DIRECTEUR']}><GestionSalles /></RequireRoles>, errorElement: <RouteError /> },

          // ── Scolarité ─────────────────────────────
          { path: 'etudiants', element: <RequireRoles allowed={['SCOLARITE']}><ComptesUtilisateurs /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'inscriptions', element: <RequireRoles allowed={['SCOLARITE']}><InscriptionsDirecteur /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'inscriptions-campus', element: <RequireRoles allowed={['SCOLARITE']}><InscriptionsDirecteur /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'notes/saisie', element: <RequireRoles allowed={['SCOLARITE']}><SaisieNotesScolarite /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'bulletins', element: <RequireRoles allowed={['SCOLARITE', 'DIRECTEUR']}><BulletinsPV /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'edt-gestion', element: <RequireRoles allowed={['SCOLARITE', 'DIRECTEUR']}><EDTDirecteur /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'liens-parents', element: <RequireRoles allowed={['SCOLARITE', 'DIRECTEUR']}><GestionLiensParents /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'fiches-inscription', element: <RequireRoles allowed={['SCOLARITE']}><FichesInscription /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'dossiers-academiques', element: <RequireRoles allowed={['SCOLARITE']}><DossiersAcademiques /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'generation-bulletins', element: <RequireRoles allowed={['SCOLARITE']}><BulletinsGeneration /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'paiements', element: <RequireRoles allowed={['SCOLARITE']}><PaiementsScolarite /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'parrainage', element: <RequireRoles allowed={['SCOLARITE']}><Parrainage /></RequireRoles>, errorElement: <RouteError /> },
          // ── Enseignant ────────────────────────────
          { path: 'mes-ecue', element: <RequireRoles allowed={['ENSEIGNANT']}><MesECUE /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'notes/mes-notes', element: <RequireRoles allowed={['ENSEIGNANT']}><SaisieNotes /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'mon-edt', element: <RequireRoles allowed={['ENSEIGNANT']}><MonEDT /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'disponibilites', element: <RequireRoles allowed={['ENSEIGNANT']}><Disponibilites /></RequireRoles>, errorElement: <RouteError /> },

          // ── Comptabilité ──────────────────────────
          { path: 'finances', element: <RequireRoles allowed={['COMPTABILITE']}><FinancesPage /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'paiements', element: <RequireRoles allowed={['COMPTABILITE']}><FinancesPage /></RequireRoles>, errorElement: <RouteError /> },

          // ── Parent ────────────────────────────────
          { path: 'enfants', element: <RequireRoles allowed={['PARENT']}><EspaceParent /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'notes-enfants', element: <RequireRoles allowed={['PARENT']}><NotesEnfant /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'bulletins-enfants', element: <RequireRoles allowed={['PARENT']}><BulletinsEnfant /></RequireRoles>, errorElement: <RouteError /> },
          { path: 'finances-enfants', element: <RequireRoles allowed={['PARENT']}><FinancesEnfant /></RequireRoles>, errorElement: <RouteError /> },

          { path: '*', element: <Placeholder title="Page introuvable" /> },
        ],
      },
    ],
  },
])
