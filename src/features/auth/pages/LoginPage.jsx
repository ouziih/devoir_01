import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth.hooks'
import { logout as logoutRequest, register as registerRequest } from '../auth.api'
import AuthBook from '../components/AuthBook'
import BrandMark from '../../home/components/BrandMark'
import './LoginPage.css'

const PAGE_TURN_DURATION = 1200

export default function LoginPage() {
  const { isAuthenticated, isLoading, error, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [pendingPage, setPendingPage] = useState(null)
  const [registerIsLoading, setRegisterIsLoading] = useState(false)
  const [registerError, setRegisterError] = useState('')
  const [registerSuccess, setRegisterSuccess] = useState('')
  const isRegisterPage = pendingPage ?? location.pathname === '/register'
  const pageTurnTimer = useRef(null)

  useEffect(
    () => () => {
      window.clearTimeout(pageTurnTimer.current)
    },
    [],
  )

  async function handleLogin(credentials) {
    try {
      await login(credentials)
    } catch {
      // The provider exposes the error through the auth context.
    }
  }

  async function handleRegister(credentials) {
    setRegisterError('')
    setRegisterSuccess('')

    if (credentials.password !== credentials.password_confirmation) {
      setRegisterError('Les deux mots de passe ne correspondent pas.')
      return
    }

    setRegisterIsLoading(true)
    try {
      const result = await registerRequest(credentials)
      let successMessage =
        result?.message ?? 'Votre compte a été créé. Vérifiez votre adresse e-mail.'

      if (typeof result?.refresh_token === 'string') {
        try {
          await logoutRequest(result.refresh_token)
        } catch (logoutError) {
          successMessage += ` La session temporaire n’a pas pu être fermée : ${logoutError.message}`
        }
      }

      setRegisterSuccess(successMessage)
    } catch (requestError) {
      setRegisterError(requestError.message)
    } finally {
      setRegisterIsLoading(false)
    }
  }

  function turnPage(showRegisterPage) {
    window.clearTimeout(pageTurnTimer.current)
    setPendingPage(showRegisterPage)
    if (location.pathname === '/register' && !showRegisterPage) {
      setRegisterError('')
      setRegisterSuccess('')
    }
    const turnDuration = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : PAGE_TURN_DURATION

    pageTurnTimer.current = window.setTimeout(() => {
      setPendingPage(null)
      navigate(showRegisterPage ? '/register' : '/login')
    }, turnDuration)
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="login-page">
      <div className="login-page__layout">
        <header className="login-page__header">
          <Link className="login-page__brand" to="/">
            <BrandMark />
            <span>Cahier de Croquis</span>
          </Link>
          <span className="login-page__header-label">Carnet d&apos;apprentissage</span>
        </header>

        <main className="login-page__main">
          <AuthBook
            isRegisterPage={isRegisterPage}
            isLoading={isLoading}
            error={error}
            registerError={registerError}
            registerIsLoading={registerIsLoading}
            registerSuccess={registerSuccess}
            onLogin={handleLogin}
            onRegister={handleRegister}
            onTurnPage={turnPage}
          />
        </main>

        <footer className="login-page__footer">
          Cahier de Croquis <span aria-hidden="true">·</span> Une page à la fois
        </footer>
      </div>
    </div>
  )
}
