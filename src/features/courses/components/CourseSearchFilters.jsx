import { useState } from 'react'
import './CourseDiscovery.css'

export default function CourseSearchFilters({
  filters = [],
  onApply,
}) {
  const [search, setSearch] = useState('')
  const [selectedFilters, setSelectedFilters] = useState({})

  function handleSubmit(event) {
    event.preventDefault()
    onApply({ search: search.trim(), filters: selectedFilters })
  }

  function handleReset() {
    setSearch('')
    setSelectedFilters({})
    onApply({ search: '', filters: {} })
  }

  return (
    <form className="course-discovery__filters" onSubmit={handleSubmit}>
      <label className="course-discovery__search">
        <span>Rechercher un cours</span>
        <input
          autoComplete="off"
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Titre ou description"
          type="search"
          value={search}
        />
      </label>

      {filters.map((filter) => (
        <label className="course-discovery__filter" key={filter.key}>
          <span>{filter.label}</span>
          <select
            disabled={filter.isLoading || Boolean(filter.error)}
            onChange={(event) =>
              setSelectedFilters((current) => ({
                ...current,
                [filter.key]: event.target.value,
              }))
            }
            value={selectedFilters[filter.key] ?? ''}
          >
            <option value="">
              {filter.isLoading
                ? 'Chargement…'
                : filter.allLabel ?? `Tous${filter.label ? ` — ${filter.label.toLowerCase()}` : ''}`}
            </option>
            {filter.options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
          {filter.error && (
            <span className="course-discovery__filter-error" role="alert">
              Le filtre « {filter.label} » est indisponible : {filter.error.message}
            </span>
          )}
        </label>
      ))}

      <div className="course-discovery__filter-actions">
        <button className="btn btn-primary" type="submit">
          Rechercher
        </button>
        <button
          className="course-discovery__filter-reset"
          onClick={handleReset}
          type="button"
        >
          Effacer
        </button>
      </div>
    </form>
  )
}
