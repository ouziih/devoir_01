import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/auth.hooks'
import CourseListItem from '../../courses/components/CourseListItem'
import CoursePagination from '../../courses/components/CoursePagination'
import '../../courses/pages/CourseListPage.css'
import useTeacherDashboardData from '../hooks/useTeacherDashboardData'

export default function TeacherCoursesPage() {
  const { user, session } = useAuth()
  const [page, setPage] = useState(1)
  const { courses, pagination, isLoading, error, retry } =
    useTeacherDashboardData(user?.id, session?.access_token, page)

  return (
    <section aria-busy={isLoading} className="course-catalog-page">
      <header className="course-catalog-page__heading">
        <span className="course-catalog-page__kicker">Espace enseignant</span>
        <h1>Mes cours</h1>
        <p>
          Consultez vos cours publiés, brouillons et archivés.
        </p>
        <Link className="btn btn-primary" to="/teacher/courses/new">
          Créer un cours
        </Link>
      </header>

      {isLoading ? (
        <p className="course-catalog-page__state" role="status">
          Chargement de vos cours…
        </p>
      ) : null}
      {error ? (
        <div className="course-catalog-page__state course-catalog-page__state--error">
          <p role="alert">{error.message}</p>
          <button className="btn btn-outline" onClick={retry} type="button">
            Réessayer
          </button>
        </div>
      ) : null}
      {!isLoading && !error && courses.length === 0 ? (
        <p className="course-catalog-page__state">
          Aucun cours n’est encore associé à votre compte.
        </p>
      ) : null}
      {!isLoading && !error && courses.length > 0 ? (
        <>
          <p className="course-catalog-page__result-count" aria-live="polite">
            {pagination.total} {pagination.total === 1 ? 'cours' : 'cours'}
          </p>
          <div className="course-catalog-page__list">
            {courses.map((course) => (
              <CourseListItem
                course={course}
                detailsBasePath="/teacher/course"
                key={course.id}
                linkLabel="Gérer le cours et son programme"
                label={
                  {
                    DRAFT: 'Brouillon',
                    PUBLISHED: 'Publié',
                    ARCHIVED: 'Archivé',
                  }[course.status] ?? course.status
                }
              />
            ))}
          </div>
          <CoursePagination
            label="Pagination de mes cours"
            onPageChange={setPage}
            pagination={pagination}
          />
        </>
      ) : null}
    </section>
  )
}
