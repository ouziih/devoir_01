import { Link } from 'react-router-dom'
import './CourseListItem.css'
import CourseLiveBadge from './CourseLiveBadge'

export default function CourseListItem({
  course,
  label,
  detailsBasePath = '/courses',
  linkLabel = 'Voir la fiche',
}) {
  const teacherName =
    typeof course.teacher?.name === 'string' && course.teacher.name.trim()
      ? course.teacher.name.trim()
      : null
  const description =
    typeof course.description === 'string' && course.description.trim()
      ? course.description.trim()
      : 'Aucune description n’a été renseignée pour ce cours.'

  return (
    <article className="course-list-item sk">
      <div className="course-list-item__meta">
        <span className="course-list-item__label">{label}</span>
        <CourseLiveBadge course={course} />
        {teacherName ? <span>Par {teacherName}</span> : null}
      </div>
      <h2>{course.title}</h2>
      <p>{description}</p>
      <Link
        aria-label={`${linkLabel} : ${course.title}`}
        className="course-list-item__link"
        to={`${detailsBasePath}/${encodeURIComponent(course.id)}`}
      >
        {linkLabel} <span aria-hidden="true">↗</span>
      </Link>
    </article>
  )
}
