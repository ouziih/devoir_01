import './DashboardComponents.css'

export default function DashboardNotice({ title, children, status = 'À connecter' }) {
  return (
    <section className="dashboard-notice sk">
      <span aria-hidden="true" className="scotch" />
      <div className="dashboard-notice__topline">
        <span className="dashboard-notice__status">{status}</span>
      </div>
      <h2>{title}</h2>
      <p>{children}</p>
    </section>
  )
}
