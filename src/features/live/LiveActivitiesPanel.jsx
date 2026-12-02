import { useCallback, useEffect, useRef, useState } from 'react'
import authenticatedClient, { authConfig } from '../../api/authenticatedClient'
import '../teacher/pages/TeacherLiveActivities.css'
import { playLiveSound } from './liveSounds'

function apiMessage(error, fallback) {
  return error.response?.data?.error?.message ?? error.response?.data?.message ?? fallback
}

export default function LiveActivitiesPanel({ sessionId, accessToken, guestSlug, participantApiToken }) {
  const [activities, setActivities] = useState([])
  const [answers, setAnswers] = useState({})
  const [error, setError] = useState('')
  const [sendingId, setSendingId] = useState(null)
  const previousStatuses = useRef(null)

  const requestConfig = useCallback((signal) => participantApiToken
    ? { ...(signal ? { signal } : {}), headers: { 'X-Live-Participant-Token': participantApiToken } }
    : authConfig(accessToken, signal), [accessToken, participantApiToken])

  const load = useCallback(async (signal) => {
    const path = participantApiToken
      ? '/api/lives/participant/activities'
      : `/api/live-sessions/${encodeURIComponent(sessionId)}/activities`
    const response = await authenticatedClient.get(path, {
      ...requestConfig(signal),
      ...(!participantApiToken && guestSlug ? { params: { guest_slug: guestSlug } } : {}),
    })
    const rows = response.data ?? []
    const previous = previousStatuses.current
    if (previous) rows.forEach((activity) => {
      const was = previous.get(activity.id)
      if (!was) playLiveSound('activity')
      else if (was !== activity.status) playLiveSound(activity.status === 'open' ? 'activity' : 'closed')
    })
    previousStatuses.current = new Map(rows.map((activity) => [activity.id, activity.status]))
    setActivities(rows)
    setAnswers((current) => Object.fromEntries(rows.map((activity) => [
      activity.id,
      Object.hasOwn(current, activity.id) ? current[activity.id] : activity.my_response ?? (activity.type === 'open_question' ? '' : []),
    ])))
  }, [guestSlug, participantApiToken, requestConfig, sessionId])

  useEffect(() => {
    const controller = new AbortController()
    Promise.resolve().then(() => load(controller.signal)).catch((loadError) => {
      if (!controller.signal.aborted) setError(apiMessage(loadError, 'Impossible de charger les activités.'))
    })
    return () => controller.abort()
  }, [load])

  useEffect(() => {
    if (!sessionId && !participantApiToken) return undefined
    const timer = window.setInterval(() => load().catch(() => {}), 3000)
    return () => window.clearInterval(timer)
  }, [load, participantApiToken, sessionId])

  useEffect(() => {
    const pollIds = activities.filter((item) => item.type === 'poll' && item.status !== 'pending').map((item) => item.id)
    if (!pollIds.length) return undefined
    const refresh = async () => {
      await Promise.all(pollIds.map(async (id) => {
        try {
          const response = await authenticatedClient.get(
            `/api/activities/${encodeURIComponent(id)}/results`,
            { ...requestConfig(), ...(guestSlug && !participantApiToken ? { params: { guest_slug: guestSlug } } : {}) },
          )
          setActivities((current) => {
            let changed = false
            const next = current.map((activity) => {
              if (activity.id !== id || JSON.stringify(activity.pollResults) === JSON.stringify(response.data)) return activity
              changed = true
              return { ...activity, pollResults: response.data }
            })
            return changed ? next : current
          })
        } catch { /* Keep showing the last known poll counts and retry. */ }
      }))
    }
    refresh()
    const timer = window.setInterval(refresh, 3000)
    return () => window.clearInterval(timer)
  }, [activities, guestSlug, participantApiToken, requestConfig])

  function choose(activity, index, checked, multiple) {
    setAnswers((current) => {
      const currentAnswer = Array.isArray(current[activity.id]) ? current[activity.id] : []
      return {
        ...current,
        [activity.id]: multiple
          ? checked ? [...new Set([...currentAnswer, index])] : currentAnswer.filter((value) => value !== index)
          : [index],
      }
    })
  }

  async function submit(activity) {
    setSendingId(activity.id)
    setError('')
    const answer = answers[activity.id]
    const path = participantApiToken
      ? `/api/lives/participant/activities/${encodeURIComponent(activity.id)}/responses`
      : `/api/activities/${encodeURIComponent(activity.id)}/responses`
    try {
      await authenticatedClient.post(path, {
        answer,
        ...(!participantApiToken && guestSlug ? { guest_slug: guestSlug } : {}),
      }, requestConfig())
      setActivities((current) => current.map((item) => item.id === activity.id ? { ...item, my_response: answer } : item))
    } catch (requestError) {
      setError(apiMessage(requestError, 'Impossible d’enregistrer votre réponse.'))
    } finally {
      setSendingId(null)
    }
  }

  return (
    <section className="live-activities live-activities--participant" aria-labelledby="participant-activities-title">
      <header className="live-activities__heading">
        <span>Interaction en direct</span>
        <h2 id="participant-activities-title">Activités de la séance</h2>
      </header>
      {error ? <p className="live-activities__error" role="alert">{error}</p> : null}
      <div className="live-activities__list">
        {activities.map((activity) => (
          <article className="live-activities__card" key={activity.id}>
            <span className="live-activities__status">{activity.status === 'open' ? 'Ouverte' : activity.status === 'pending' ? 'À venir' : 'Fermée'}</span>
            <h3>{activity.question}</h3>
            {activity.status === 'open' ? (
              <>
                {activity.type === 'open_question' ? (
                  <label>Votre réponse<textarea rows="4" value={answers[activity.id] ?? ''} onChange={(event) => setAnswers((current) => ({ ...current, [activity.id]: event.target.value }))} /></label>
                ) : (
                  <fieldset>
                    <legend>{activity.type === 'multiple_choice' ? 'Plusieurs choix possibles' : 'Choisissez une réponse'}</legend>
                    {activity.options.map((option, index) => {
                      const selected = Array.isArray(answers[activity.id]) && answers[activity.id].includes(index)
                      const multiple = activity.type === 'multiple_choice'
                      return (
                        <label className="live-activities__choice" key={`${activity.id}-${index}`}>
                          <input checked={selected} type={multiple ? 'checkbox' : 'radio'} name={`activity-${activity.id}`} onChange={(event) => choose(activity, index, event.target.checked, multiple)} />
                          {option}
                        </label>
                      )
                    })}
                  </fieldset>
                )}
                <button className="btn btn-primary btn-sm" disabled={sendingId === activity.id} onClick={() => submit(activity)} type="button">{sendingId === activity.id ? 'Envoi…' : activity.my_response === undefined ? 'Envoyer ma réponse' : 'Modifier ma réponse'}</button>
              </>
            ) : null}
            {activity.status === 'closed' && activity.my_response !== undefined ? <p>Votre réponse a été enregistrée.</p> : null}
            {activity.type === 'poll' && activity.pollResults ? (
              <div><strong>{activity.pollResults.response_count} réponse(s)</strong><ul>{activity.pollResults.distribution.map((item) => <li key={item.option}>{item.option} : {item.count}</li>)}</ul></div>
            ) : null}
            {activity.revealedAt && ['single_choice', 'multiple_choice', 'true_false'].includes(activity.type) && activity.correctAnswers ? <p>Correction : {activity.correctAnswers.map((index) => activity.options[index]).join(', ')}</p> : null}
            {activity.revealedAt && activity.my_score !== null && activity.my_score !== undefined ? <p>Votre score : {activity.my_score}/1</p> : null}
          </article>
        ))}
        {activities.length === 0 ? <p>Aucune activité n’est ouverte ou planifiée pour le moment.</p> : null}
      </div>
    </section>
  )
}
