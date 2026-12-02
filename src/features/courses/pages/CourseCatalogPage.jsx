import { useState } from 'react'
import CourseListItem from '../components/CourseListItem'
import CoursePagination from '../components/CoursePagination'
import CourseSearchFilters from '../components/CourseSearchFilters'
import usePublishedCourseTeachers from '../usePublishedCourseTeachers'
import usePublishedCourses from '../usePublishedCourses'
import './CourseListPage.css'

export default function CourseCatalogPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [teacherId, setTeacherId] = useState('')
  const {
    courses,
    pagination,
    isLoading,
    error,
    retry: retryCourses,
  } = usePublishedCourses({ page, search, teacherId })
  const {
    teachers,
    isLoading: teachersLoading,
    error: teachersError,
    retry: retryTeachers,
  } = usePublishedCourseTeachers()

  function applyFilters(criteria) {
    setPage(1)
    setSearch(criteria.search)
    setTeacherId(criteria.filters.teacherId ?? '')
  }

  function retry() {
    retryCourses()
    retryTeachers()
  }

  return (
    <section aria-busy={isLoading} className="course-catalog-page">
      <header className="course-catalog-page__heading">
        <span className="course-catalog-page__kicker">Feuilleter les formations</span>
        <h1>Catalogue des cours</h1>
        <p>Les formations publiées, chargées depuis le catalogue de la plateforme.</p>
      </header>

      <CourseSearchFilters
        filters={[
          {
            key: 'teacherId',
            label: 'Enseignant',
            allLabel: 'Tous les enseignants',
            options: teachers,
            isLoading: teachersLoading,
            error: teachersError,
          },
        ]}
        onApply={applyFilters}
      />

      {isLoading ? (
        <p className="course-catalog-page__state" role="status">
          Chargement des cours publiés…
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
          Aucun cours publié ne correspond à ces critères.
        </p>
      ) : null}
      {!isLoading && !error && courses.length > 0 ? (
        <>
          <p className="course-catalog-page__result-count" aria-live="polite">
            {pagination.total} {pagination.total === 1 ? 'cours publié' : 'cours publiés'}
          </p>
          <div className="course-catalog-page__list">
            {courses.map((course) => (
              <CourseListItem
                course={course}
                detailsBasePath="/learner/course"
                key={course.id}
                label="À découvrir"
              />
            ))}
          </div>
          <CoursePagination
            label="Pagination du catalogue des cours"
            onPageChange={setPage}
            pagination={pagination}
          />
        </>
      ) : null}
    </section>
  )
}
