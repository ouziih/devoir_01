import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  archiveCourse,
  createCourseLesson,
  createCourseModule,
  createLessonVideo,
  deleteCourse,
  deleteCourseLesson,
  deleteCourseModule,
  deleteLessonVideo,
  publishCourse,
  unpublishCourse,
  updateCourse,
  updateCourseLesson,
  updateCourseModule,
  updateLessonVideo,
} from '../../dashboard/dashboard.api'
import './CourseEditor.css'

function getFormValues(form) {
  return Object.fromEntries(new FormData(form))
}

function getNextOrder(items) {
  return items.reduce(
    (lastOrder, item) =>
      Number.isInteger(item.order) ? Math.max(lastOrder, item.order) : lastOrder,
    -1,
  ) + 1
}

function ModuleEditor({ module, token, runMutation, disabled, isAdmin }) {
  const lessons = Array.isArray(module.lessons) ? module.lessons : []

  async function saveModule(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = getFormValues(form)
    await runMutation(
      () => updateCourseModule(token, module.id, { title: String(values.title).trim() }),
      'Module modifié.',
    )
  }

  async function addLesson(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = getFormValues(form)
    const saved = await runMutation(
      () =>
        createCourseLesson(token, module.id, {
          title: String(values.title).trim(),
          content: String(values.content).trim(),
          order: getNextOrder(lessons),
        }),
      'Leçon ajoutée.',
    )
    if (saved) form.reset()
  }

  async function removeModule() {
    if (!window.confirm(`Supprimer le module « ${module.title} » et tout son contenu ?`)) {
      return
    }
    await runMutation(
      () => deleteCourseModule(token, module.id),
      'Module et contenu supprimés.',
    )
  }

  return (
    <article className="course-editor__module">
      {isAdmin ? (
        <form className="course-editor__inline-form" onSubmit={saveModule}>
          <label>
            <span>Nom du module</span>
            <input defaultValue={module.title} maxLength="255" name="title" required />
          </label>
          <button className="btn btn-outline btn-sm" disabled={disabled} type="submit">
            Renommer
          </button>
          <button
            className="btn btn-outline btn-sm course-editor__danger"
            disabled={disabled}
            onClick={removeModule}
            type="button"
          >
            Supprimer
          </button>
        </form>
      ) : (
        <header className="course-editor__module-title">
          <span className="course-editor__eyebrow">Module sélectionné</span>
          <h4>{module.title}</h4>
        </header>
      )}

      <div className="course-editor__lessons">
        <h4>Leçons de ce module ({lessons.length})</h4>
        {lessons.length > 0 ? (
          lessons.map((lesson) => (
            <LessonEditor
              disabled={disabled}
              key={lesson.id}
              lesson={lesson}
              runMutation={runMutation}
              token={token}
            />
          ))
        ) : (
          <p className="course-editor__empty">
            Aucune leçon dans ce module. Utilisez le formulaire ci-dessous pour en créer une.
          </p>
        )}
      </div>

      <form className="course-editor__add-form" onSubmit={addLesson}>
        <h4>Ajouter une leçon à ce module</h4>
        <p className="course-editor__help">
          Le titre et le contenu écrit sont obligatoires. La vidéo est facultative.
        </p>
        <label>
          <span>Titre de la leçon</span>
          <input maxLength="255" name="title" required />
        </label>
        <label>
          <span>Contenu / notes</span>
          <textarea minLength="1" name="content" required rows="3" />
        </label>
        <button className="btn btn-primary btn-sm" disabled={disabled} type="submit">
          Ajouter la leçon
        </button>
      </form>
    </article>
  )
}

