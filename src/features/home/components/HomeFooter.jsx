import { Link } from 'react-router-dom'
import BrandMark from './BrandMark'

export default function HomeFooter() {
  return (
    <footer className="home-page__footer">
      <div className="home-page__footer-grid">
        <section>
          <div className="home-page__footer-brand">
            <BrandMark />
            <span>Cahier de Croquis</span>
          </div>
          <p>
            Un espace pour découvrir des formations, pratiquer et faire
            grandir ses idées, une page après l&apos;autre.
          </p>
        </section>

        <section>
          <h2>À explorer</h2>
          <ul>
            <li><a href="#formations">Les cours du carnet</a></li>
            <li><a href="/views/learner/catalogue.html">Le catalogue complet</a></li>
            <li><a href="#visios">Les ateliers en visio</a></li>
          </ul>
        </section>

        <section>
          <h2>Votre espace</h2>
          <ul>
            <li><Link to="/login">Se connecter</Link></li>
            <li><Link to="/register">Créer un compte</Link></li>
          </ul>
        </section>
      </div>

      <div className="home-page__legal">
        <span>
          <strong>Cahier de Croquis</strong> · Apprendre, pratiquer, transmettre.
        </span>
        <span>Un carnet ouvert à toutes les idées.</span>
      </div>
    </footer>
  )
}
