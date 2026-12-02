import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/auth.hooks'
import SidebarNavigation from './SidebarNavigation'
import { workspaceHeadings, workspaceNames } from './roleNavigation'
import './AuthenticatedLayout.css'

const roleLabels = {
  learner: 'Apprenant',
  teacher: 'Enseignant',
  admin: 'Administrateur',
}

export default function AuthenticatedLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isLiveRoom = /^\/(?:teacher\/live|learner\/visio|admin\/visios)\/[^/]+/.test(pathname)
  const role = user?.role
  const roleLabel = roleLabels[role] ?? 'Espace personnel'
  const workspaceName = workspaceNames[role] ?? 'Cahier de Croquis'
  const workspaceHeading = workspaceHeadings[role] ?? 'Mon espace'
  const userName = user?.name ?? user?.email ?? 'Utilisateur'

  async function handleLogout() {
    try {
      await logout()
    } catch {
      // The session is cleared even when the server cannot revoke its refresh token.
    }
    navigate('/login', { replace: true })
  }

  return (
    <div className={`authenticated-layout${isLiveRoom ? ' authenticated-layout--live' : ''}`}>
      {!isLiveRoom ? <aside className="authenticated-layout__sidebar">
        <Link className="authenticated-layout__brand" to="/">
          {workspaceName}
        </Link>

        <SidebarNavigation role={role} />

        <div className="authenticated-layout__identity">
          <span className="authenticated-layout__avatar" aria-hidden="true">
            {userName.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <strong>{userName}</strong>
            <span>{roleLabel}</span>
          </div>
        </div>
      </aside> : null}

      <div className="authenticated-layout__main">
        {!isLiveRoom ? <header className="authenticated-layout__topbar">
          <span>{workspaceHeading}</span>
          <div className="authenticated-layout__topbar-actions">
            <span>{roleLabel}</span>
            <button
              className="authenticated-layout__logout"
              onClick={handleLogout}
              type="button"
            >
              Se déconnecter
            </button>
          </div>
        </header> : null}
        <main className="authenticated-layout__content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
