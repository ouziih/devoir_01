import CourseCard from './CourseCard'
import CoursePagination from '../../courses/components/CoursePagination'
import CourseSearchFilters from '../../courses/components/CourseSearchFilters'

function CourseSkeleton() {
  return (
    <div className="home-page__course-board home-page__course-board--loading">
      <div className="home-page__skeleton" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="home-page__skeleton" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="home-page__skeleton" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <p className="home-page__loading-label" role="status">
        On ouvre le carnet…
      </p>
    </div>
  )
}

export default function CourseSection({
  courses,
  isLoading,
  error,
  onRetry,
  pagination,
  teachers,
  teachersLoading,
  teachersError,
  hasActiveFilters,
  onFilterChange,
  onPageChange,
}) {
  return (
    <section
      className="home-page__courses"
      id="formations"
      aria-busy={isLoading}
      aria-labelledby="courses-title"
    >
      <div className="home-page__section-heading">
        <div>
          <span className="home-page__section-kicker">01 — Les formations</span>
          <h2 id="courses-title">Trouvez votre prochaine piste.</h2>
          <p>
            Des sujets différents, un même point de départ : la curiosité.
          </p>
        </div>
        <a className="home-page__text-link" href="/catalogue">
          Voir tout le catalogue <span aria-hidden="true">↗</span>
        </a>
      </div>

      <CourseSearchFilters
        onApply={onFilterChange}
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
      />

      {isLoading && (
        <CourseSkeleton />
      )}

      {!isLoading && error && (
        <div className="home-page__courses-state home-page__courses-error" role="alert">
          <div className="home-page__courses-error-copy">
            <span className="home-page__section-kicker">Le carnet est fermé</span>
            <h3>Les formations ne se chargent pas pour le moment.</h3>
            <p>{error.message}</p>
          </div>
          <div className="home-page__courses-error-actions">
            <button className="btn btn-primary" onClick={onRetry} type="button">
              Réessayer
            </button>
            <a className="home-page__text-link" href="/catalogue">
              Ouvrir le catalogue
            </a>
          </div>
        </div>
      )}

      {!isLoading && !error && courses.length === 0 && (
        <div className="home-page__courses-state home-page__courses-empty">
          <span className="home-page__empty-index" aria-hidden="true">∅</span>
          <div>
            <h3>
              {hasActiveFilters
                ? 'Aucun cours ne correspond à ces critères.'
                : 'Une page blanche, pour l’instant.'}
            </h3>
            <p>
              {hasActiveFilters
                ? 'Essayez une autre recherche ou effacez les filtres.'
                : 'Les cours apparaîtront ici dès qu’ils seront publiés.'}
            </p>
          </div>
        </div>
      )}

      {!isLoading && !error && courses.length > 0 && (
        <>
          <p className="course-discovery__results" aria-live="polite">
            {pagination.total} {pagination.total === 1 ? 'cours trouvé' : 'cours trouvés'}
          </p>
          <div
            className={`home-page__course-board${courses.length === 1 ? ' home-page__course-board--single' : courses.length === 2 ? ' home-page__course-board--double' : ' home-page__course-board--many'}`}
          >
            {courses.map((course, index) => (
              <CourseCard
                course={course}
                key={course.id}
                index={index}
              />
            ))}
          </div>
          <CoursePagination
            label="Pagination des formations"
            onPageChange={onPageChange}
            pagination={pagination}
          />
        </>
      )}
    </section>
  )
}
