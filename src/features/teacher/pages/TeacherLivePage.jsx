import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/auth.hooks'
import authenticatedClient, { authConfig } from '../../../api/authenticatedClient'
import '../../courses/pages/CourseListPage.css'
import './TeacherCourseCreatePage.css'
import './TeacherLivePage.css'

const STATUS_ORDER = { live: 0, scheduled: 1, ended: 2, cancelled: 3 }
const ACTIVITY_LABELS = {
  single_choice: 'QCM · choix unique',
  multiple_choice: 'QCM · choix multiples',
  true_false: 'Vrai ou faux',
  poll: 'Sondage',
  open_question: 'Question ouverte',
}

function apiMessage(error, fallback) {
  return error.response?.data?.error?.message ?? error.response?.data?.message ?? error.message ?? fallback
}

function formatDate(value) {
  if (!value) return 'Date non définie'
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

function formatDuration(seconds) {
  if (seconds === null || seconds === undefined) return 'Durée indisponible'
  const mins = Math.floor(seconds / 60)
  const hours = Math.floor(mins / 60)
  const remainingMinutes = mins % 60
  return hours ? `${hours} h ${remainingMinutes.toString().padStart(2, '0')} min` : `${mins} min`
}

export default function TeacherLivePage() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const token = session?.access_token
  const [courses, setCourses] = useState([])
  const [sessions, setSessions] = useState([])
  const [courseId, setCourseId] = useState('')
  const [title, setTitle] = useState('')
  const [scheduledAt, setScheduledAt] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [expandedSummaryId, setExpandedSummaryId] = useState(null)
  const [summaries, setSummaries] = useState({})
  const [summaryBusyId, setSummaryBusyId] = useState(null)

  const load = useCallback(async (signal) => {
    try {
      const [courseResponse, sessionResponse] = await Promise.all([
        authenticatedClient.get('/api/courses', {
          params: { scope: 'mine', status: 'PUBLISHED', page: 1, limit: 100 },
          ...authConfig(token, signal),
        }),
        authenticatedClient.get('/api/live-sessions', authConfig(token, signal)),
      ])
      setCourses(courseResponse.data.courses ?? [])
      setSessions(sessionResponse.data ?? [])
    } catch (requestError) {
      if (signal?.aborted) return
      setError(apiMessage(requestError, 'Impossible de charger le planning live.'))
    }
  }, [token])

  useEffect(() => {
    if (!token) return undefined
    const controller = new AbortController()
    Promise.resolve().then(() => load(controller.signal))
    return () => controller.abort()
  }, [load, token])

  const courseGroups = useMemo(() => {
    const groups = new Map()
    sessions.forEach((item) => {
      const id = item.courseId ?? item.course?.id ?? 'unknown'
      const course = courses.find((candidate) => candidate.id === id)
      const group = groups.get(id) ?? {
        id,
        title: item.course_title ?? item.course?.title ?? course?.title ?? 'Cours archivé',
        sessions: [],
      }
      group.sessions.push(item)
      groups.set(id, group)
    })
    return [...groups.values()]
      .map((group) => ({
        ...group,
        sessions: group.sessions.sort((left, right) => {
          const statusOrder = (STATUS_ORDER[left.status] ?? 9) - (STATUS_ORDER[right.status] ?? 9)
          if (statusOrder) return statusOrder
          const leftDate = new Date(left.status === 'ended' ? left.endedAt ?? left.scheduledAt ?? left.createdAt : left.scheduledAt ?? left.createdAt).getTime()
          const rightDate = new Date(right.status === 'ended' ? right.endedAt ?? right.scheduledAt ?? right.createdAt : right.scheduledAt ?? right.createdAt).getTime()
          return left.status === 'ended' ? rightDate - leftDate : leftDate - rightDate
        }),
      }))
      .sort((left, right) => left.title.localeCompare(right.title, 'fr'))
  }, [courses, sessions])

  async function createSession(event, startNow = false) {
    event?.preventDefault()
    if (!courseId) { setError('Choisissez un cours.'); return }
    if (!title.trim()) { setError('Donnez un titre au live.'); return }
    if (!startNow && !scheduledAt) { setError('Choisissez une date pour planifier la séance.'); return }
    setBusy(true)
    setError('')
    try {
      const response = await authenticatedClient.post('/api/live-sessions', {
        course_id: courseId,
        title: title.trim(),
        scheduled_at: startNow ? null : new Date(scheduledAt).toISOString(),
      }, authConfig(token))
      const createdSession = response.data
      if (startNow) {
        await authenticatedClient.post(`/api/live-sessions/${encodeURIComponent(createdSession.id)}/start`, {}, authConfig(token))
        navigate(`/teacher/live/${encodeURIComponent(createdSession.id)}`)
        return
      }
      setTitle('')
      setScheduledAt('')
      await load()
    } catch (requestError) {
      setError(apiMessage(requestError, 'Impossible de démarrer ou planifier le live.'))
    } finally {
      setBusy(false)
    }
  }

  async function updateStatus(item, action) {
    setError('')
    try {
      await authenticatedClient.post(`/api/live-sessions/${encodeURIComponent(item.id)}/${action}`, {}, authConfig(token))
      await load()
    } catch (requestError) {
      setError(apiMessage(requestError, 'Impossible de modifier cette session.'))
    }
  }

  async function toggleSummary(item) {
    if (expandedSummaryId === item.id) { setExpandedSummaryId(null); return }
    setExpandedSummaryId(item.id)
    if (summaries[item.id]) return
    setSummaryBusyId(item.id)
    try {
      const response = await authenticatedClient.get(`/api/lives/${encodeURIComponent(item.id)}/summary`, authConfig(token))
      setSummaries((current) => ({ ...current, [item.id]: response.data }))
    } catch (requestError) {
      setError(apiMessage(requestError, 'Impossible de charger le bilan du live.'))
    } finally {
      setSummaryBusyId(null)
    }
  }

  return (
    <section className="course-catalog-page teacher-live-page">
      <header className="course-catalog-page__heading">
        <span className="course-catalog-page__kicker">Espace enseignant</span>
        <h1>Ateliers Live</h1>
        <p>Lancez un atelier maintenant, planifiez le prochain ou retrouvez les bilans par cours.</p>
      </header>
      {error ? <p className="course-catalog-page__state course-catalog-page__state--error" role="alert">{error}</p> : null}
      <form className="teacher-course-create__form teacher-live-page__form" onSubmit={createSession}>
        <div className="teacher-live-page__form-title"><span className="sticker sticker-published">NOUVEL ATELIER</span><h2>Quel est le programme ?</h2></div>
        <label>
          Cours
          <select required value={courseId} onChange={(event) => setCourseId(event.target.value)}>
            <option value="">Choisir un cours</option>
            {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
          </select>
        </label>
        <label>
          Titre du live
          <input required maxLength="255" placeholder="Ex. Atelier de révision" value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label>
          Date prévue <span className="teacher-live-page__optional">(pour planifier)</span>
          <input required type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} />
        </label>
        <div className="teacher-live__create-actions">
          <button className="btn btn-outline" disabled={busy || courses.length === 0} type="submit">{busy ? 'Planification…' : '🗓 Planifier'}</button>
          <button className="btn btn-primary" disabled={busy || courses.length === 0} onClick={() => createSession(null, true)} type="button">{busy ? 'Ouverture…' : '🔴 Démarrer maintenant'}</button>
        </div>
      </form>

      <div className="teacher-live-page__groups" aria-label="Sessions live organisées par cours">
        {courseGroups.map((group) => {
          const currentSessions = group.sessions.filter((item) => ['live', 'scheduled'].includes(item.status))
          const history = group.sessions.filter((item) => ['ended', 'cancelled'].includes(item.status))
          return (
            <section className="teacher-live-page__course sk" key={group.id}>
              <header className="teacher-live-page__course-header">
                <div><span className="teacher-live-page__eyebrow">CARNET DU COURS</span><h2>{group.title}</h2></div>
                <span className="sticker sticker-published">{group.sessions.length} séance{group.sessions.length === 1 ? '' : 's'}</span>
              </header>
              <div className="teacher-live-page__sessions">
                {currentSessions.map((item) => (
                  <article className={`teacher-live-page__session${item.status === 'live' ? ' teacher-live-page__session--live' : ''}`} key={item.id}>
                    <div className="teacher-live-page__session-meta"><span className={`sticker ${item.status === 'live' ? 'sticker-live' : 'sticker-pending'}`}>{item.status === 'live' ? '● EN DIRECT' : 'À VENIR'}</span><time>{formatDate(item.status === 'live' ? item.startedAt ?? item.scheduledAt : item.scheduledAt)}</time></div>
                    <h3>{item.title}</h3>
                    <div className="teacher-live-page__session-actions">
                      {item.status === 'live' ? <Link className="btn btn-primary btn-sm" to={`/teacher/live/${encodeURIComponent(item.id)}`}>Rejoindre la salle →</Link> : <button className="btn btn-primary btn-sm" onClick={() => updateStatus(item, 'start')} type="button">Démarrer maintenant</button>}
                      <Link className="btn btn-outline btn-sm" to={`/teacher/live/${encodeURIComponent(item.id)}`}>Gérer</Link>
                      {item.status === 'scheduled' ? <button className="btn btn-outline btn-sm" onClick={() => updateStatus(item, 'cancel')} type="button">Annuler</button> : <button className="btn btn-outline btn-sm" onClick={() => updateStatus(item, 'end')} type="button">Terminer</button>}
                    </div>
                  </article>
                ))}
                {!currentSessions.length ? <p className="teacher-live-page__empty">Aucun atelier actif ou planifié dans ce cours.</p> : null}
              </div>
              {history.length ? <details className="teacher-live-page__history"><summary>Explorer l’historique · {history.length} séance{history.length === 1 ? '' : 's'}</summary><div className="teacher-live-page__history-list">
                {history.map((item) => {
                  const summary = summaries[item.id]
                  const isExpanded = expandedSummaryId === item.id
                  return <article className="teacher-live-page__history-item" key={item.id}>
                    <div className="teacher-live-page__history-head"><div><span className={`sticker ${item.status === 'ended' ? 'sticker-valid' : 'sticker-refused'}`}>{item.status === 'ended' ? 'TERMINÉ' : 'ANNULÉ'}</span><h3>{item.title}</h3><time>{formatDate(item.endedAt ?? item.scheduledAt ?? item.createdAt)}</time></div>{item.status === 'ended' ? <button aria-expanded={isExpanded} className="btn btn-outline btn-sm" onClick={() => toggleSummary(item)} type="button">{summaryBusyId === item.id ? 'Chargement…' : isExpanded ? 'Masquer le bilan' : 'Voir le bilan →'}</button> : null}</div>
                    {isExpanded && summary ? <div className="teacher-live-page__summary"><div className="teacher-live-page__summary-metrics"><div><strong>{summary.participant_count}</strong><span>participants</span></div><div><strong>{formatDuration(summary.duration_seconds)}</strong><span>durée du live</span></div><div><strong>{summary.activity_count}</strong><span>activités</span></div></div><p className="teacher-live-page__summary-time">Début : {formatDate(summary.started_at)} · Fin : {formatDate(summary.ended_at)}</p><h4>Présences et interactions</h4>{summary.attendance?.length ? <div className="teacher-live-page__attendance">{summary.attendance.map((person) => <article key={person.participant_id}><strong>{person.name}</strong><small>{person.type === 'visitor' ? 'Visiteur' : 'Apprenant'}</small><ul>{person.visits.map((visit, index) => <li key={`${person.participant_id}-${index}`}>Arrivée {formatDate(visit.joined_at)} · Sortie {formatDate(visit.left_at)}</li>)}</ul>{person.interactions.length ? <p>{person.interactions.map((event) => `${event.type}${event.value ? ` (${event.value})` : ''} · ${formatDate(event.at)}`).join(' ; ')}</p> : <p>Aucune interaction enregistrée.</p>}</article>)}</div> : <p>Aucun participant enregistré.</p>}<h4>Parcours des activités</h4>{summary.activities.length ? <ol>{summary.activities.map((activity) => <li key={activity.id}><div><strong>{activity.question}</strong><small>{ACTIVITY_LABELS[activity.type] ?? activity.type}</small></div><span>{activity.response_count} réponse{activity.response_count === 1 ? '' : 's'}{activity.success_rate !== null ? ` · ${activity.success_rate}% de réussite` : ''}</span></li>)}</ol> : <p>Aucune activité n’a été créée pendant ce live.</p>}</div> : null}
                  </article>
                })}
              </div></details> : null}
            </section>
          )
        })}
        {sessions.length === 0 ? <p className="course-catalog-page__state">Aucune séance enregistrée. Démarrez votre premier atelier ci-dessus.</p> : null}
      </div>
    </section>
  )
}
