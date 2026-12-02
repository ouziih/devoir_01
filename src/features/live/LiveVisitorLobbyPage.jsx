import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import authenticatedClient from '../../api/authenticatedClient'
import LiveSessionPage from './LiveSessionPage'
import '../courses/pages/CourseListPage.css'

export default function LiveVisitorLobbyPage() {
  const { slug } = useParams()
  const [session, setSession] = useState(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [waiting, setWaiting] = useState(null)
  const [credentials, setCredentials] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    authenticatedClient.get(`/api/lives/public/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then((response) => setSession(response.data))
      .catch((requestError) => { if (!controller.signal.aborted) setError(requestError.response?.data?.error?.message ?? 'Ce lien live est indisponible.') })
    const timer = window.setInterval(() => {
      authenticatedClient.get(`/api/lives/public/${encodeURIComponent(slug)}`, { signal: controller.signal })
        .then((response) => setSession(response.data))
        .catch(() => {})
    }, 5000)
    return () => { controller.abort(); window.clearInterval(timer) }
  }, [slug])

  useEffect(() => {
    if (!waiting?.participant_id || !waiting?.waiting_token) return undefined
    let stopped = false
    let ticketExchanged = false
    const check = async () => {
      try {
        const response = await authenticatedClient.post(`/api/lives/public/waiting/${encodeURIComponent(waiting.participant_id)}`, { waiting_token: waiting.waiting_token })
        const state = response.data
        if (stopped) return
        if (state.status === 'admitted' && state.ticket && !ticketExchanged) {
          ticketExchanged = true
          const joined = await authenticatedClient.post('/api/lives/participant/token', { ticket: state.ticket })
          if (!stopped) setCredentials(joined.data)
        } else if (state.status === 'rejected' || state.status === 'closed') {
          setError('Votre demande a été refusée ou la salle a fermé.')
          setWaiting(null)
        }
      } catch (requestError) {
        if (!stopped) setError(requestError.response?.data?.error?.message ?? 'La salle d’attente est momentanément indisponible.')
      }
    }
    check()
    const timer = window.setInterval(check, 2000)
    return () => { stopped = true; window.clearInterval(timer) }
  }, [waiting])

  async function requestAccess(event) {
    event.preventDefault()
    setError('')
    try {
      const response = await authenticatedClient.post(`/api/lives/public/${encodeURIComponent(slug)}/join`, { name: name.trim(), email: email.trim() })
      setWaiting(response.data)
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message ?? 'Impossible de demander l’accès.')
    }
  }

  if (credentials) return <LiveSessionPage sessionId={session.id} visitorSession={credentials} onExit={() => { setCredentials(null); setWaiting(null) }} />
  return (
    <main className="course-catalog-page live-visitor-lobby">
      <header className="course-catalog-page__heading"><span className="course-catalog-page__kicker">Accès invité</span><h1>{session?.title ?? 'Live'}</h1><p>{session?.status === 'live' ? 'Demandez l’accès. L’enseignant vous admettra dans la salle.' : 'La salle n’est pas encore ouverte.'}</p></header>
      {error ? <p className="course-catalog-page__state course-catalog-page__state--error" role="alert">{error}</p> : null}
      {waiting ? <article className="learner-study-card sk"><h2>Demande envoyée</h2><p>Gardez cette page ouverte. Votre demande est dans la salle d’attente.</p></article> : session?.status === 'live' ? <form className="teacher-course-create__form" onSubmit={requestAccess}><label>Votre nom<input autoComplete="name" maxLength="120" required value={name} onChange={(event) => setName(event.target.value)} /></label><label>Adresse e-mail<input autoComplete="email" maxLength="254" required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label><button className="btn btn-primary" type="submit">Demander l’accès</button></form> : null}
    </main>
  )
}
