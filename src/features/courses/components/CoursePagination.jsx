import './CourseDiscovery.css'

export default function CoursePagination({
  pagination,
  onPageChange,
  label = 'Pagination des cours',
}) {
  if (!pagination) return null
  const page = Math.max(1, pagination.page ?? 1)
  const totalPage = Math.max(1, pagination.totalPage ?? 1)
  const hasPreviewPage = pagination.hasPreviewPage ?? page > 1
  const hasNextPage = pagination.hasNextPage ?? page < totalPage

  return (
    <nav aria-label={label} className="course-pagination">
      <button
        aria-label="Page précédente"
        className="course-pagination__button"
        disabled={!hasPreviewPage}
        onClick={() => onPageChange(page - 1)}
        type="button"
      >
        <span aria-hidden="true">←</span>
        Précédent
      </button>
      <span aria-current="page" className="course-pagination__status">
        <span>
          Page {page} <span aria-hidden="true">/</span> {totalPage}
        </span>
        {Number.isInteger(pagination.total) ? (
          <small>{pagination.total} résultat(s)</small>
        ) : null}
      </span>
      <button
        aria-label="Page suivante"
        className="course-pagination__button"
        disabled={!hasNextPage}
        onClick={() => onPageChange(page + 1)}
        type="button"
      >
        Suivant
        <span aria-hidden="true">→</span>
      </button>
    </nav>
  )
}
