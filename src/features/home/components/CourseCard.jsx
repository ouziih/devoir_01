import { useState } from 'react'
import { Link } from 'react-router-dom'
import useRevealOnScroll from '../../../hooks/useRevealOnScroll'
import CourseLiveBadge from '../../courses/components/CourseLiveBadge'

export default function CourseCard({ course, index }) {
  const [failedImageUrl, setFailedImageUrl] = useState(null)
  const hasImage = course.image && failedImageUrl !== course.image
  const { ref, isVisible } = useRevealOnScroll()
  const imageLabel =
    course.image && failedImageUrl === course.image
      ? 'Image indisponible'
      : 'Illustration non disponible'
  const authorName = course.teacher?.name?.trim() || 'Auteur non renseigné'
  const authorInitials = course.teacher?.name
    ? course.teacher.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase()
    : '✎'
  const description =
    course.description?.trim() || 'La description de ce cours sera bientôt disponible.'

  return (
    <article
      className={`home-page__course home-page__reveal${isVisible ? ' is-visible' : ''}`}
      ref={ref}
      style={{ '--reveal-delay': `${Math.min(index, 6) * 70}ms` }}
    >
      <div className="home-page__course-art">
        {hasImage ? (
          <img
            className="home-page__course-image"
            src={course.image}
            alt={`Illustration du cours ${course.title}`}
            onError={() => setFailedImageUrl(course.image)}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div
            className="home-page__course-placeholder"
            role="img"
            aria-label={`${imageLabel} pour ${course.title}`}
          >
            <span className="home-page__course-placeholder-word" aria-hidden="true">
              {course.title}
            </span>
          </div>
        )}
      </div>

      <div className="home-page__course-content">
        <div className="home-page__course-author">
          <span className="home-page__course-author-mark" aria-hidden="true">
            {authorInitials}
          </span>
          <span className="home-page__course-author-copy">
            <span>Enseignant</span>
            <strong>{authorName}</strong>
          </span>
        </div>
        <h3 id={`course-${course.id}`}>{course.title}</h3>
        <CourseLiveBadge course={course} />
        <p className="home-page__course-description">{description}</p>
        <Link
          aria-label={`Ouvrir le cours ${course.title}`}
          className="home-page__course-link"
          to={`/courses/${encodeURIComponent(course.id)}`}
        >
          Ouvrir le cours <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </article>
  )
}
