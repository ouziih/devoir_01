import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../auth/auth.hooks'
import authenticatedClient, { authConfig } from '../../../api/authenticatedClient'
import LiveSessionPage from '../../live/LiveSessionPage'
import '../../courses/pages/CourseListPage.css'
import './LearnerLivesPage.css'

export function LearnerLivesPage() {
  const { session } = useAuth()
  const [sessions, setSessions] = useState([])
  const [error, setError] = useState('')
  const [summaries, setSummaries] = useState({})
  const [summaryOpenId, setSummaryOpenId] = useState(null)
  const [summaryBusyId, setSummaryBusyId] = useState(null)
  const token = session?.access_token

  useEffect(() => {
    const controller = new AbortController()
    authenticatedClient.get('/api/live-sessions', authConfig(token, controller.signal))
      .then((response) => setSessions(response.data ?? []))
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.response?.data?.error?.message ?? 'Impossible de charger les lives.')
      })
    return () => controller.abort()
  }, [token])

  const groups = useMemo(() => {
    const result = new Map()
    sessions.forEach((item) => {
      const id = item.courseId ?? item.course?.id ?? 'unknown'
      const group = result.get(id) ?? { id, title: item.course_title ?? item.course?.title ?? 'Cours', sessions: [] }
      group.sessions.push(item)
      result.set(id, group)
    })
    return [...result.values()].sort((a, b) => a.title.localeCompare(b.title, 'fr'))
  }, [sessions])

  async function toggleSummary(item) {
    if (summaryOpenId === item.id) { setSummaryOpenId(null); return }
    setSummaryOpenId(item.id)
    if (summaries[item.id]) return
    setSummaryBusyId(item.id)
    try {
      const response = await authenticatedClient.get(`/api/lives/${encodeURIComponent(item.id)}/summary`, authConfig(token))
      setSummaries((current) => ({ ...current, [item.id]: response.data }))
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message ?? 'Impossible de charger le bilan de cette séance.')
    } finally {
      setSummaryBusyId(null)
    }
  }

  return (
    <section className="course-catalog-page learner-lives-page">
      <header className="course-catalog-page__heading">
        <span className="course-catalog-page__kicker">Votre parcours</span>
        <h1>Lives de vos cours</h1>
        <p>Retrouvez les ateliers à venir, les salles en direct et les traces des séances passées.</p>
      </header>
      {error ? <p className="course-catalog-page__state course-catalog-page__state--error" role="alert">{error}</p> : null}
      <div className="learner-lives-page__groups">
        {groups.map((group) => {
          const upcoming = group.sessions.filter((item) => ['live', 'scheduled'].includes(item.status))
          const history = group.sessions.filter((item) => item.status === 'ended')
          return <section className="learner-lives-page__course sk" key={group.id}>
            <header><div><span>VOTRE CARNET DE COURS</span><h2>{group.title}</h2></div><span className="sticker sticker-published">{group.sessions.length} live{group.sessions.length === 1 ? '' : 's'}</span></header>
            <div className="learner-lives-page__upcoming">
              {upcoming.map((item) => <article className={`learner-lives-page__card${item.status === 'live' ? ' learner-lives-page__card--live' : ''}`} key={item.id}><span className={`sticker ${item.status === 'live' ? 'sticker-live' : 'sticker-pending'}`}>{item.status === 'live' ? '● EN DIRECT' : 'À VENIR'}</span><h3>{item.title}</h3><p>{item.scheduledAt ? new Date(item.scheduledAt).toLocaleString('fr-FR') : item.status === 'live' ? 'Atelier commencé' : 'Date à définir'}</p>{item.status === 'live' ? <Link className="btn btn-primary btn-sm" to={`/learner/visio/${encodeURIComponent(item.id)}`}>Rejoindre →</Link> : null}</article>)}
              {!upcoming.length ? <p className="learner-lives-page__empty">Pas de live à venir pour ce cours.</p> : null}
            </div>
            {history.length ? <details className="learner-lives-page__history"><summary>Revoir les séances passées · {history.length}</summary><div>{history.map((item) => {
              const summary = summaries[item.id]
              const expanded = summaryOpenId === item.id
              return <article className="learner-lives-page__history-item" key={item.id}><div className="learner-lives-page__history-title"><div><span className="sticker sticker-valid">TERMINÉ</span><h3>{item.title}</h3><time>{new Date(item.endedAt ?? item.scheduledAt ?? item.createdAt).toLocaleString('fr-FR')}</time></div><button aria-expanded={expanded} className="btn btn-outline btn-sm" onClick={() => toggleSummary(item)} type="button">{summaryBusyId === item.id ? 'Chargement…' : expanded ? 'Masquer' : 'Ma présence'}</button></div>{expanded && summary ? <p className="learner-lives-page__attendance">{summary.participated ? '✓ Tu as participé à cette réunion.' : 'Tu n’as pas participé à cette réunion.'}</p> : null}</article>
            })}</div></details> : null}
          </section>
        })}
        {sessions.length === 0 ? <p className="course-catalog-page__state">Aucun live accessible pour le moment.</p> : null}
      </div>
    </section>
  )
}

export function LearnerLiveSessionPage() {
  const { sessionId } = useParams()
  const [searchParams] = useSearchParams()
  return <LiveSessionPage sessionId={sessionId} guestSlug={searchParams.get('guest') ?? undefined} />
}
