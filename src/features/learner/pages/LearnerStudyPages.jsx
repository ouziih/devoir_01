import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../../../api/apiError'
import { useAuth } from '../../auth/auth.hooks'
import CoursePagination from '../../courses/components/CoursePagination'
import CourseLiveBadge from '../../courses/components/CourseLiveBadge'
import {
  getEnrollmentProgress,
  getMyEnrollments,
  unenroll,
} from '../../dashboard/dashboard.api'
import useDashboardResource from '../../dashboard/useDashboardResource'
import '../../courses/pages/CourseListPage.css'

function useStudyData(includeProgress) {
  const { session } = useAuth()
  const token = session?.access_token
  const [page, setPage] = useState(1)
  const load = useCallback(async (signal) => {
    const response = await getMyEnrollments(token, {
      page,
      perPage: 20,
      signal,
    })
    if (!Array.isArray(response?.data)) {
      throw new ApiError('Le serveur a renvoyé une liste d’inscriptions invalide.', {
        code: 'INVALID_ENROLLMENTS_RESPONSE',
      })
    }

    if (!includeProgress) return response

    const enrollments = await Promise.all(
      response.data.map(async (enrollment) => {
        const progress = await getEnrollmentProgress(token, enrollment.id, { signal })
        if (!progress?.data || !Number.isInteger(progress.data.summary?.percentage)) {
          throw new ApiError('Le serveur a renvoyé une progression invalide.', {
            code: 'INVALID_PROGRESS_RESPONSE',
          })
        }
        return { ...enrollment, progress: progress.data.summary }
      }),
    )
    return { ...response, data: enrollments }
  }, [includeProgress, page, token])
  const resource = useDashboardResource(load, Boolean(token))

  return { ...resource, page, setPage, token }
}

function PageFeedback({ error, isLoading, retry }) {
  if (isLoading) {
    return <p className="course-catalog-page__state" role="status">Chargement…</p>
  }
  if (!error) return null

  return (
    <div className="course-catalog-page__state course-catalog-page__state--error">
      <p role="alert">{error.message}</p>
      <button className="btn btn-outline" onClick={retry} type="button">
        Réessayer
      </button>
    </div>
  )
}

function paginationForComponent(meta, page) {
  const totalPage = meta?.totalPage ?? meta?.total_pages ?? 1
  return {
    ...meta,
    page,
    totalPage,
    hasNextPage: page < totalPage,
    hasPreviewPage: page > 1,
  }
}

