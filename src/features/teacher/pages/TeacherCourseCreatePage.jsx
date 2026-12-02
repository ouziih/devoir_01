import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/auth.hooks'
import { createCourse } from '../../dashboard/dashboard.api'
import '../../courses/pages/CourseListPage.css'
import './TeacherCourseCreatePage.css'

export default function TeacherCourseCreatePage() {
  const { session } = useAuth()
  const token = session?.access_token
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [image, setImage] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState(null)

  async function submit(event) {
    event.preventDefault()
    setError(null)
    setIsSaving(true)

    try {
      const response = await createCourse(token, {
        title: title.trim(),
        description: description.trim() || null,
        image: image.trim() || null,
      })
      if (typeof response?.data?.id !== 'string') {
        throw new Error('Le cours a été créé, mais sa réponse est invalide.')
      }
      navigate(`/teacher/course/${encodeURIComponent(response.data.id)}`)
    } catch (requestError) {
      setError(requestError)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section aria-busy={isSaving} className="course-catalog-page">
      <header className="course-catalog-page__heading">
        <span className="course-catalog-page__kicker">Espace enseignant</span>
        <h1>Créer un cours</h1>
        <p>Un nouveau cours est créé en brouillon. Vous pourrez le publier ensuite.</p>
      </header>
      {error ? <p className="course-catalog-page__state course-catalog-page__state--error" role="alert">{error.message}</p> : null}
      <form className="teacher-course-create__form sk" onSubmit={submit}>
        <label>
          Titre
          <input
            maxLength="255"
            onChange={(event) => setTitle(event.target.value)}
            required
            value={title}
          />
        </label>
        <label>
          Description
          <textarea
            maxLength="10000"
            onChange={(event) => setDescription(event.target.value)}
            rows="5"
            value={description}
          />
        </label>
        <label>
          Illustration (URL)
          <input
            onChange={(event) => setImage(event.target.value)}
            type="url"
            value={image}
          />
        </label>
        <button className="btn btn-primary" disabled={isSaving} type="submit">
          {isSaving ? 'Création…' : 'Créer le brouillon'}
        </button>
      </form>
    </section>
  )
}
