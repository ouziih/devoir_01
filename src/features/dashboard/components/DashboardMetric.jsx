import './DashboardComponents.css'

const STATUS_LABELS = {
  loading: 'Chargement…',
  error: 'Indisponible',
  unavailable: '—',
}

export default function DashboardMetric({
  label,
  value,
  detail,
  status = 'ready',
}) {
  const displayedValue = STATUS_LABELS[status] ?? value

  return (
    <article
      className={`dashboard-metric dashboard-metric--${status}`}
      aria-label={`${label} : ${displayedValue}`}
    >
      <div className="dashboard-metric__top">
        <span className="dashboard-metric__label">{label}</span>
      </div>
      <strong className="dashboard-metric__value">{displayedValue}</strong>
      {detail ? <p className="dashboard-metric__detail">{detail}</p> : null}
    </article>
  )
}