export function LearnerCoursesPage() {
  const { data: enrollments, meta, isLoading, error, retry, page, setPage, token } =
    useStudyData(false)
  const [leavingId, setLeavingId] = useState(null)
  const [actionError, setActionError] = useState(null)
  const items = Array.isArray(enrollments) ? enrollments : []

  async function leaveCourse(enrollment) {
    if (!window.confirm(`Quitter le cours « ${enrollment.course?.title ?? 'ce cours'} » ?`)) {
      return
    }

    setLeavingId(enrollment.id)
    setActionError(null)
    try {
      await unenroll(token, enrollment.id)
      retry()
    } catch (requestError) {
      setActionError(requestError.message)
    } finally {
      setLeavingId(null)
    }
  }

  return (
    <section aria-busy={isLoading} className="course-catalog-page">
      <header className="course-catalog-page__heading">
        <span className="course-catalog-page__kicker">Votre parcours</span>
        <h1>Mes cours inscrits</h1>
        <p>Reprenez une formation ou consultez les cours déjà terminés.</p>
      </header>
      <PageFeedback error={error} isLoading={isLoading} retry={retry} />
      {actionError ? <p className="course-catalog-page__state course-catalog-page__state--error" role="alert">{actionError}</p> : null}
      {!isLoading && !error && items.length === 0 ? (
        <p className="course-catalog-page__state">
          Vous n’êtes inscrit à aucun cours pour le moment.
        </p>
      ) : null}
      {!isLoading && !error && items.length > 0 ? (
        <>
          <p aria-live="polite" className="course-catalog-page__result-count">
            {meta?.total ?? items.length} inscription(s)
          </p>
          <div className="course-catalog-page__list">
            {items.map((enrollment) => (
              <article className="learner-study-card sk" key={enrollment.id}>
                <span className="sticker sticker-valid">Inscrit</span>
                <CourseLiveBadge course={enrollment.course} />
                <h2 className="learner-study-card__title">
                  {enrollment.course?.title ?? 'Cours sans titre'}
                </h2>
                <p className="learner-study-card__detail">
                  Inscrit le{' '}
                  {enrollment.created_at
                    ? new Date(enrollment.created_at).toLocaleDateString('fr-FR')
                    : 'date inconnue'}
                </p>
                <div className="learner-study-card__actions">
                  {enrollment.course?.id &&
                  enrollment.course.status === 'PUBLISHED' ? (
                    <Link
                      className="btn btn-primary btn-sm"
                      to={`/learner/course/${encodeURIComponent(enrollment.course.id)}`}
                    >
                      Ouvrir le cours ↗
                    </Link>
                  ) : (
                    <span className="learner-study-card__unavailable">
                      Ce cours n’est pas disponible dans le catalogue public.
                    </span>
                  )}
                  <button
                    className="btn btn-outline btn-sm"
                    disabled={leavingId === enrollment.id}
                    onClick={() => leaveCourse(enrollment)}
                    type="button"
                  >
                    {leavingId === enrollment.id ? 'Désinscription…' : 'Quitter ce cours'}
                  </button>
                </div>
              </article>
            ))}
          </div>
          {meta ? (
            <CoursePagination
              label="Pagination de mes cours"
              onPageChange={setPage}
              pagination={paginationForComponent(meta, page)}
            />
          ) : null}
        </>
      ) : null}
    </section>
  )
}

export function LearnerProgressPage() {
  const { data: enrollments, meta, isLoading, error, retry, page, setPage } =
    useStudyData(true)
  const items = Array.isArray(enrollments) ? enrollments : []

  return (
    <section aria-busy={isLoading} className="course-catalog-page">
      <header className="course-catalog-page__heading">
        <span className="course-catalog-page__kicker">Votre parcours</span>
        <h1>Ma progression</h1>
        <p>Suivez les leçons terminées dans chacune de vos formations.</p>
      </header>
      <PageFeedback error={error} isLoading={isLoading} retry={retry} />
      {!isLoading && !error && items.length === 0 ? (
        <p className="course-catalog-page__state">
          Votre progression apparaîtra après votre inscription à un cours.
        </p>
      ) : null}
      {!isLoading && !error && items.length > 0 ? (
        <>
          <div className="course-catalog-page__list">
            {items.map((enrollment) => {
              const progress = enrollment.progress

              return (
                <article className="learner-study-card learner-study-card--progress sk" key={enrollment.id}>
                  <span className="course-catalog-page__kicker">Votre progression</span>
                  <h2 className="learner-study-card__title">
                    {enrollment.course?.title ?? 'Cours sans titre'}
                  </h2>
                  <CourseLiveBadge course={enrollment.course} />
                  <p className="learner-study-card__detail">
                    {progress.completed_lessons} sur {progress.total_lessons} leçon(s) terminée(s)
                  </p>
                  <div className="learner-study-card__progress">
                    <progress
                      aria-label={`Progression de ${enrollment.course?.title ?? 'ce cours'}`}
                      max="100"
                      value={progress.percentage}
                    />
                    <strong>{progress.percentage}%</strong>
                  </div>
                  {enrollment.course?.id &&
                  enrollment.course.status === 'PUBLISHED' ? (
                    <div className="learner-study-card__actions">
                      <Link
                        className="btn btn-primary btn-sm"
                        to={`/learner/course/${encodeURIComponent(enrollment.course.id)}`}
                      >
                        Continuer le cours ↗
                      </Link>
                    </div>
                  ) : null}
                </article>
              )
            })}
          </div>
          {meta ? (
            <CoursePagination
              label="Pagination de ma progression"
              onPageChange={setPage}
              pagination={paginationForComponent(meta, page)}
            />
          ) : null}
        </>
      ) : null}
    </section>
  )
}
