import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useParams } from 'react-router-dom'
import { useAuth } from '../../auth/auth.hooks'
import authenticatedClient, { authConfig } from '../../../api/authenticatedClient'
import LiveSessionPage from '../../live/LiveSessionPage'
import TeacherLiveActivities from './TeacherLiveActivities'
import { Track } from 'livekit-client'
import '../../courses/pages/CourseListPage.css'
import './TeacherLiveActivities.css'
import './TeacherLiveSessionPage.css'

export default function TeacherLiveSessionPage() {
  const { sessionId } = useParams()
  const { session } = useAuth()
  const [waiting, setWaiting] = useState([])
  const [requests, setRequests] = useState([])
  const [participants, setParticipants] = useState([])
  const [engagement, setEngagement] = useState(null)
  const [error, setError] = useState('')
  const [mutingAll, setMutingAll] = useState(false)
  const [activityPanelOpen, setActivityPanelOpen] = useState(false)
  const [moderationPanelOpen, setModerationPanelOpen] = useState(false)
  const fullscreenStage = typeof document !== 'undefined' && document.fullscreenElement?.classList.contains('live-room__stage')
    ? document.fullscreenElement
    : null
  const token = session?.access_token

  const load = useCallback(async (signal) => {
    const config = authConfig(token, signal)
    const [waitingResult, requestsResult, participantsResult, engagementResult] = await Promise.all([
      authenticatedClient.get(`/api/lives/${sessionId}/waiting-room`, config),
      authenticatedClient.get(`/api/lives/${sessionId}/presentation-requests`, config),
      authenticatedClient.get(`/api/lives/${sessionId}/participants`, config),
      authenticatedClient.get(`/api/lives/${sessionId}/engagement`, config),
    ])
    setWaiting(waitingResult.data ?? [])
    setRequests(requestsResult.data ?? [])
    setParticipants(participantsResult.data ?? [])
    setEngagement(engagementResult.data)
  }, [sessionId, token])

  useEffect(() => {
    if (!token) return undefined
    const controller = new AbortController()
    const refresh = () => load(controller.signal).catch((requestError) => {
      if (!controller.signal.aborted) setError(requestError.response?.data?.error?.message ?? 'Impossible de charger la modération du live.')
    })
    refresh()
    const timer = window.setInterval(refresh, 3000)
    return () => { controller.abort(); window.clearInterval(timer) }
  }, [load, token])

  async function action(url, body = {}) {
    setError('')
    try { await authenticatedClient.post(url, body, authConfig(token)); await load() }
    catch (requestError) { setError(requestError.response?.data?.error?.message ?? 'Action impossible.') }
  }

  async function muteAllLearners() {
    setMutingAll(true)
    setError('')
    try {
      const tracks = participants.flatMap((person) => (person.tracks ?? [])
        .filter((track) => ['2', 'MICROPHONE', Track.Source.Microphone].includes(String(track.source)) && !track.muted)
        .map((track) => authenticatedClient.post(`/api/lives/${sessionId}/participants/${person.id}/mute`, { track_sid: track.sid, muted: true }, authConfig(token))))
      await Promise.all(tracks)
      await load()
    } catch (requestError) { setError(requestError.response?.data?.error?.message ?? 'Impossible de couper tous les micros.') }
    finally { setMutingAll(false) }
  }

  const moderationDrawer = <div className="teacher-live-session__drawer-backdrop" onClick={() => setModerationPanelOpen(false)} onKeyDown={(event) => { if (event.key === 'Escape') setModerationPanelOpen(false) }} role="presentation" tabIndex={-1}><aside aria-label="Modération du live" aria-modal="true" className="teacher-live-session__drawer" onClick={(event) => event.stopPropagation()} role="dialog"><header><div><span className="sticker sticker-published">OUTILS HÔTE</span><h2>Modération</h2></div><button aria-label="Fermer la modération" className="btn btn-outline btn-sm" onClick={() => setModerationPanelOpen(false)} type="button">×</button></header><section className="teacher-live-session__moderation" aria-label="Modération live">
    <article className="learner-study-card sk"><h2>Salle d’attente ({waiting.length})</h2>{waiting.map((item) => <p key={item.id}>{item.name} · {item.email} <button className="btn btn-primary btn-sm" onClick={() => action(`/api/lives/${sessionId}/participants/${item.id}/admit`, { admitted: true })} type="button">Admettre</button> <button className="btn btn-outline btn-sm" onClick={() => action(`/api/lives/${sessionId}/participants/${item.id}/deny`)} type="button">Refuser</button></p>)}{waiting.length === 0 ? <p>Aucune demande en attente.</p> : null}</article>
    <article className="learner-study-card sk"><h2>Demandes de partage d’écran ({requests.length})</h2>{requests.map((item) => <p key={item.id}>{item.name ?? 'Participant'} <button className="btn btn-primary btn-sm" onClick={() => action(`/api/lives/presentation-requests/${item.id}/decision`, { approved: true })} type="button">Autoriser</button> <button className="btn btn-outline btn-sm" onClick={() => action(`/api/lives/presentation-requests/${item.id}/decision`, { approved: false })} type="button">Refuser</button></p>)}{requests.length === 0 ? <p>Aucune demande en attente.</p> : null}</article>
    <article className="learner-study-card sk"><h2>Présence ({participants.length})</h2><p>Participants au total : {engagement?.participant_count ?? participants.length} · réactions : {(engagement?.reaction_counts ?? []).reduce((sum, item) => sum + item.count, 0)}</p><button className="btn btn-secondary btn-sm" disabled={mutingAll} onClick={muteAllLearners} type="button">{mutingAll ? 'Action…' : '🔇 Couper tous les micros'}</button>{participants.map((item) => <div key={item.id}><p>{item.name} · {item.type} · {item.status}</p>{item.tracks?.map((track) => <button className="btn btn-outline btn-sm" key={track.sid} onClick={() => action(`/api/lives/${sessionId}/participants/${item.id}/mute`, { track_sid: track.sid, muted: !track.muted })} type="button">{track.muted ? 'Activer' : 'Couper'} {({ '1': 'la caméra', '2': 'le micro', '3': 'le partage écran', '4': 'l’audio partagé' })[String(track.source)] ?? 'la piste'}</button>)} <button className="btn btn-outline btn-sm" onClick={() => action(`/api/lives/${sessionId}/participants/${item.id}/remove`)} type="button">Retirer</button></div>)}</article>
  </section></aside></div>

  const activityDrawer = <div className="teacher-live-session__drawer-backdrop" onClick={() => setActivityPanelOpen(false)} onKeyDown={(event) => { if (event.key === 'Escape') setActivityPanelOpen(false) }} role="presentation" tabIndex={-1}><aside aria-label="Activités du live" aria-modal="true" className="teacher-live-session__drawer" onClick={(event) => event.stopPropagation()} role="dialog"><header><div><span className="sticker sticker-live">INTERACTIONS LIVE</span><h2>Activités</h2></div><button aria-label="Fermer les activités" className="btn btn-outline btn-sm" onClick={() => setActivityPanelOpen(false)} type="button">×</button></header><TeacherLiveActivities liveSessionId={sessionId} /></aside></div>

  return <section className="teacher-live-session">
    {error ? <p className="course-catalog-page__state course-catalog-page__state--error" role="alert">{error}</p> : null}
    <LiveSessionPage onOpenActivities={() => setActivityPanelOpen(true)} onOpenModeration={() => setModerationPanelOpen(true)} sessionId={sessionId} />
    {moderationPanelOpen ? fullscreenStage ? createPortal(moderationDrawer, fullscreenStage) : moderationDrawer : null}
    {activityPanelOpen ? fullscreenStage ? createPortal(activityDrawer, fullscreenStage) : activityDrawer : null}
  </section>
}
