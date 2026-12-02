import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/auth.hooks'
import authenticatedClient, { authConfig } from '../../../api/authenticatedClient'
import '../../courses/pages/CourseListPage.css'

export default function AdminLiveSessionsPage() {
  const { session } = useAuth()
  const [sessions, setSessions] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    authenticatedClient.get('/api/lives', authConfig(session?.access_token, controller.signal))
      .then((response) => setSessions(response.data ?? []))
      .catch((requestError) => { if (!controller.signal.aborted) setError(requestError.response?.data?.error?.message ?? 'Impossible de charger les sessions.') })
    return () => controller.abort()
  }, [session?.access_token])
  return <section className="course-catalog-page"><header className="course-catalog-page__heading"><span className="course-catalog-page__kicker">Administration</span><h1>Visios et salons</h1><p>Supervisez les sessions live et ouvrez une salle pour gérer sa modération.</p></header>{error ? <p className="course-catalog-page__state course-catalog-page__state--error" role="alert">{error}</p> : null}<div className="course-catalog-page__list">{sessions.map((item) => <article className="learner-study-card sk" key={item.id}><span className={`sticker ${item.status === 'live' ? 'sticker-live' : 'sticker-published'}`}>{item.status}</span><h2 className="learner-study-card__title">{item.title}</h2><p>{item.scheduledAt ? new Date(item.scheduledAt).toLocaleString('fr-FR') : 'Date non définie'}</p><Link className="btn btn-primary btn-sm" to={`/admin/visios/${encodeURIComponent(item.id)}`}>Superviser</Link></article>)}{sessions.length === 0 ? <p className="course-catalog-page__state">Aucune session.</p> : null}</div></section>
}
