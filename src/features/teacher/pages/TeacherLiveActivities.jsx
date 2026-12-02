import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/auth.hooks'
import authenticatedClient, { authConfig } from '../../../api/authenticatedClient'
import './TeacherLiveActivities.css'
import { playLiveSound } from '../../live/liveSounds'

const ACTIVITY_TYPES = [
  ['single_choice', 'QCM à choix unique'],
  ['multiple_choice', 'QCM à choix multiples'],
  ['true_false', 'Vrai ou faux'],
  ['poll', 'Sondage'],
  ['open_question', 'Question ouverte'],
]

function emptyOption() {
  return { text: '', correct: false }
}

export default function TeacherLiveActivities({ liveSessionId }) {
  const { session } = useAuth()
  const [type, setType] = useState('single_choice')
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState([emptyOption(), emptyOption()])
  const [activities, setActivities] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!liveSessionId || !session?.access_token) return undefined
    const controller = new AbortController()
    authenticatedClient.get(
      `/api/live-sessions/${encodeURIComponent(liveSessionId)}/activities`,
      authConfig(session.access_token, controller.signal),
    ).then((response) => setActivities(response.data))
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.response?.data?.message ?? 'Impossible de charger les activités.')
      })
    return () => controller.abort()
  }, [liveSessionId, session?.access_token])

  const isQuiz = ['single_choice', 'multiple_choice', 'true_false'].includes(type)
  const optionCount = type === 'true_false' ? 2 : options.length
  const correctCount = options.filter((option) => option.correct).length
  const validCorrection = !isQuiz || (['single_choice', 'true_false'].includes(type) ? correctCount === 1 : correctCount > 0)

  function updateOption(index, field, value) {
    setOptions((current) => current.map((option, i) =>
      i === index ? { ...option, [field]: value } : option,
    ))
  }

  async function createActivity(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const choices = type === 'true_false'
      ? [{ text: 'Vrai', correct: options[0]?.correct ?? false }, { text: 'Faux', correct: options[1]?.correct ?? false }]
      : options.filter((option) => option.text.trim())
    try {
      const response = await authenticatedClient.post(
        `/api/live-sessions/${encodeURIComponent(liveSessionId)}/activities`,
        {
          type,
          question: question.trim(),
          options: choices.map(({ text }) => text),
          correct_answers: isQuiz ? choices.flatMap((choice, index) => choice.correct ? [index] : []) : [],
        },
        authConfig(session?.access_token),
      )
      setActivities((current) => [response.data, ...current])
      playLiveSound('activity')
      setQuestion('')
      setOptions([emptyOption(), emptyOption()])
    } catch (requestError) {
      setError(requestError.response?.data?.message ?? 'Impossible de créer cette activité.')
    } finally {
      setBusy(false)
    }
  }

  async function transition(activity, action) {
    setError('')
    try {
      const response = await authenticatedClient.post(
        `/api/activities/${encodeURIComponent(activity.id)}/${action}`,
        {},
        authConfig(session?.access_token),
      )
      setActivities((current) => current.map((item) => item.id === activity.id ? response.data : item))
      playLiveSound(action === 'close' || action === 'reveal' ? 'closed' : 'activity')
    } catch (requestError) {
      setError(requestError.response?.data?.message ?? 'Cette action n’a pas abouti.')
    }
  }

  async function loadAnalytics(activity) {
    setError('')
    try {
      const response = await authenticatedClient.get(
        `/api/activities/${encodeURIComponent(activity.id)}/analytics`,
        authConfig(session?.access_token),
      )
      setActivities((current) => current.map((item) => item.id === activity.id
        ? { ...item, analytics: response.data }
        : item))
    } catch (requestError) {
      setError(requestError.response?.data?.message ?? 'Les statistiques sont indisponibles.')
    }
  }

  return (
    <section className="live-activities" aria-labelledby="live-activities-title">
      <header className="live-activities__heading">
        <span className="course-catalog-page__heading-kicker">Interaction en direct</span>
        <h2 id="live-activities-title">Activités pédagogiques</h2>
        <p>Les participants peuvent modifier leur réponse jusqu’à la fermeture.</p>
      </header>
      <form className="live-activities__form" onSubmit={createActivity}>
        <label>
          Type d’activité
          <select value={type} onChange={(event) => setType(event.target.value)}>
            {ACTIVITY_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>
          Question
          <textarea required maxLength={2000} value={question} onChange={(event) => setQuestion(event.target.value)} />
        </label>
        {type === 'true_false' ? (
          <fieldset>
            <legend>Bonne réponse</legend>
            {['Vrai', 'Faux'].map((answer, index) => (
              <label className="live-activities__choice" key={answer}>
                <input checked={Boolean(options[index]?.correct)} name="true-false-answer" onChange={() => setOptions([{ text: 'Vrai', correct: index === 0 }, { text: 'Faux', correct: index === 1 }])} type="radio" />
                {answer}
              </label>
            ))}
          </fieldset>
        ) : optionCount > 0 ? (
          <fieldset>
            <legend>{isQuiz ? 'Réponses proposées et correction' : 'Choix du sondage'}</legend>
            {options.map((option, index) => (
              <div className="live-activities__option" key={index}>
                <input aria-label={`Choix ${index + 1}`} required value={option.text} onChange={(event) => updateOption(index, 'text', event.target.value)} />
                {isQuiz ? (
                  <label className="live-activities__choice">
                    <input checked={option.correct} onChange={(event) => updateOption(index, 'correct', event.target.checked)} type={type === 'multiple_choice' ? 'checkbox' : 'radio'} name="correct-answer" />
                    Bonne réponse
                  </label>
                ) : null}
                {options.length > 2 ? <button className="btn btn-outline btn-sm" onClick={() => setOptions((current) => current.filter((_, i) => i !== index))} type="button">Retirer</button> : null}
              </div>
            ))}
            <button className="btn btn-outline btn-sm" onClick={() => setOptions((current) => [...current, emptyOption()])} type="button">Ajouter un choix</button>
          </fieldset>
        ) : null}
        {isQuiz && !validCorrection ? <p className="live-activities__error">Sélectionnez {['single_choice', 'true_false'].includes(type) ? 'une bonne réponse' : 'au moins une bonne réponse'}.</p> : null}
        {error ? <p role="alert" className="live-activities__error">{error}</p> : null}
        <button className="btn btn-primary" disabled={busy || !validCorrection} type="submit">{busy ? 'Création…' : 'Créer l’activité'}</button>
      </form>
      {activities.length ? (
        <div className="live-activities__list">
          {activities.map((activity) => (
            <article className="live-activities__card" key={activity.id}>
              <div>
                <span className="live-activities__status">{activity.status === 'pending' ? 'À ouvrir' : activity.status === 'open' ? 'Ouverte' : 'Fermée'}</span>
                <h3>{activity.question}</h3>
                <p>{ACTIVITY_TYPES.find(([value]) => value === activity.type)?.[1]}</p>
              </div>
              <div className="live-activities__actions">
                {activity.status === 'pending' ? (
                  <button className="btn btn-primary btn-sm" onClick={() => transition(activity, 'open')} type="button">Ouvrir</button>
                ) : activity.status === 'open' ? (
                  <button className="btn btn-outline btn-sm" onClick={() => transition(activity, 'close')} type="button">Fermer</button>
                ) : !activity.revealedAt ? (
                  <button className="btn btn-outline btn-sm" onClick={() => transition(activity, 'reveal')} type="button">Révéler la correction</button>
                ) : (
                  <span className="live-activities__revealed">Correction révélée</span>
                )}
                <button className="btn btn-outline btn-sm" onClick={() => loadAnalytics(activity)} type="button">Actualiser les statistiques</button>
              </div>
              {activity.analytics ? (
                <div className="live-activities__analytics">
                  <strong>{activity.analytics.response_count} réponses</strong>
                  {activity.analytics.success_rate != null ? <span>{activity.analytics.success_rate}% de réussite</span> : null}
                  <ul>{(activity.analytics.distribution ?? []).map((item) => <li key={item.option}>{item.option} : {item.count}</li>)}</ul>
                  {activity.analytics.open_responses?.length ? (
                    <div>
                      <h4>Réponses à relire</h4>
                      <ul>{activity.analytics.open_responses.map((item) => <li key={item.user_id ?? item.participant_id}>{item.answer}</li>)}</ul>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}
    </section>
  )
}
