import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../../../api/apiError'
import { useAuth } from '../../auth/auth.hooks'
import CoursePagination from '../../courses/components/CoursePagination'
import {
  getAdminActivity,
  getAllEnrollments,
  getCourses,
  archiveCourse,
  publishCourse,
  unpublishCourse,
  unenroll,
} from '../../dashboard/dashboard.api'
import useDashboardResource from '../../dashboard/useDashboardResource'
import '../../courses/pages/CourseListPage.css'
import './AdminDataPages.css'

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

function useAdminSession() {
  const { session } = useAuth()
  return session?.access_token
}

function paginationForComponent(meta) {
  const totalPage = meta?.totalPage ?? meta?.total_pages ?? 1
  const page = meta?.page ?? 1
  return {
    ...meta,
    page,
    totalPage,
    hasNextPage: page < totalPage,
    hasPreviewPage: page > 1,
  }
}

export function AdminCoursesPage() {
  const token = useAdminSession()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [filters, setFilters] = useState({ search: '', status: '' })
  const [mutatingCourseId, setMutatingCourseId] = useState(null)
  const [mutationError, setMutationError] = useState(null)
  const load = useCallback(async (signal) => {
    const response = await getCourses(token, {
      page,
      limit: 20,
      scope: 'all',
      ...(filters.search ? { search: filters.search } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      signal,
    })
    if (!Array.isArray(response?.data?.courses)) {
      throw new ApiError('Le serveur a renvoyé une liste de cours invalide.', {
        code: 'INVALID_COURSES_RESPONSE',
      })
    }
    return response
  }, [filters, page, token])
  const { data, isLoading, error, retry } = useDashboardResource(load, Boolean(token))
  const courses = data?.courses ?? []

  async function changeCourseStatus(course, action, confirmMessage) {
    if (confirmMessage && !window.confirm(confirmMessage)) return

    setMutatingCourseId(course.id)
    setMutationError(null)
    try {
      await action(token, course.id)
      retry()
    } catch (requestError) {
      setMutationError(requestError.message)
    } finally {
      setMutatingCourseId(null)
    }
  }

  function applyFilters(event) {
    event.preventDefault()
    setPage(1)
    setFilters({ search: search.trim(), status })
  }

  return (
    <section aria-busy={isLoading} className="course-catalog-page">
      <header className="course-catalog-page__heading">
        <span className="course-catalog-page__kicker">Administration</span>
        <h1>Cours &amp; modules</h1>
        <p>Publiez, dépubliez ou archivez les cours, puis gérez leur programme.</p>
      </header>
      <form className="admin-data-pages__filters" onSubmit={applyFilters}>
        <label>
          Rechercher
          <input
            onChange={(event) => setSearch(event.target.value)}
            value={search}
          />
        </label>
        <label>
          Statut
          <select onChange={(event) => setStatus(event.target.value)} value={status}>
            <option value="">Tous</option>
            <option value="DRAFT">Brouillon</option>
            <option value="PUBLISHED">Publié</option>
            <option value="ARCHIVED">Archivé</option>
          </select>
        </label>
        <button className="btn btn-primary" type="submit">Filtrer</button>
      </form>
      <PageFeedback error={error} isLoading={isLoading} retry={retry} />
      {mutationError ? <p className="course-catalog-page__state course-catalog-page__state--error" role="alert">{mutationError}</p> : null}
      {!isLoading && !error && courses.length === 0 ? (
        <p className="course-catalog-page__state">Aucun cours ne correspond aux filtres.</p>
      ) : null}
      {!isLoading && !error && courses.length > 0 ? (
        <>
          <div className="admin-data-pages__list">
            {courses.map((course) => (
              <article className="admin-data-pages__card sk" key={course.id}>
                <span className="sticker sticker-published">
                  {course.status === 'PUBLISHED'
                    ? 'Publié'
                    : course.status === 'DRAFT'
                      ? 'Brouillon'
                      : 'Archivé'}
                </span>
                <h2>{course.title}</h2>
                {course.description ? <p>{course.description}</p> : null}
                <small>
                  Enseignant : {course.teacher?.name ?? course.teacher_id ?? 'Non renseigné'}
                </small>
                <div className="admin-data-pages__actions">
                  <Link
                    className="btn btn-outline btn-sm"
                    to={`/admin/course/${encodeURIComponent(course.id)}`}
                  >
                    Gérer le cours &amp; ses modules
                  </Link>
                  {course.status === 'PUBLISHED' ? (
                    <>
                      <button
                        className="btn btn-outline btn-sm"
                        disabled={mutatingCourseId === course.id}
                        onClick={() => changeCourseStatus(course, unpublishCourse)}
                        type="button"
                      >
                        Dépublier
                      </button>
                      <button
                        className="btn btn-outline btn-sm"
                        disabled={mutatingCourseId === course.id}
                        onClick={() =>
                          changeCourseStatus(
                            course,
                            archiveCourse,
                            `Archiver le cours « ${course.title} » ?`,
                          )
                        }
                        type="button"
                      >
                        Archiver
                      </button>
                    </>
                  ) : (
                    <button
                      className="btn btn-outline btn-sm"
                      disabled={mutatingCourseId === course.id}
                      onClick={() => changeCourseStatus(course, publishCourse)}
                      type="button"
                    >
                      {course.status === 'ARCHIVED' ? 'Réactiver' : 'Publier'}
                    </button>
                  )}
                  {mutatingCourseId === course.id ? <small role="status">Mise à jour…</small> : null}
                </div>
              </article>
            ))}
          </div>
          {data?.pagination ? (
            <CoursePagination
              label="Pagination des cours administrateur"
              onPageChange={setPage}
              pagination={paginationForComponent(data.pagination)}
            />
          ) : null}
        </>
      ) : null}
    </section>
  )
}

export function AdminEnrollmentsPage() {
  const token = useAdminSession()
  const [page, setPage] = useState(1)
  const [removingEnrollmentId, setRemovingEnrollmentId] = useState(null)
  const [mutationError, setMutationError] = useState(null)
  const load = useCallback(
    (signal) => getAllEnrollments(token, { page, perPage: 20, signal }),
    [page, token],
  )
  const { data, meta, isLoading, error, retry } = useDashboardResource(load, Boolean(token))
  const enrollments = Array.isArray(data) ? data : []

  async function removeEnrollment(enrollment) {
    if (
      !window.confirm(
        `Retirer l’inscription de ${enrollment.user?.name ?? 'cet apprenant'} au cours « ${enrollment.course?.title ?? 'sans titre'} » ?`,
      )
    ) {
      return
    }

    setRemovingEnrollmentId(enrollment.id)
    setMutationError(null)
    try {
      await unenroll(token, enrollment.id)
      retry()
    } catch (requestError) {
      setMutationError(requestError.message)
    } finally {
      setRemovingEnrollmentId(null)
    }
  }

  return (
    <section aria-busy={isLoading} className="course-catalog-page">
      <header className="course-catalog-page__heading">
        <span className="course-catalog-page__kicker">Administration</span>
        <h1>Inscriptions</h1>
        <p>Consultez les apprenants inscrits à chaque formation.</p>
      </header>
      <PageFeedback error={error} isLoading={isLoading} retry={retry} />
      {mutationError ? <p className="course-catalog-page__state course-catalog-page__state--error" role="alert">{mutationError}</p> : null}
      {!isLoading && !error && enrollments.length === 0 ? (
        <p className="course-catalog-page__state">Aucune inscription enregistrée.</p>
      ) : null}
      {!isLoading && !error && enrollments.length > 0 ? (
        <>
          <div className="admin-data-pages__list">
            {enrollments.map((enrollment) => (
              <article className="admin-data-pages__card sk" key={enrollment.id}>
                <h2>{enrollment.course?.title ?? 'Cours sans titre'}</h2>
                <p>
                  {enrollment.user?.name ?? 'Apprenant'} ·{' '}
                  {enrollment.user?.email ?? 'Email indisponible'}
                </p>
                <small>
                  Inscription :{' '}
                  {enrollment.created_at
                    ? new Date(enrollment.created_at).toLocaleDateString('fr-FR')
                    : 'date inconnue'}
                </small>
                <div className="admin-data-pages__actions">
                  <button
                    className="btn btn-outline btn-sm"
                    disabled={removingEnrollmentId === enrollment.id}
                    onClick={() => removeEnrollment(enrollment)}
                    type="button"
                  >
                    {removingEnrollmentId === enrollment.id
                      ? 'Retrait…'
                      : 'Retirer l’inscription'}
                  </button>
                </div>
              </article>
            ))}
          </div>
          {meta ? (
            <CoursePagination
              label="Pagination des inscriptions"
              onPageChange={setPage}
              pagination={paginationForComponent(meta)}
            />
          ) : null}
        </>
      ) : null}
    </section>
  )
}

export function AdminActivityPage() {
  const token = useAdminSession()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const load = useCallback(async (signal) => {
    const response = await getAdminActivity(token, {
      page,
      perPage: 20,
      search: appliedSearch,
      signal,
    })
    if (!Array.isArray(response?.data)) {
      throw new ApiError('Le serveur a renvoyé un journal d’activité invalide.', {
        code: 'INVALID_ACTIVITY_RESPONSE',
      })
    }
    return response
  }, [appliedSearch, page, token])
  const { data, meta, isLoading, error, retry } = useDashboardResource(load, Boolean(token))
  const events = Array.isArray(data) ? data : []

  function applySearch(event) {
    event.preventDefault()
    setPage(1)
    setAppliedSearch(search.trim())
  }

  return (
    <section aria-busy={isLoading} className="course-catalog-page">
      <header className="course-catalog-page__heading">
        <span className="course-catalog-page__kicker">Administration</span>
        <h1>Journal d’activité</h1>
        <p>Actions d’authentification, d’administration et opérations métier récentes.</p>
      </header>
      <form className="admin-data-pages__filters" onSubmit={applySearch}>
        <label>
          Rechercher un événement
          <input onChange={(event) => setSearch(event.target.value)} value={search} />
        </label>
        <button className="btn btn-primary" type="submit">Rechercher</button>
      </form>
      <PageFeedback error={error} isLoading={isLoading} retry={retry} />
      {!isLoading && !error && events.length === 0 ? (
        <p className="course-catalog-page__state">Aucune activité trouvée.</p>
      ) : null}
      {!isLoading && !error && events.length > 0 ? (
        <>
          <div className="admin-data-pages__list">
            {events.map((event) => (
              <article className="admin-data-pages__card sk" key={event.id}>
                <h2>{event.type}</h2>
                <p>{event.status === 'success' ? 'Action réussie' : 'Échec de l’action'}</p>
                <small>
                  {event.created_at
                    ? new Date(event.created_at).toLocaleString('fr-FR')
                    : 'date inconnue'}
                  {event.user_id ? ` · utilisateur ${event.user_id}` : ''}
                </small>
              </article>
            ))}
          </div>
          {meta ? (
            <CoursePagination
              label="Pagination du journal d’activité"
              onPageChange={setPage}
              pagination={paginationForComponent(meta)}
            />
          ) : null}
        </>
      ) : null}
    </section>
  )
}
