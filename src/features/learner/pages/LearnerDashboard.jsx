import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/auth.hooks'
import usePublishedCourses from '../../courses/usePublishedCourses'
import CourseLiveBadge from '../../courses/components/CourseLiveBadge'
import DashboardMetric from '../../dashboard/components/DashboardMetric'
import DashboardNotice from '../../dashboard/components/DashboardNotice'
import useLearnerDashboardData from '../hooks/useLearnerDashboardData'
import './LearnerDashboard.css'

function BookIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 48 48">
      <path d="M7 10.5c6-2 12.1-1 17 2.2v25c-4.9-3.2-11-4.2-17-2.2v-25Z" />
      <path d="M41 10.5c-6-2-12.1-1-17 2.2v25c4.9-3.2 11-4.2 17-2.2v-25Z" />
      <path d="M24 13v25" />
      <path d="m31 6 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5L31 6Z" />
    </svg>
  )
}

function CalendarIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 48 48">
      <rect height="30" rx="4" width="34" x="7" y="11" />
      <path d="M15 7v8m18-8v8M7 20h34" />
      <path d="M16 27h5m6 0h5m-16 7h5m6 0h5" />
    </svg>
  )
}

export default function LearnerDashboard() {
  const { user, session } = useAuth()
  const {
    data: learnerData,
    isLoading: enrollmentsLoading,
    error: enrollmentsError,
    retry: retryEnrollments,
  } = useLearnerDashboardData(session?.access_token)
  const {
    pagination,
    isLoading: coursesLoading,
    error: coursesError,
    retry,
  } = usePublishedCourses({ page: 1, limit: 1 })
  const learnerName =
    (typeof user?.name === 'string' && user.name.trim()) ||
    (typeof user?.email === 'string' && user.email.trim()) ||
    'Apprenant'
  const enrollments = learnerData?.enrollments ?? []

  return (
    <div className="dashboard-role-page dashboard-role-page--learner learner-dashboard sk">
      <span aria-hidden="true" className="dashboard-role-page__binder" />
      <header className="dashboard-role-page__welcome learner-dashboard__welcome">
        <div>
          <span className="dashboard-role-page__kicker learner-dashboard__kicker">
            Votre espace d&apos;apprentissage
          </span>
          <h1>Bonjour, {learnerName}.</h1>
          <p>Reprenez votre parcours là où vous en étiez.</p>
        </div>
        <Link className="btn dashboard-role-page__action btn-lg" to="/learner/catalogue">
          Explorer les cours <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <section aria-label="Cours disponibles" className="dashboard-metrics">
        <DashboardMetric
          label="Cours publiés à découvrir"
          value={pagination?.total}
          detail="Cours actuellement proposés dans le catalogue public"
          status={coursesLoading ? 'loading' : coursesError ? 'error' : 'ready'}
        />
        <DashboardMetric
          label="Cours inscrits"
          value={learnerData?.totalEnrollments}
          detail="Formations associées à votre compte"
          status={enrollmentsLoading ? 'loading' : enrollmentsError ? 'error' : 'ready'}
        />
        <DashboardMetric
          label="Progression moyenne"
          value={learnerData ? `${learnerData.averageProgress}%` : undefined}
          detail="Moyenne des trois inscriptions les plus récentes"
          status={enrollmentsLoading ? 'loading' : enrollmentsError ? 'error' : 'ready'}
        />
        {enrollmentsError ? (
          <div className="learner-dashboard__data-error">
            <p role="alert">{enrollmentsError.message}</p>
            <button className="btn btn-outline" onClick={retryEnrollments} type="button">
              Réessayer
            </button>
          </div>
        ) : null}
        {coursesError ? (
          <div className="learner-dashboard__data-error">
            <p role="alert">{coursesError.message}</p>
            <button className="btn btn-outline" onClick={retry} type="button">
              Réessayer
            </button>
          </div>
        ) : null}
      </section>

      <section
        aria-labelledby="learner-live-title"
        className="learner-dashboard__live sk"
      >
        <span aria-hidden="true" className="scotch" />
        <div className="learner-dashboard__live-mark" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="learner-dashboard__live-copy">
          <span className="learner-dashboard__kicker">Ateliers en direct</span>
          <h2 id="learner-live-title">Les données de visio ne sont pas encore disponibles.</h2>
          <p>
            Cette page ne reçoit pas encore de données de sessions en cours ou
            de rendez-vous à venir.
          </p>
        </div>
        <Link className="btn btn-outline" to="/learner/visio">
          Ouvrir les visios <span aria-hidden="true">↗</span>
        </Link>
      </section>

      <div className="learner-dashboard__sections">
        <section
          aria-labelledby="learner-courses-title"
          className="learner-dashboard__courses"
        >
          <div className="learner-dashboard__section-heading">
            <div>
              <span className="learner-dashboard__kicker">Votre parcours</span>
              <h2 id="learner-courses-title">Mes cours actifs</h2>
            </div>
            <Link to="/learner/courses">
              Voir mes cours <span aria-hidden="true">↗</span>
            </Link>
          </div>

          {enrollmentsLoading ? (
            <p className="learner-dashboard__empty" role="status">
              Chargement de vos cours inscrits…
            </p>
          ) : null}
          {!enrollmentsLoading && !enrollmentsError && enrollments.length > 0 ? (
            <ul className="learner-dashboard__enrollment-list">
              {enrollments.map((enrollment) => (
                <li className="learner-dashboard__enrollment" key={enrollment.id}>
                  <BookIcon />
                  <div>
                    <h3>{enrollment.course?.title ?? 'Cours sans titre'}</h3>
                    <CourseLiveBadge course={enrollment.course} />
                    <p>
                      {enrollment.progress?.completed_lessons ?? 0}/
                      {enrollment.progress?.total_lessons ?? 0} leçon(s) ·{' '}
                      {enrollment.progress?.percentage ?? 0}% terminé
                    </p>
                  </div>
                  {enrollment.course?.id ? (
                    <Link to={`/learner/course/${encodeURIComponent(enrollment.course.id)}`}>
                      Continuer <span aria-hidden="true">↗</span>
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
          {!enrollmentsLoading && !enrollmentsError && enrollments.length === 0 ? (
            <div className="learner-dashboard__empty">
              <BookIcon />
              <div>
                <h3>Vous n’êtes inscrit à aucun cours pour le moment.</h3>
                <p>Choisissez une formation pour commencer votre parcours.</p>
              </div>
              <Link className="btn btn-primary" to="/learner/catalogue">
                Parcourir le catalogue
              </Link>
            </div>
          ) : null}
          {enrollmentsError ? (
            <DashboardNotice title="Cours inscrits indisponibles">
              Vos cours ne peuvent pas être chargés pour le moment.
            </DashboardNotice>
          ) : null}
        </section>

        <aside className="learner-dashboard__aside">
          <section
            aria-labelledby="learner-enrollments-title"
            className="learner-dashboard__panel"
          >
            <span className="learner-dashboard__kicker">Suivi</span>
            <h2 id="learner-enrollments-title">Mes inscriptions</h2>
            <p>
              {enrollmentsLoading
                ? 'Chargement des inscriptions…'
                : `${learnerData?.totalEnrollments ?? 0} inscription(s) enregistrée(s).`}
            </p>
            <Link to="/learner/courses">
              Consulter mes cours <span aria-hidden="true">↗</span>
            </Link>
          </section>

          <section
            aria-labelledby="learner-visios-title"
            className="learner-dashboard__panel learner-dashboard__panel--calendar"
          >
            <CalendarIcon />
            <span className="learner-dashboard__kicker">À venir</span>
            <h2 id="learner-visios-title">Prochaines visios</h2>
            <p>
              Le calendrier ne peut pas afficher de rendez-vous tant que les
              données de visio ne sont pas fournies à l’application.
            </p>
            <Link to="/learner/visio">
              Voir le planning <span aria-hidden="true">↗</span>
            </Link>
          </section>
        </aside>
      </div>
    </div>
  )
}
