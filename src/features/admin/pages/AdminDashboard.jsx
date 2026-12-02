import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/auth.hooks'
import DashboardMetric from '../../dashboard/components/DashboardMetric'
import DashboardNotice from '../../dashboard/components/DashboardNotice'
import useAdminDashboardData from '../hooks/useAdminDashboardData'

function getDisplayName(user) {
  return (
    (typeof user?.name === 'string' && user.name.trim()) ||
    (typeof user?.email === 'string' && user.email.trim()) ||
    'Administrateur'
  )
}

export default function AdminDashboard() {
  const { user, session } = useAuth()
  const {
    totalUsers,
    totalCourses,
    totalEnrollments,
    recentActivity,
    isLoading,
    error,
    retry,
  } = useAdminDashboardData(session?.access_token)
  const status = isLoading ? 'loading' : error ? 'error' : 'ready'

  return (
    <div className="dashboard-role-page dashboard-role-page--admin sk">
      <span aria-hidden="true" className="dashboard-role-page__binder" />
      <header className="dashboard-role-page__welcome">
        <div>
          <span className="dashboard-role-page__kicker">Administration</span>
          <h1>Bonjour, {getDisplayName(user)}.</h1>
          <p>Vue d’ensemble des données disponibles sur la plateforme.</p>
        </div>
        <Link className="btn dashboard-role-page__action" to="/admin/users">
          Gérer les utilisateurs <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <section aria-label="Indicateurs administrateur" className="dashboard-metrics">
        <DashboardMetric
          label="Comptes utilisateurs"
          value={totalUsers}
          detail="Total fourni par l’annuaire administrateur"
          status={status}
        />
        <DashboardMetric
          label="Cours (tous statuts)"
          value={totalCourses}
          detail="Cours publiés, brouillons et archivés"
          status={status}
        />
        <DashboardMetric
          label="Inscriptions"
          value={totalEnrollments}
          detail="Nombre total d’inscriptions aux cours"
          status={status}
        />
      </section>

      {error ? (
        <div className="dashboard-role-page__section">
          <p className="dashboard-role-page__feedback dashboard-role-page__feedback--error" role="alert">
            {error.message}
          </p>
          <button className="btn btn-outline" onClick={retry} type="button">
            Réessayer
          </button>
        </div>
      ) : null}

      <div className="dashboard-role-page__section dashboard-role-page__notice-grid">
        <section className="dashboard-role-page__section">
          <div className="dashboard-role-page__section-heading">
            <h2>Activité récente</h2>
            <Link to="/admin/activity">Tout voir ↗</Link>
          </div>
          {isLoading ? <p role="status">Chargement du journal…</p> : null}
          {!isLoading && !error && recentActivity.length === 0 ? (
            <p>Aucune activité enregistrée.</p>
          ) : null}
          {!isLoading && !error && recentActivity.length > 0 ? (
            <ul className="dashboard-role-page__course-list dashboard-role-page__activity-list">
              {recentActivity.map((event) => (
                <li className="dashboard-role-page__course" key={event.id}>
                  <strong>{event.type}</strong>
                  <span>{event.status === 'success' ? 'Réussi' : 'Échec'}</span>
                  <time dateTime={event.created_at}>
                    {new Date(event.created_at).toLocaleString('fr-FR')}
                  </time>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
        <DashboardNotice status="Accès rapides" title="Gestion du catalogue">
          <Link to="/admin/courses">Superviser les cours et leurs modules</Link>
          {' · '}
          <Link to="/admin/enrollments">Consulter les inscriptions</Link>
        </DashboardNotice>
      </div>
    </div>
  )
}