function LessonEditor({ lesson, token, runMutation, disabled }) {
  const videos = Array.isArray(lesson.videos) ? lesson.videos : []

  async function saveLesson(event) {
    event.preventDefault()
    const values = getFormValues(event.currentTarget)
    await runMutation(
      () =>
        updateCourseLesson(token, lesson.id, {
          title: String(values.title).trim(),
          content: String(values.content).trim(),
        }),
      'Leçon modifiée.',
    )
  }

  async function addVideo(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = getFormValues(form)
    const saved = await runMutation(
      () =>
        createLessonVideo(token, lesson.id, {
          title: String(values.title).trim() || null,
          url: String(values.url).trim(),
          order: getNextOrder(videos),
        }),
      'Vidéo ajoutée.',
    )
    if (saved) form.reset()
  }

  async function removeLesson() {
    if (!window.confirm(`Supprimer la leçon « ${lesson.title} » et ses vidéos ?`)) {
      return
    }
    await runMutation(
      () => deleteCourseLesson(token, lesson.id),
      'Leçon et vidéos supprimées.',
    )
  }

  return (
    <article className="course-editor__lesson">
      <form
        className="course-editor__inline-form course-editor__lesson-form"
        onSubmit={saveLesson}
      >
        <label>
          <span>Titre de la leçon</span>
          <input defaultValue={lesson.title} maxLength="255" name="title" required />
        </label>
        <label>
          <span>Contenu / notes</span>
          <textarea
            defaultValue={lesson.content ?? ''}
            minLength="1"
            name="content"
            required
            rows="4"
          />
        </label>
        <button className="btn btn-outline btn-sm" disabled={disabled} type="submit">
          Enregistrer
        </button>
        <button
          className="btn btn-outline btn-sm course-editor__danger"
          disabled={disabled}
          onClick={removeLesson}
          type="button"
        >
          Supprimer
        </button>
      </form>

      {videos.length > 0 ? (
        <ul className="course-editor__video-list">
          {videos.map((video) => (
            <li key={video.id}>
              <details>
                <summary>{video.title?.trim() || video.url}</summary>
                <form
                  className="course-editor__video-form"
                  onSubmit={async (event) => {
                    event.preventDefault()
                    const values = getFormValues(event.currentTarget)
                    await runMutation(
                      () =>
                        updateLessonVideo(token, lesson.id, video.id, {
                          title: String(values.title).trim() || null,
                          url: String(values.url).trim(),
                        }),
                      'Vidéo modifiée.',
                    )
                  }}
                >
                  <label>
                    <span>Titre</span>
                    <input defaultValue={video.title ?? ''} maxLength="255" name="title" />
                  </label>
                  <label>
                    <span>Adresse de la vidéo</span>
                    <input defaultValue={video.url} name="url" required type="url" />
                  </label>
                  <button className="btn btn-outline btn-sm" disabled={disabled} type="submit">
                    Enregistrer
                  </button>
                  <button
                    className="btn btn-outline btn-sm course-editor__danger"
                    disabled={disabled}
                    onClick={() =>
                      runMutation(
                        () => deleteLessonVideo(token, lesson.id, video.id),
                        'Vidéo supprimée.',
                      )
                    }
                    type="button"
                  >
                    Supprimer
                  </button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      ) : null}

      <form className="course-editor__video-form" onSubmit={addVideo}>
        <label>
          <span>Ajouter une vidéo — titre</span>
          <input maxLength="255" name="title" />
        </label>
        <label>
          <span>Adresse (URL)</span>
          <input name="url" required type="url" />
        </label>
        <button className="btn btn-outline btn-sm" disabled={disabled} type="submit">
          Ajouter la vidéo
        </button>
      </form>
    </article>
  )
}

export default function CourseEditor({ course, token, isAdmin, onChanged }) {
  const navigate = useNavigate()
  const [isSaving, setIsSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [moduleTitle, setModuleTitle] = useState('')
  const [description, setDescription] = useState(course.description ?? '')
  const [title, setTitle] = useState(course.title)
  const [image, setImage] = useState(course.image ?? '')
  const modules = Array.isArray(course.modules) ? course.modules : []
  const [selectedModuleId, setSelectedModuleId] = useState(modules[0]?.id ?? '')
  const selectedModule =
    modules.find((module) => module.id === selectedModuleId) ?? modules[0] ?? null

  async function runMutation(action, successMessage) {
    setIsSaving(true)
    setFeedback(null)
    try {
      await action()
      setFeedback({ kind: 'success', message: successMessage })
      onChanged()
      return true
    } catch (requestError) {
      setFeedback({ kind: 'error', message: requestError.message })
      return false
    } finally {
      setIsSaving(false)
    }
  }

  async function saveCourse(event) {
    event.preventDefault()
    await runMutation(
      () =>
        updateCourse(token, course.id, {
          title: title.trim(),
          description: description.trim() || null,
          image: image.trim() || null,
        }),
      'Cours enregistré.',
    )
  }

  async function addModule(event) {
    event.preventDefault()
    const form = event.currentTarget
    const saved = await runMutation(
      () =>
        createCourseModule(token, course.id, {
          title: moduleTitle.trim(),
          order: getNextOrder(modules),
        }),
      'Module ajouté.',
    )
    if (saved) {
      setModuleTitle('')
      form.reset()
    }
  }

  async function changeStatus(action, message) {
    await runMutation(() => action(token, course.id), message)
  }

  async function removeCourse() {
    if (!window.confirm(`Supprimer le brouillon « ${course.title} » ?`)) return
    const deleted = await runMutation(
      () => deleteCourse(token, course.id),
      'Brouillon supprimé.',
    )
    if (deleted) navigate(isAdmin ? '/admin/courses' : '/teacher/courses')
  }

  return (
    <section aria-busy={isSaving} className="course-editor sk">
      <header className="course-editor__header">
        <div>
          <span className="course-editor__eyebrow">Gestion pédagogique</span>
          <h2>
            {isAdmin
              ? 'Gérer le cours, ses modules et ses leçons'
              : 'Modifier le cours et gérer ses leçons'}
          </h2>
        </div>
        <span className="course-editor__status">{course.status}</span>
      </header>

      {feedback ? (
        <p
          className={`course-editor__feedback course-editor__feedback--${feedback.kind}`}
          role={feedback.kind === 'error' ? 'alert' : 'status'}
        >
          {feedback.message}
        </p>
      ) : null}

      <form className="course-editor__course-form" onSubmit={saveCourse}>
        <label>
          <span>Titre du cours</span>
          <input
            maxLength="255"
            onChange={(event) => setTitle(event.target.value)}
            required
            value={title}
          />
        </label>
        <label>
          <span>Description</span>
          <textarea
            maxLength="10000"
            onChange={(event) => setDescription(event.target.value)}
            rows="4"
            value={description}
          />
        </label>
        <label>
          <span>Illustration (URL)</span>
          <input
            onChange={(event) => setImage(event.target.value)}
            type="url"
            value={image}
          />
        </label>
        <div className="course-editor__actions">
          <button className="btn btn-primary" disabled={isSaving} type="submit">
            Enregistrer le cours
          </button>
          {course.status === 'PUBLISHED' ? (
            <button
              className="btn btn-outline"
              disabled={isSaving}
              onClick={() => changeStatus(unpublishCourse, 'Cours dépublié.')}
              type="button"
            >
              Dépublier
            </button>
          ) : (
            <button
              className="btn btn-outline"
              disabled={isSaving}
              onClick={() => changeStatus(publishCourse, 'Cours publié.')}
              type="button"
            >
              {course.status === 'ARCHIVED' ? 'Réactiver le cours' : 'Publier'}
            </button>
          )}
          {isAdmin ? (
            <button
              className="btn btn-outline"
              disabled={isSaving || course.status === 'ARCHIVED'}
              onClick={() => changeStatus(archiveCourse, 'Cours archivé.')}
              type="button"
            >
              Archiver
            </button>
          ) : null}
          {course.status === 'DRAFT' ? (
            <button
              className="btn btn-outline course-editor__danger"
              disabled={isSaving}
              onClick={removeCourse}
              type="button"
            >
              Supprimer le brouillon
            </button>
          ) : null}
        </div>
      </form>

      <div className="course-editor__curriculum" id="course-editor-curriculum">
        <div className="course-editor__curriculum-heading">
          <div>
            <span className="course-editor__eyebrow">Programme pédagogique</span>
            <h3>Modules, leçons et vidéos</h3>
          </div>
          <span>{modules.length} module(s)</span>
        </div>
        <p className="course-editor__help">
          {isAdmin
            ? 'Définissez les modules de ce cours. L’enseignant pourra ensuite choisir un module et gérer les leçons qui lui sont propres.'
            : 'Choisissez un module défini par l’administrateur pour ce cours, puis gérez ses leçons et ses vidéos.'}
        </p>

        {isAdmin ? (
          <>
            <form className="course-editor__add-module" onSubmit={addModule}>
              <label>
                <span>Nouveau module pour ce cours</span>
                <input
                  maxLength="255"
                  onChange={(event) => setModuleTitle(event.target.value)}
                  placeholder="Ex. Les bases"
                  required
                  value={moduleTitle}
                />
              </label>
              <button className="btn btn-primary" disabled={isSaving} type="submit">
                Ajouter un module
              </button>
            </form>
            {modules.length > 0 ? (
              <div className="course-editor__module-list">
                {modules.map((module) => (
                  <ModuleEditor
                    disabled={isSaving}
                    isAdmin
                    key={module.id}
                    module={module}
                    runMutation={runMutation}
                    token={token}
                  />
                ))}
              </div>
            ) : (
              <p className="course-editor__empty">
                Aucun module n’est défini pour ce cours. Ajoutez-en un pour que l’enseignant puisse
                y créer ses leçons.
              </p>
            )}
          </>
        ) : modules.length > 0 ? (
          <>
            <label className="course-editor__module-picker">
              <span>Choisir un module à gérer</span>
              <select
                onChange={(event) => setSelectedModuleId(event.target.value)}
                value={selectedModule?.id ?? ''}
              >
                {modules.map((module) => (
                  <option key={module.id} value={module.id}>
                    {module.title}
                  </option>
                ))}
              </select>
            </label>
            {selectedModule ? (
              <ModuleEditor
                disabled={isSaving}
                isAdmin={false}
                key={selectedModule.id}
                module={selectedModule}
                runMutation={runMutation}
                token={token}
              />
            ) : null}
          </>
        ) : (
          <p className="course-editor__empty">
            Aucun module n’est défini pour ce cours. Demandez à un administrateur d’en ajouter un
            avant de créer vos leçons.
          </p>
        )}

      </div>
    </section>
  )
}
