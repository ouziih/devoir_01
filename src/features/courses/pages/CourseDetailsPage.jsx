import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../auth/auth.hooks'
import {
  getEnrollmentProgress,
  getMyEnrollments,
  selfEnroll,
  unenroll,
  updateLessonProgress,
} from '../../dashboard/dashboard.api'
import useDashboardResource from '../../dashboard/useDashboardResource'
import DashboardNotice from '../../dashboard/components/DashboardNotice'
import CourseEditor from '../components/CourseEditor'
import CourseLiveBadge from '../components/CourseLiveBadge'
import useCourseDetails from '../useCourseDetails'
import './CourseDetailsPage.css'

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function getReturnPath(role) {
  if (role === 'learner') {
    return { to: '/learner/catalogue', label: 'Retour au catalogue' }
  }
  if (role === 'teacher') {
    return { to: '/teacher/courses', label: 'Retour à mes cours' }
  }
  if (role === 'admin') {
    return { to: '/admin/courses', label: 'Retour aux cours' }
  }
  return { to: '/catalogue', label: 'Retour au catalogue' }
}

function getVideoSource(value) {
  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase()

    if (/\.(mp4|webm|ogg)$/i.test(url.pathname)) {
      return { kind: 'file', url: value }
    }

    let youtubeId = null
    if (host === 'youtu.be') {
      youtubeId = url.pathname.split('/').filter(Boolean)[0]
    } else if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com'
    ) {
      youtubeId =
        url.searchParams.get('v') ??
        url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] ??
        null
    }
    if (youtubeId && /^[\w-]+$/.test(youtubeId)) {
      return {
        kind: 'embed',
        url: `https://www.youtube-nocookie.com/embed/${youtubeId}`,
      }
    }

    const vimeoId = url.pathname.match(/^\/(?:video\/)?(\d+)\/?$/)?.[1]
    if (
      vimeoId &&
      (host === 'vimeo.com' ||
        host === 'www.vimeo.com' ||
        host === 'player.vimeo.com')
    ) {
      return { kind: 'embed', url: `https://player.vimeo.com/video/${vimeoId}` }
    }

    return null
  } catch {
    return null
  }
}

function LessonVideo({ video }) {
  const title = video.title?.trim() || 'Vidéo de la leçon'
  const source = getVideoSource(video.url)

  return (
    <li className="course-details-page__video">
      {source?.kind === 'file' ? (
        <video aria-label={title} controls playsInline preload="metadata" src={source.url}>
          Votre navigateur ne peut pas lire cette vidéo.
        </video>
      ) : source?.kind === 'embed' ? (
        <iframe
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          src={source.url}
          title={title}
        />
      ) : (
        <a href={video.url} rel="noopener noreferrer" target="_blank">
          Ouvrir la vidéo ↗
        </a>
      )}
      <span>{title}</span>
    </li>
  )
}

