import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/auth.hooks'
import authenticatedClient, { authConfig } from '../../api/authenticatedClient'
import LiveActivitiesPanel from './LiveActivitiesPanel'
import LiveKitSessionRoom from './LiveKitSessionRoom'
import '../courses/pages/CourseListPage.css'

function messageFrom(error, fallback) {
  return error.response?.data?.error?.message ?? error.response?.data?.message ?? error.message ?? fallback
}

export default function LiveSessionPage({ sessionId, guestSlug, visitorSession, onExit, onOpenActivities, onOpenModeration }) {
  const { session: authSession, user } = useAuth()
  const token = authSession?.access_token
  const navigate = useNavigate()
  const participantApiToken = visitorSession?.participant_api_token
  const [credentials, setCredentials] = useState(() => visitorSession ?? null)
  const [participants, setParticipants] = useState([])
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)
  const [notice, setNotice] = useState('')
  const participantType = credentials?.participant_type ?? (participantApiToken ? 'visitor' : user?.role === 'teacher' ? 'teacher' : user?.role === 'admin' ? 'admin' : guestSlug ? 'guest' : 'member')
  const canShareInvite = ['teacher', 'admin', 'member'].includes(participantType)
  const canEndLive = ['teacher', 'admin'].includes(participantType)

  useEffect(() => {
    if (visitorSession) return undefined
    if (!token || !sessionId) return undefined
    const controller = new AbortController()
    authenticatedClient.post(
      `/api/live-sessions/${encodeURIComponent(sessionId)}/token`,
      guestSlug ? { guest_slug: guestSlug } : {},
      authConfig(token, controller.signal),
    ).then((response) => setCredentials(response.data))
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(messageFrom(requestError, 'Impossible de rejoindre cette salle.'))
      })
    return () => controller.abort()
  }, [guestSlug, retryKey, sessionId, token, visitorSession])

  const apiConfig = useCallback((signal) => participantApiToken
    ? { ...(signal ? { signal } : {}), headers: { 'X-Live-Participant-Token': participantApiToken } }
    : authConfig(token, signal), [participantApiToken, token])

  const loadRoster = useCallback(async (signal) => {
    const response = await authenticatedClient.get(
      `/api/lives/${encodeURIComponent(sessionId)}/roster`,
      { ...apiConfig(signal), ...(guestSlug && !participantApiToken ? { params: { guest_slug: guestSlug } } : {}) },
    )
    setParticipants(response.data ?? [])
  }, [apiConfig, guestSlug, participantApiToken, sessionId])

  useEffect(() => {
    if (!credentials?.token || !sessionId) return undefined
    let disposed = false
    const controller = new AbortController()
    const refresh = async () => {
      try { await loadRoster(controller.signal) } catch (requestError) {
        if (!disposed && !controller.signal.aborted) setError(messageFrom(requestError, 'La liste des participants est temporairement indisponible.'))
      }
    }
    refresh()
    const timer = window.setInterval(refresh, 3000)
    return () => {
      disposed = true
      controller.abort()
      window.clearInterval(timer)
    }
  }, [credentials?.token, loadRoster, retryKey, sessionId])

  async function requestScreenShare() {
    const response = await authenticatedClient.post('/api/lives/participant/presentation-requests', {
      ...(!participantApiToken ? { session_id: sessionId, ...(guestSlug ? { guest_slug: guestSlug } : {}) } : {}),
    }, apiConfig())
    return response.data
  }

  async function shareInvite() {
    const invite = credentials?.visitor_link
    if (!invite) { setError('Le lien visiteur est indisponible. Reconnectez-vous à la salle après le redémarrage du backend.'); return }
    try {
      await navigator.clipboard.writeText(invite)
      setNotice('Lien visiteur copié. L’enseignant devra accepter chaque demande.')
      window.setTimeout(() => setNotice(''), 3500)
    } catch {
      setError('Impossible de copier le lien. Vérifiez les autorisations du navigateur.')
    }
  }

  async function endLive() {
    if (!window.confirm('Terminer le live pour tous les participants ?')) return
    try {
      await authenticatedClient.post(`/api/lives/${encodeURIComponent(sessionId)}/end`, {}, authConfig(token))
      leave()
    } catch (endError) {
      setError(messageFrom(endError, 'Impossible de terminer le live.'))
    }
  }

  function leave() {
    if (onExit) onExit()
    else navigate(user?.role === 'teacher' ? '/teacher/live' : user?.role === 'admin' ? '/admin/visios' : '/learner/visio')
  }

  if (!credentials?.token) {
    return (
      <section className="course-catalog-page" aria-busy={!error}>
        <header className="course-catalog-page__heading">
          <span className="course-catalog-page__kicker">Connexion à la salle</span>
          <h1>Live</h1>
          <p>{error || 'Connexion sécurisée au serveur média…'}</p>
        </header>
        {error ? <button className="btn btn-outline" onClick={() => { setError(''); setRetryKey((value) => value + 1) }} type="button">Réessayer</button> : null}
      </section>
    )
  }

  return (
    <section className="live-session-page">
      <header className="live-session-page__topbar">
        <div className="live-session-page__identity">
          <button className="btn btn-outline btn-sm" onClick={leave} type="button">← Quitter</button>
          <div><span className="sticker sticker-live">● SALLE ACTIVE</span><h1>{credentials.session?.title ?? 'Cours en direct'}</h1><p>{canEndLive ? 'Vous animez cette session.' : 'Vous participez à cet atelier.'} {participants.length} participant{participants.length === 1 ? '' : 's'} connecté{participants.length === 1 ? '' : 's'}.</p></div>
        </div>
        <div className="live-session-page__actions">
          {canEndLive && onOpenActivities ? <button className="btn btn-outline btn-sm" onClick={onOpenActivities} type="button">⚡ Activités</button> : null}
          {canEndLive && onOpenModeration ? <button className="btn btn-outline btn-sm" onClick={onOpenModeration} type="button">🛡 Modération</button> : null}
          {canShareInvite ? <button className="btn btn-secondary btn-sm" onClick={shareInvite} type="button">🔗 Partager le lien visiteur</button> : null}
          {canEndLive ? <button className="btn btn-danger btn-sm" onClick={endLive} type="button">⏹ Terminer le live</button> : null}
        </div>
      </header>
      <div className="live-session-page__content">
      {notice ? <p className="live-session-page__notice" role="status">{notice}</p> : null}
      {error ? <p className="live-session-page__error" role="status">{error}</p> : null}
      <LiveKitSessionRoom
        accessToken={token}
        displayName={credentials.display_name ?? user?.name ?? 'Participant'}
        guestSlug={guestSlug}
        onDisconnected={leave}
        onLeave={leave}
        onScreenShareRequest={requestScreenShare}
        onOpenActivities={onOpenActivities}
        onOpenModeration={onOpenModeration}
        onShareInvite={canShareInvite ? shareInvite : undefined}
        onEndLive={canEndLive ? endLive : undefined}
        participantApiToken={participantApiToken}
        participantId={credentials.participant_id}
        participantType={participantType}
        participants={participants}
        serverUrl={credentials.server_url}
        sessionId={sessionId}
        token={credentials.token}
      />
      {!canEndLive ? <LiveActivitiesPanel
        accessToken={token}
        guestSlug={guestSlug}
        participantApiToken={participantApiToken}
        sessionId={sessionId}
      /> : null}
      </div>
    </section>
  )
}
