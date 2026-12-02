import { useEffect, useMemo, useRef, useState } from 'react'
import {
  LiveKitRoom,
  RoomAudioRenderer,
  StartAudio,
  TrackToggle,
  VideoTrack,
  useLocalParticipantPermissions,
  useParticipants,
  useRoomContext,
  useTracks,
} from '@livekit/components-react'
import { RoomEvent, Track } from 'livekit-client'
import authenticatedClient, { authConfig } from '../../api/authenticatedClient'
import { disableLiveSounds, enableLiveSounds, isLiveSoundsEnabled, playLiveSound } from './liveSounds'
import '@livekit/components-styles'
import './LiveKitSessionRoom.css'

const REACTIONS = ['👍', '👏', '❤️', '😂', '😮', '🎉', '🙌', '💡', '🔥', '👀', '✅']
const CHAT_TOPIC = 'lms-live-chat-v1'
const REACTION_TOPIC = 'lms-live-reaction-v1'
const HAND_TOPIC = 'lms-live-hand-v1'

function RoomContent({
  sessionId,
  accessToken,
  participantApiToken,
  participantType,
  displayName,
  participants,
  page,
  onLeave,
  onScreenShareRequest,
  onOpenActivities,
  onOpenModeration,
  onShareInvite,
  onEndLive,
}) {
  const room = useRoomContext()
  const roomParticipants = useParticipants()
  const permissions = useLocalParticipantPermissions()
  const trackRefs = useTracks([Track.Source.Camera, Track.Source.ScreenShare], { onlySubscribed: true })
  const [error, setError] = useState('')
  const [raised, setRaised] = useState(false)
  const [requestSent, setRequestSent] = useState(false)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [reactions, setReactions] = useState([])
  const [raisedHands, setRaisedHands] = useState([])
  const [soundsEnabled, setSoundsEnabled] = useState(isLiveSoundsEnabled())
  const [stageFullscreen, setStageFullscreen] = useState(false)
  const [fullscreenReactionsOpen, setFullscreenReactionsOpen] = useState(false)
  const [fullscreenActionsOpen, setFullscreenActionsOpen] = useState(false)
  const leaveSent = useRef(false)
  const stageRef = useRef(null)
  const messagesEndRef = useRef(null)
  const isHost = ['teacher', 'admin'].includes(participantType)
  const canShareScreen = isHost || (permissions?.canPublish === true && (permissions.canPublishSources?.length ?? 0) > 2)
  const identityByParticipant = useMemo(() => new Map(participants.map((item) => [item.identity, item])), [participants])
  const totalPages = Math.max(1, Math.ceil(participants.length / 12))
  const pageIdentities = useMemo(() => {
    const visible = participants.slice((page - 1) * 12, page * 12)
    const pinnedHost = participants.filter((item) => ['teacher', 'admin'].includes(item.type))
    return new Set([...pinnedHost, ...visible].map((item) => item.identity))
  }, [page, participants])

  useEffect(() => {
    roomParticipants.forEach((participant) => {
      if (participant.isLocal) return
      const shouldSubscribe = pageIdentities.has(participant.identity)
      participant.trackPublications.forEach((publication) => {
        if ([Track.Source.Camera, Track.Source.ScreenShare, Track.Source.Microphone].includes(publication.source)) {
          if (typeof publication.setSubscribed === 'function') publication.setSubscribed(shouldSubscribe)
        }
      })
    })
  }, [pageIdentities, roomParticipants])

  useEffect(() => {
    const updateFullscreen = () => setStageFullscreen(document.fullscreenElement === stageRef.current || document.webkitFullscreenElement === stageRef.current)
    document.addEventListener('fullscreenchange', updateFullscreen)
    document.addEventListener('webkitfullscreenchange', updateFullscreen)
    return () => {
      document.removeEventListener('fullscreenchange', updateFullscreen)
      document.removeEventListener('webkitfullscreenchange', updateFullscreen)
    }
  }, [])

  useEffect(() => {
    const onData = (payload, participant, _kind, topic) => {
      if (![CHAT_TOPIC, REACTION_TOPIC, HAND_TOPIC].includes(topic)) return
      try {
        const event = JSON.parse(new TextDecoder().decode(payload))
        if (topic === CHAT_TOPIC && event.type === 'chat' && typeof event.text === 'string') {
          const message = {
            id: event.id,
            text: event.text,
            name: participant?.name || 'Participant',
            identity: participant?.identity || '',
            sentAt: event.sentAt || Date.now(),
          }
          setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message].slice(-150))
          if (message.identity !== room.localParticipant.identity) playLiveSound('chat')
        }
        if (topic === REACTION_TOPIC && event.type === 'reaction' && REACTIONS.includes(event.emoji)) {
          setReactions((current) => current.some((item) => item.id === event.id) ? current : [...current, {
            id: event.id,
            emoji: event.emoji,
            name: participant?.name || 'Participant',
            expiresAt: Date.now() + 3500,
            x: 5 + Math.round(Math.random() * 78),
          }].slice(-12))
          if (participant?.identity !== room.localParticipant.identity) playLiveSound('reaction')
        }
        if (topic === HAND_TOPIC && event.type === 'hand' && participant?.identity) {
          setRaisedHands((current) => event.raised
            ? current.some((hand) => hand.identity === participant.identity) ? current : [...current, { identity: participant.identity, name: participant.name || 'Participant' }].slice(-8)
            : current.filter((hand) => hand.identity !== participant.identity))
          if (event.raised && participant.identity !== room.localParticipant.identity) playLiveSound('hand')
        }
      } catch {
        // Ignore malformed or unrelated room data.
      }
    }
    room.on(RoomEvent.DataReceived, onData)
    const onActivitySound = (event) => playLiveSound(event.detail?.kind ?? 'activity')
    window.addEventListener('live-activity-sound', onActivitySound)
    return () => { room.off(RoomEvent.DataReceived, onData); window.removeEventListener('live-activity-sound', onActivitySound) }
  }, [room])

  useEffect(() => {
    const timer = window.setInterval(() => setReactions((current) => current.filter((item) => item.expiresAt > Date.now())), 500)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [messages])

  const stageTracks = useMemo(() => {
    return [...trackRefs].sort((left, right) => {
      const leftSourceRank = left.source === Track.Source.ScreenShare ? 0 : 1
      const rightSourceRank = right.source === Track.Source.ScreenShare ? 0 : 1
      const leftHostRank = ['teacher', 'admin'].includes(identityByParticipant.get(left.participant.identity)?.type) ? 0 : 1
      const rightHostRank = ['teacher', 'admin'].includes(identityByParticipant.get(right.participant.identity)?.type) ? 0 : 1
      return leftSourceRank - rightSourceRank || leftHostRank - rightHostRank
    }).slice(0, 9)
  }, [identityByParticipant, trackRefs])

  const headers = () => participantApiToken
    ? { 'X-Live-Participant-Token': participantApiToken }
    : authConfig(accessToken).headers
  const visitorConfig = () => ({ headers: headers() })

  async function broadcast(topic, event, reliable = true) {
    const data = new TextEncoder().encode(JSON.stringify(event))
    await room.localParticipant.publishData(data, { reliable, topic })
  }

  async function sendReaction(emoji) {
    const event = { type: 'reaction', id: crypto.randomUUID(), emoji }
    try {
      await authenticatedClient.post('/api/lives/participant/reactions', { value: emoji }, visitorConfig())
      await broadcast(REACTION_TOPIC, event, false)
      setReactions((current) => current.some((item) => item.id === event.id) ? current : [...current, { ...event, name: displayName, expiresAt: Date.now() + 3500, x: 5 + Math.round(Math.random() * 78) }].slice(-12))
      playLiveSound('reaction')
      if (navigator.vibrate) navigator.vibrate(16)
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message ?? requestError.message ?? 'La réaction n’a pas été envoyée.')
    }
  }

  async function toggleHandRaise() {
    try {
      const nextRaised = !raised
      await authenticatedClient.post('/api/lives/participant/hand-raise', { raised: nextRaised }, visitorConfig())
      await broadcast(HAND_TOPIC, { type: 'hand', raised: nextRaised }, false)
      setRaised(nextRaised)
      setRaisedHands((current) => nextRaised
        ? [...current.filter((hand) => hand.identity !== room.localParticipant.identity), { identity: room.localParticipant.identity, name: displayName }].slice(-8)
        : current.filter((hand) => hand.identity !== room.localParticipant.identity))
      if (nextRaised) playLiveSound('hand')
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message ?? 'Impossible de modifier la main levée.')
    }
  }

  async function sendMessage(event) {
    event.preventDefault()
    const text = draft.trim().slice(0, 1000)
    if (!text) return
    const message = { type: 'chat', id: crypto.randomUUID(), text, sentAt: Date.now() }
    try {
      await broadcast(CHAT_TOPIC, message, true)
      setMessages((current) => [...current, { ...message, name: displayName, identity: room.localParticipant.identity }].slice(-150))
      setDraft('')
      playLiveSound('sent')
    } catch (requestError) {
      setError(requestError.message ?? 'Impossible d’envoyer le message.')
    }
  }

  async function toggleStageFullscreen() {
    const stage = stageRef.current
    if (!stage) return
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        if (document.exitFullscreen) await document.exitFullscreen()
        else document.webkitExitFullscreen?.()
      } else if (stage.requestFullscreen) {
        await stage.requestFullscreen()
      } else {
        stage.webkitRequestFullscreen?.()
      }
    } catch {
      setError('Le navigateur n’a pas pu agrandir la scène vidéo.')
    }
  }

  async function toggleSounds() {
    if (soundsEnabled) { disableLiveSounds(); setSoundsEnabled(false); return }
    const active = await enableLiveSounds()
    setSoundsEnabled(active)
    if (active) playLiveSound('enable')
  }

  async function stopAndLeave() {
    if (leaveSent.current) return
    leaveSent.current = true
    try {
      await authenticatedClient.post('/api/lives/participant/leave', {
        ...(participantApiToken ? {} : { session_id: sessionId }),
      }, visitorConfig())
    } catch {
      // Leaving the LiveKit room still releases local media tracks if the API is offline.
    }
    onLeave?.()
  }

  async function askForScreenShare() {
    try {
      await onScreenShareRequest()
      setRequestSent(true)
    } catch (requestError) {
      setError(requestError.message ?? 'La demande de partage n’a pas été envoyée.')
    }
  }

  return (
    <div className="live-room">
      <div className="live-room__main-column">
        <div className="live-room__stage video-viewport" aria-label="Scène vidéo du live" ref={stageRef}>
          <div className="live-room__stage-header">
            <span className="sticker sticker-live">● EN DIRECT</span>
            <span className="live-room__stage-caption">Atelier partagé · {participants.length} participant{participants.length === 1 ? '' : 's'}</span>
            {raisedHands.length ? <span className="live-room__raised-banner" role="status">✋ {raisedHands.map((hand) => hand.name).join(' · ')}</span> : null}
            <button aria-label={stageFullscreen ? 'Quitter le plein écran vidéo' : 'Agrandir la vidéo'} className="live-room__fullscreen" onClick={toggleStageFullscreen} type="button">{stageFullscreen ? '⤢ Réduire' : '⛶ Plein écran'}</button>
          </div>
          {stageTracks.length ? (
            <div className="live-room__tile-grid">
              {stageTracks.map((trackRef) => {
                const person = identityByParticipant.get(trackRef.participant.identity)
                return (
                  <article className={`live-room__tile${trackRef.source === Track.Source.ScreenShare ? ' live-room__tile--screen' : ''}`} key={trackRef.publication.trackSid}>
                    <VideoTrack trackRef={trackRef} />
                    <span>{person?.name ?? (trackRef.participant.isLocal ? displayName : 'Participant')}{trackRef.source === Track.Source.ScreenShare ? ' · écran partagé' : ''}</span>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="live-room__empty-stage">
              <span aria-hidden="true">◉</span>
              <h2>La salle est ouverte</h2>
              <p>Activez votre caméra ou partagez votre écran pour commencer l’atelier.</p>
            </div>
          )}
          <div className="live-room__reaction-floats" aria-live="polite" aria-label="Réactions en direct">
            {reactions.map((reaction) => <span className="live-room__reaction-float" key={reaction.id} style={{ '--reaction-x': `${reaction.x}%` }} title={reaction.name}>{reaction.emoji}</span>)}
          </div>
          {stageFullscreen ? <div className="live-room__fullscreen-tools" aria-label="Commandes en plein écran" onClick={(event) => event.stopPropagation()}>
            {fullscreenReactionsOpen ? <div className="live-room__fullscreen-popover live-room__fullscreen-popover--reactions" aria-label="Choisir une réaction">{REACTIONS.map((reaction) => <button aria-label={`Réagir ${reaction}`} className="live-room__fullscreen-reaction" key={reaction} onClick={() => { sendReaction(reaction); setFullscreenReactionsOpen(false) }} type="button">{reaction}</button>)}</div> : null}
            {fullscreenActionsOpen ? <div className="live-room__fullscreen-popover live-room__fullscreen-popover--actions" aria-label="Autres actions">
              {canShareScreen ? <TrackToggle className="live-room__fullscreen-action" source={Track.Source.ScreenShare}>▣ Partager l’écran</TrackToggle> : <button className="live-room__fullscreen-action" disabled={requestSent} onClick={askForScreenShare} type="button">{requestSent ? 'Demande envoyée' : 'Demander le partage'}</button>}
              <button aria-pressed={soundsEnabled} className="live-room__fullscreen-action" onClick={toggleSounds} type="button">{soundsEnabled ? '🔊 Sons actifs' : '🔔 Activer les sons'}</button>
              {onShareInvite ? <button className="live-room__fullscreen-action" onClick={onShareInvite} type="button">🔗 Inviter</button> : null}
              {isHost && onOpenActivities ? <button className="live-room__fullscreen-action" onClick={onOpenActivities} type="button">⚡ Activités</button> : null}
              {isHost && onOpenModeration ? <button className="live-room__fullscreen-action" onClick={onOpenModeration} type="button">🛡 Modération</button> : null}
              {isHost && onEndLive ? <button className="live-room__fullscreen-action live-room__fullscreen-action--danger" onClick={onEndLive} type="button">⏹ Terminer le live</button> : null}
              <button className="live-room__fullscreen-action live-room__fullscreen-action--danger" onClick={stopAndLeave} type="button">Quitter</button>
            </div> : null}
            <div className="live-room__fullscreen-dock" aria-label="Commandes rapides">
              <TrackToggle aria-label="Activer ou couper le micro" className="live-room__fullscreen-icon-action" source={Track.Source.Microphone} title="Micro" />
              <TrackToggle aria-label="Activer ou couper la caméra" className="live-room__fullscreen-icon-action" source={Track.Source.Camera} title="Caméra" />
              <button aria-label={raised ? 'Baisser la main' : 'Lever la main'} aria-pressed={raised} className="live-room__fullscreen-icon-action" onClick={toggleHandRaise} type="button">✋</button>
              <button aria-expanded={fullscreenReactionsOpen} aria-label="Ouvrir les réactions" className="live-room__fullscreen-icon-action" onClick={() => { setFullscreenReactionsOpen((value) => !value); setFullscreenActionsOpen(false) }} type="button">😊</button>
              <button aria-expanded={fullscreenActionsOpen} aria-label="Autres actions" className="live-room__fullscreen-icon-action" onClick={() => { setFullscreenActionsOpen((value) => !value); setFullscreenReactionsOpen(false) }} type="button">•••</button>
            </div>
          </div> : null}
        </div>

        <RoomAudioRenderer />
        <StartAudio label="Activer le son du live" />
        {error ? <p className="live-room__error" role="alert">{error}</p> : null}

        <div className="live-room__controls video-controls" aria-label="Commandes du live">
          <TrackToggle className="live-room__control btn btn-outline" source={Track.Source.Microphone}>🎤 Micro</TrackToggle>
          <TrackToggle className="live-room__control btn btn-outline" source={Track.Source.Camera}>📹 Caméra</TrackToggle>
          {canShareScreen ? (
            <TrackToggle className="live-room__control btn btn-secondary" source={Track.Source.ScreenShare}>▣ Partager l’écran</TrackToggle>
          ) : (
            <button className="live-room__control btn btn-outline" disabled={requestSent} onClick={askForScreenShare} type="button">
              {requestSent ? 'Demande envoyée' : 'Demander le partage'}
            </button>
          )}
          <button className={`live-room__control btn ${raised ? 'btn-secondary' : 'btn-outline'}`} onClick={toggleHandRaise} type="button">✋ {raised ? 'Baisser la main' : 'Lever la main'}</button>
          <button aria-pressed={soundsEnabled} className="live-room__control btn btn-outline" onClick={toggleSounds} title="Activer ou couper les sons de notification" type="button">{soundsEnabled ? '🔊 Sons actifs' : '🔔 Activer les sons'}</button>
          <button className="live-room__leave btn btn-danger" onClick={stopAndLeave} type="button">Quitter le live</button>
        </div>

        <section className="live-room__reactions sk" aria-label="Envoyer une réaction">
          <strong>Réagir</strong>
          {REACTIONS.map((reaction) => (
            <button aria-label={`Réagir ${reaction}`} className="live-room__reaction" key={reaction} onClick={() => sendReaction(reaction)} type="button">{reaction}</button>
          ))}
        </section>

        <section className="live-room__participants sk">
          <h2>Participants ({participants.length})</h2>
          <ul>
            {participants.slice((page - 1) * 12, page * 12).map((participant) => (
              <li key={participant.id}><span>{participant.name}</span><small>{participant.type === 'teacher' ? 'Hôte' : participant.status === 'joined' ? 'En ligne' : participant.status}</small></li>
            ))}
          </ul>
          {totalPages > 1 ? <div className="live-room__pagination"><button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => window.dispatchEvent(new CustomEvent('live-room-page', { detail: page - 1 }))} type="button">Précédents</button><span>Page {page} sur {totalPages}</span><button className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => window.dispatchEvent(new CustomEvent('live-room-page', { detail: page + 1 }))} type="button">Suivants</button></div> : null}
        </section>
      </div>

      <aside className="live-room__chat video-sidechat">
        <header className="live-room__chat-header"><div><span className="live-room__kicker">Discussion de l’atelier</span><h2>Chat en direct</h2></div><span className="sticker sticker-valid">{isHost ? 'Hôte' : 'Participant'}</span></header>
        <div className="live-room__messages video-chat-messages" aria-live="polite" aria-label="Messages du chat">
          {messages.map((message) => (
            <article className={`live-room__message chat-bubble${message.identity === room.localParticipant.identity ? ' mine' : ''}`} key={message.id}>
              <strong>{message.identity === room.localParticipant.identity ? 'Vous' : message.name}</strong>
              <p>{message.text}</p><time>{new Date(message.sentAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</time>
            </article>
          ))}
          {messages.length === 0 ? <p className="live-room__chat-empty">Les messages du groupe apparaîtront ici.</p> : null}
          <div ref={messagesEndRef} />
        </div>
        <form className="live-room__chat-form" onSubmit={sendMessage}>
          <label className="sr-only" htmlFor="live-chat-message">Votre message</label>
          <input id="live-chat-message" maxLength="1000" placeholder="Écrire un message…" value={draft} onChange={(event) => setDraft(event.target.value)} />
          <button className="btn btn-primary btn-sm" disabled={!draft.trim()} type="submit">Envoyer</button>
        </form>
        <small className="live-room__chat-note">Les messages sont transmis aux participants actuellement connectés.</small>
      </aside>
    </div>
  )
}

export default function LiveKitSessionRoom(props) {
  const [requestedPage, setRequestedPage] = useState(1)
  const [connectionError, setConnectionError] = useState('')
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(props.participants.length / 12)))

  useEffect(() => {
    const changePage = (event) => setRequestedPage(event.detail)
    window.addEventListener('live-room-page', changePage)
    return () => window.removeEventListener('live-room-page', changePage)
  }, [])


  return (
    <div className="live-room-shell" aria-busy={!props.token}>
      {connectionError ? <p className="live-room__error" role="alert">{connectionError}</p> : null}
      <LiveKitRoom
        audio={false}
        connect
        connectOptions={{ autoSubscribe: false }}
        onError={(error) => setConnectionError(error.message)}
        onDisconnected={() => props.onDisconnected?.()}
        options={{ adaptiveStream: true, dynacast: true, stopLocalTrackOnUnpublish: true }}
        serverUrl={props.serverUrl}
        token={props.token}
        video={false}
      >
        <RoomContent {...props} page={page} />
      </LiveKitRoom>
    </div>
  )
}
