import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/auth.hooks'
import BrandMark from './BrandMark'
import HomeButton from './HomeButton'

export default function HomeHeader() {
  const { isAuthenticated, user } = useAuth()
  const accountLabel =
    (typeof user?.name === 'string' && user.name.trim()) ||
    (typeof user?.email === 'string' && user.email.trim()) ||
    'Mon espace'

  return (
    <header className="home-page__header">
      <Link className="home-page__brand" to="/">
        <BrandMark />
        <span>Cahier de Croquis</span>
      </Link>

      <nav className="home-page__nav" aria-label="Navigation principale">
        <a href="#formations">Les cours</a>
        <a href="#visios">Les visios</a>
        {isAuthenticated ? (
          <Link
            aria-label={`Ouvrir l’espace de ${accountLabel}`}
            className="home-page__profile-link"
            title={accountLabel}
            to="/dashboard"
          >
            <svg
              aria-hidden="true"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle cx="12" cy="8" r="3.5" />
              <path d="M4.5 20c.7-3.7 3.2-5.5 7.5-5.5s6.8 1.8 7.5 5.5" />
            </svg>
            <span>{accountLabel}</span>
          </Link>
        ) : (
          <>
            <HomeButton to="/login" variant="outline">
              Se connecter
            </HomeButton>
            <HomeButton to="/register">
              S&apos;inscrire
            </HomeButton>
          </>
        )}
      </nav>
    </header>
  )
}