export default function CourseDetailsPage() {
  const { courseId } = useParams()
  const { user, session } = useAuth()
  const token = session?.access_token
  const { course, isLoading, error, retry } = useCourseDetails(
    courseId,
    token,
  )
  const [failedImageUrl, setFailedImageUrl] = useState(null)
  const [hasJustEnrolled, setHasJustEnrolled] = useState(false)
  const [isEnrolling, setIsEnrolling] = useState(false)
  const [isUnenrolling, setIsUnenrolling] = useState(false)
  const [enrollmentError, setEnrollmentError] = useState(null)
  const [progressOverrides, setProgressOverrides] = useState({})
  const [updatingLessonId, setUpdatingLessonId] = useState(null)
  const [progressError, setProgressError] = useState(null)
  const loadEnrollment = useCallback(
    async (signal) => {
      const response = await getMyEnrollments(token, {
        page: 1,
        perPage: 1,
        courseId,
        signal,
      })
      if (!Array.isArray(response?.data)) return response
      const enrollment = response.data[0]
      if (!enrollment) return { ...response, data: null }
      const progress = await getEnrollmentProgress(token, enrollment.id, { signal })
      if (!Array.isArray(progress?.data?.progress)) {
        throw new Error('Le serveur a renvoyé une progression de cours invalide.')
      }
      return {
        ...response,
        data: {
          enrollment,
          completedLessonIds: progress.data.progress
            .filter((item) => item.is_completed)
            .map((item) => item.lesson_id),
        },
      }
    },
    [courseId, token],
  )
  const {
    data: matchingEnrollments,
    isLoading: enrollmentChecking,
    error: enrollmentCheckError,
    retry: retryEnrollmentCheck,
  } = useDashboardResource(loadEnrollment, user?.role === 'learner' && Boolean(token))
  const returnPath = getReturnPath(user?.role)
  const hasImage = course?.image && failedImageUrl !== course.image
  const modules = Array.isArray(course?.modules) ? course.modules : []
  const canManageCourse =
    user?.role === 'admin' ||
    (user?.role === 'teacher' && course?.teacher_id === user.id)
  const isEnrolled =
    hasJustEnrolled ||
    Boolean(matchingEnrollments?.enrollment)
  const completedLessonIds = new Set(matchingEnrollments?.completedLessonIds ?? [])

  function isLessonCompleted(lessonId) {
    return progressOverrides[lessonId] ?? completedLessonIds.has(lessonId)
  }

  async function enroll() {
    setIsEnrolling(true)
    setEnrollmentError(null)
    try {
      await selfEnroll(token, courseId)
      setHasJustEnrolled(true)
      retryEnrollmentCheck()
      retry()
    } catch (requestError) {
      setEnrollmentError(requestError)
    } finally {
      setIsEnrolling(false)
    }
  }

  async function leaveCourse() {
    const enrollment = matchingEnrollments?.enrollment
    if (!enrollment || !window.confirm(`Quitter le cours « ${course.title} » ?`)) {
      return
    }

    setIsUnenrolling(true)
    setEnrollmentError(null)
    try {
      await unenroll(token, enrollment.id)
      setHasJustEnrolled(false)
      retryEnrollmentCheck()
      retry()
    } catch (requestError) {
      setEnrollmentError(requestError)
    } finally {
      setIsUnenrolling(false)
    }
  }

  async function toggleLessonProgress(lessonId) {
    const enrollment = matchingEnrollments?.enrollment
    if (!enrollment) return

    const isCompleted = !isLessonCompleted(lessonId)
    setUpdatingLessonId(lessonId)
    setProgressError(null)
    try {
      await updateLessonProgress(token, enrollment.id, lessonId, isCompleted)
      setProgressOverrides((overrides) => ({ ...overrides, [lessonId]: isCompleted }))
    } catch (requestError) {
      setProgressError(requestError)
    } finally {
      setUpdatingLessonId(null)
    }
  }

  return (
    <main className="course-details-page">
      <Link className="course-details-page__back" to={returnPath.to}>
        ← {returnPath.label}
      </Link>

      {isLoading ? (
        <p className="course-details-page__state" role="status">
          Chargement de la fiche du cours…
        </p>
      ) : null}
      {error ? (
        <div className="course-details-page__state course-details-page__state--error">
          <p role="alert">
            {error.status === 404
              ? 'Ce cours est introuvable ou n’est plus publié.'
              : error.message}
          </p>
          {error.status !== 404 ? (
            <button className="btn btn-outline" onClick={retry} type="button">
              Réessayer
            </button>
          ) : null}
        </div>
      ) : null}

      {!isLoading && !error && course ? (
        <>
          <article className="course-details-page__sheet sk">
            <span aria-hidden="true" className="scotch" />
            <header className="course-details-page__header">
              <div className="course-details-page__copy">
                <span className="course-details-page__kicker">Fiche de cours</span>
                {user?.role === 'learner' ? <span className="sticker sticker-valid">{isEnrolled ? 'Inscrit' : 'Disponible'}</span> : <span className="sticker sticker-published">{course.status === 'PUBLISHED' ? 'Publié' : course.status}</span>}
                <CourseLiveBadge course={course} />
                <h1>{course.title}</h1>
                <p className="course-details-page__description">
                  {course.description?.trim() ||
                    'Aucune description n’a été renseignée pour ce cours.'}
                </p>
                {course.teacher?.name ? (
                  <div className="course-details-page__teacher">
                    <span aria-hidden="true" className="course-details-page__avatar">
                      {getInitials(course.teacher.name)}
                    </span>
                    <span>
                      <span className="course-details-page__teacher-label">
                        Enseignant
                      </span>
                      <strong>{course.teacher.name}</strong>
                    </span>
                  </div>
                ) : null}
                {canManageCourse ? (
                  <a
                    className="btn btn-primary course-details-page__manage-program"
                    href="#course-editor-curriculum"
                  >
                    Accéder à la gestion des modules et leçons ↓
                  </a>
                ) : null}
                {user?.role === 'learner' ? (
                  <div className="course-details-page__enrollment">
                    {enrollmentCheckError ? (
                      <div role="alert">
                        <p>{enrollmentCheckError.message}</p>
                        <button
                          className="btn btn-outline"
                          onClick={retryEnrollmentCheck}
                          type="button"
                        >
                          Vérifier à nouveau
                        </button>
                      </div>
                    ) : null}
                    {enrollmentError ? <p role="alert">{enrollmentError.message}</p> : null}
                    {progressError ? <p role="alert">{progressError.message}</p> : null}
                    {isEnrolled ? (
                      <div className="course-details-page__enrolled">
                        <p role="status">✓ Vous êtes inscrit à ce cours.</p>
                        <button
                          className="btn btn-outline"
                          disabled={isUnenrolling}
                          onClick={leaveCourse}
                          type="button"
                        >
                          {isUnenrolling ? 'Désinscription…' : 'Quitter ce cours'}
                        </button>
                      </div>
                    ) : (
                      <button
                        className="btn btn-primary"
                        disabled={enrollmentChecking || isEnrolling}
                        onClick={enroll}
                        type="button"
                      >
                        {enrollmentChecking
                          ? 'Vérification…'
                          : isEnrolling
                            ? 'Inscription…'
                            : 'S’inscrire au cours'}
                      </button>
                    )}
                  </div>
                ) : null}
              </div>

              <div className="course-details-page__art">
                {hasImage ? (
                  <img
                    alt={`Illustration du cours ${course.title}`}
                    decoding="async"
                    loading="lazy"
                    onError={() => setFailedImageUrl(course.image)}
                    src={course.image}
                  />
                ) : (
                  <p>
                    {course.image
                      ? 'Illustration indisponible.'
                      : 'Aucune illustration fournie.'}
                  </p>
                )}
              </div>
            </header>
          </article>

          {canManageCourse && token ? (
            <CourseEditor
              course={course}
              isAdmin={user.role === 'admin'}
              key={course.id}
              onChanged={retry}
              token={token}
            />
          ) : null}

          <section aria-labelledby="course-program-title" className="course-details-page__program">
            <div>
              <span className="course-details-page__kicker">Contenu pédagogique</span>
              <h2 id="course-program-title">Programme du cours</h2>
            </div>
            {modules.length > 0 ? (
              <div className="course-details-page__modules">
                {modules.map((module, moduleIndex) => {
                  const lessons = Array.isArray(module.lessons) ? module.lessons : []

                  return (
                    <article className="course-details-page__module sk" key={module.id}>
                      <span className="course-details-page__module-number">
                        Module {Number.isInteger(module.order) ? module.order + 1 : moduleIndex + 1}
                      </span>
                      <h3>{module.title}</h3>
                      {lessons.length > 0 ? (
                        <ol className="course-details-page__lessons">
                          {lessons.map((lesson, lessonIndex) => {
                            const videos = Array.isArray(lesson.videos)
                              ? [...lesson.videos].sort(
                                  (first, second) => (first.order ?? 0) - (second.order ?? 0),
                                )
                              : []

                            return (
                              <li className="course-details-page__lesson" key={lesson.id}>
                                <details
                                  className="course-details-page__lesson-details"
                                  open={moduleIndex === 0 && lessonIndex === 0}
                                >
                                  <summary className="course-details-page__lesson-summary">
                                    <span className="course-details-page__lesson-number">
                                      {Number.isInteger(lesson.order)
                                        ? lesson.order + 1
                                        : lessonIndex + 1}
                                    </span>
                                    <span className="course-details-page__lesson-title">
                                      {lesson.title}
                                    </span>
                                    {user?.role === 'learner' && isEnrolled ? (
                                      <span
                                        className={`course-details-page__lesson-status${isLessonCompleted(lesson.id) ? ' course-details-page__lesson-status--complete' : ''}`}
                                      >
                                        {isLessonCompleted(lesson.id) ? 'Terminée' : 'À faire'}
                                      </span>
                                    ) : null}
                                    <span className="course-details-page__video-count">
                                      {videos.length} {videos.length === 1 ? 'vidéo' : 'vidéos'}
                                    </span>
                                  </summary>
                                  <div className="course-details-page__lesson-body">
                                    {lesson.content?.trim() &&
                                    (user?.role === 'teacher' ||
                                      user?.role === 'admin' ||
                                      (user?.role === 'learner' && isEnrolled)) ? (
                                      <p className="course-details-page__lesson-content">
                                        {lesson.content}
                                      </p>
                                    ) : user?.role === 'learner' && !isEnrolled ? (
                                      <p className="course-details-page__no-videos">
                                        Inscrivez-vous pour accéder au contenu de cette leçon.
                                      </p>
                                    ) : (
                                      <p className="course-details-page__no-videos">
                                        Aucun contenu texte renseigné pour cette leçon.
                                      </p>
                                    )}
                                    {videos.length > 0 ? (
                                      <ul className="course-details-page__videos">
                                        {videos.map((video) => (
                                          <LessonVideo key={video.id} video={video} />
                                        ))}
                                      </ul>
                                    ) : (
                                      <p className="course-details-page__no-videos">
                                        Aucune vidéo ajoutée à cette leçon.
                                      </p>
                                    )}
                                    {user?.role === 'learner' && isEnrolled ? (
                                      <button
                                        aria-pressed={isLessonCompleted(lesson.id)}
                                        className="course-details-page__lesson-progress"
                                        disabled={updatingLessonId === lesson.id}
                                        onClick={() => toggleLessonProgress(lesson.id)}
                                        type="button"
                                      >
                                        {updatingLessonId === lesson.id
                                          ? 'Enregistrement…'
                                          : isLessonCompleted(lesson.id)
                                            ? '✓ Leçon terminée — marquer comme à faire'
                                            : 'Marquer comme terminée'}
                                      </button>
                                    ) : null}
                                  </div>
                                </details>
                              </li>
                            )
                          })}
                        </ol>
                      ) : (
                        <p className="course-details-page__no-videos">
                          Aucune leçon ajoutée à ce module.
                        </p>
                      )}
                    </article>
                  )
                })}
              </div>
            ) : (
              <DashboardNotice title="Programme non disponible">
                Ce cours ne contient pas encore de modules ni de leçons.
              </DashboardNotice>
            )}
          </section>
        </>
      ) : null}
    </main>
  )
}
