import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import authenticatedClient, { authConfig } from '../../../api/authenticatedClient'
import { useAuth } from '../../auth/auth.hooks'
import '../../courses/pages/CourseListPage.css'

export default function TeacherLiveRoomsPage() {
  const { session } = useAuth()
  const [rooms, setRooms] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    authenticatedClient.get('/api/live-sessions', authConfig(session?.access_token, controller.signal))
      .then((response) => setRooms((response.data ?? []).filter((item) => item.status === 'live')))
      .catch((requestError) => { if (!controller.signal.aborted) setError(requestError.response?.data?.error?.message ?? 'Impossible de charger les salles hôte.') })
    return () => controller.abort()
  }, [session?.access_token])
  return <section className="course-catalog-page teacher-live-rooms"><header className="course-catalog-page__heading"><span className="course-catalog-page__kicker">Espace enseignant</span><h1>Salle hôte Live</h1><p>Retrouvez ici les salles déjà ouvertes et leurs commandes d’animation.</p></header>{error ? <p className="course-catalog-page__state course-catalog-page__state--error" role="alert">{error}</p> : null}<div className="course-catalog-page__list">{rooms.map((room) => <article className="learner-study-card sk" key={room.id}><span className="sticker sticker-live">● EN DIRECT</span><h2 className="learner-study-card__title">{room.title}</h2><p>{room.course_title ?? room.course?.title ?? 'Cours'}</p><Link className="btn btn-primary btn-sm" to={`/teacher/live/${encodeURIComponent(room.id)}`}>Ouvrir la salle hôte →</Link></article>)}{!rooms.length && !error ? <p className="course-catalog-page__state">Aucune salle n’est actuellement ouverte. Pour créer ou planifier une séance, consultez le planning visio.</p> : null}</div></section>
}
