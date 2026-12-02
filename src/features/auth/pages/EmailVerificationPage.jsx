import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { verifyEmail } from '../auth.api'
import BrandMark from '../../home/components/BrandMark'
import './LoginPage.css'
import './EmailVerificationPage.css'

const verificationRequests = new Map()

function verifyEmailOnce(token) {
  let request = verificationRequests.get(token)
  if (!request) {
    request = verifyEmail(token)
    verificationRequests.set(token, request)
    const clearRequest = () => {
      if (verificationRequests.get(token) === request) {
        verificationRequests.delete(token)
      }
    }
    request.then(clearRequest, clearRequest)
  }
  return request
}

export default function EmailVerificationPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''
  const [verification, setVerification] = useState(null)

  useEffect(() => {
    if (!token) return undefined

    let isMounted = true
    verifyEmailOnce(token)
      .then((result) => {
        if (isMounted) {
          setVerification({
            token,
            kind: 'success',
            message: result?.message ?? 'Votre adresse e-mail est vérifiée.',
          })
        }
      })
      .catch((error) => {
        if (isMounted) {
          setVerification({ token, kind: 'error', message: error.message })
        }
      })

    return () => {
      isMounted = false
    }
  }, [token])

  const state = !token
    ? {
        kind: 'error',
        message: 'Le lien ne contient pas de jeton de vérification.',
      }
    : verification?.token === token
      ? verification
      : { kind: 'loading', message: 'Vérification de votre adresse…' }

  return (
    <div className="login-page">
      <div className="login-page__layout">
        <header className="login-page__header">
          <Link className="login-page__brand" to="/">
            <BrandMark />
            <span>Cahier de Croquis</span>
          </Link>
          <span className="login-page__header-label">Vérification du compte</span>
        </header>
        <main className="login-page__main">
          <section aria-busy={state.kind === 'loading'} className="email-verification-page__card">
            <h1>Vérifier mon adresse e-mail</h1>
            <p
              className={`email-verification-page__message email-verification-page__message--${state.kind}`}
              role={state.kind === 'error' ? 'alert' : 'status'}
            >
              {state.message}
            </p>
            {state.kind !== 'loading' ? (
              <Link className="btn btn-primary btn-lg" to="/login">
                Aller à la connexion
              </Link>
            ) : null}
          </section>
        </main>
        <footer className="login-page__footer">
          Cahier de Croquis <span aria-hidden="true">·</span> Une page à la fois
        </footer>
      </div>
    </div>
  )
}
