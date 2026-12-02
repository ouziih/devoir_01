import DashboardNotice from '../components/DashboardNotice'

export default function FeaturePendingPage({ title, description }) {
  return (
    <div className="dashboard-role-page sk">
      <span aria-hidden="true" className="dashboard-role-page__binder" />
      <header className="dashboard-role-page__welcome">
        <div>
          <span className="dashboard-role-page__kicker">Espace de travail</span>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </header>
      <DashboardNotice title="Données non connectées">
        Cette fonction utilise encore une ancienne page de démonstration. Aucun
        endpoint correspondant n’est disponible dans les services React; les
        données ne sont donc pas affichées ici comme si elles étaient réelles.
      </DashboardNotice>
    </div>
  )
}
