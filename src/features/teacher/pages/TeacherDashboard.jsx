import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/auth.hooks'
import DashboardMetric from '../../dashboard/components/DashboardMetric'
import DashboardNotice from '../../dashboard/components/DashboardNotice'
import CourseLiveBadge from '../../courses/components/CourseLiveBadge'
import useTeacherDashboardData from '../hooks/useTeacherDashboardData'

function getDisplayName(user) {
  return (
    (typeof user?.name === 'string' && user.name.trim()) ||
    (typeof user?.email === 'string' && user.email.trim()) ||
    'Enseignant'
  )
}

export default function TeacherDashboard() {
  const { user, session } = useAuth()
  const { courses, pagination, isLoading, error, retry } =
    useTeacherDashboardData(user?.id, session?.access_token, 1, true)
  const courseStatus = isLoading ? 'loading' : error ? 'error' : 'ready'
  const enrollmentCount = courses.reduce(
    (total, course) => total + (course.enrollmentCount ?? 0),
    0,
  )
  const progressValues = courses.filter((course) => course.enrollmentCount > 0)
  const averageProgress = progressValues.length
    ? Math.round(
        progressValues.reduce((total, course) => total + course.averageProgress, 0) /
          progressValues.length,
      )
    : 0

  return (
    <div className="dashboard-role-page dashboard-role-page--teacher sk">
      <span aria-hidden="true" className="dashboard-role-page__binder" />
      <header className="dashboard-role-page__welcome">
        <div>
          <span className="dashboard-role-page__kicker">Espace enseignant</span>
          <h1>Bonjour, {getDisplayName(user)}.</h1>
          <p>Retrouvez ici les données disponibles sur vos cours.</p>
        </div>
        <Link className="btn dashboard-role-page__action" to="/teacher/courses">
          Gérer mes cours <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <section aria-label="Indicateurs enseignant" className="dashboard-metrics">
        <DashboardMetric
          label="Mes cours (tous statuts)"
          value={pagination?.total}
          detail="Cours associés à votre compte"
          status={courseStatus}
        />
        <DashboardMetric
          label="Inscriptions"
          value={isLoading || error ? undefined : enrollmentCount}
          detail="Inscriptions rattachées aux cours affichés"
          status={courseStatus}
        />
        <DashboardMetric
          label="Progression des apprenants"
          value={isLoading || error
            ? undefined
            : progressValues.length > 0
              ? `${averageProgress}%`
              : '—'}
          detail={
            progressValues.length > 0
              ? 'Moyenne des progressions des apprenants inscrits'
              : 'Aucun apprenant inscrit aux cours affichés'
          }
          status={courseStatus}
        />
      </section>

      <section
        aria-labelledby="teacher-courses-title"
        className="dashboard-role-page__section"
      >
        <div className="dashboard-role-page__section-heading">
          <h2 id="teacher-courses-title">Mes cours récents</h2>
          <Link to="/teacher/courses">
            Voir tous mes cours <span aria-hidden="true">↗</span>
          </Link>
        </div>

        {isLoading ? (
          <p className="dashboard-role-page__feedback" role="status">
            Chargement de vos cours…
          </p>
        ) : null}
        {error ? (
          <div>
            <p className="dashboard-role-page__feedback dashboard-role-page__feedback--error" role="alert">
              {error.message}
            </p>
            <button className="btn btn-outline" onClick={retry} type="button">
              Réessayer
            </button>
          </div>
        ) : null}
        {!isLoading && !error && courses.length === 0 ? (
          <p className="dashboard-role-page__feedback">
            Aucun cours publié n’est associé à votre compte.
          </p>
        ) : null}
        {!isLoading && !error && courses.length > 0 ? (
          <ul className="dashboard-role-page__course-list">
            {courses.map((course) => (
              <li className="dashboard-role-page__course" key={course.id}>
                <div className="dashboard-role-page__course-topline">
                  <span className="dashboard-role-page__course-status">
                    {course.status === 'PUBLISHED'
                      ? 'Publié'
                      : course.status === 'DRAFT'
                        ? 'Brouillon'
                        : 'Archivé'}
                  </span>
                </div>
                <h3>{course.title}</h3>
                <CourseLiveBadge course={course} />
                {course.description ? <p>{course.description}</p> : null}
                <p>
                  {course.enrollmentCount} inscrit(s) · progression moyenne{' '}
                  {course.averageProgress}%
                </p>
                <Link to={`/teacher/course/${encodeURIComponent(course.id)}`}>
                  Gérer le cours et ses leçons <span aria-hidden="true">↗</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="dashboard-role-page__section">
        <DashboardNotice title="Ateliers en direct">
          Les informations de visio ne sont pas encore reliées à cette page.
        </DashboardNotice>
      </section>
    </div>
  )
}
