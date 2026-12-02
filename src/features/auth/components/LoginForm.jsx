import { useState } from 'react'

export default function LoginForm({ onSubmit, isLoading, error }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    onSubmit({ email, password })
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <div className="login-form__field">
        <label className="login-form__label" htmlFor="login-email">
          Adresse e-mail
        </label>
        <input
          className="login-form__input"
          type="email"
          name="email"
          id="login-email"
          placeholder="nom@exemple.com"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>

      <div className="login-form__field">
        <div className="login-form__label-row">
          <label className="login-form__label" htmlFor="login-password">
            Mot de passe
          </label>
          <a className="login-form__forgot" href="/views/public/mot-de-passe-oublie.html">
            Oublié ?
          </a>
        </div>
        <input
          className="login-form__input"
          type="password"
          name="password"
          id="login-password"
          placeholder="••••••••"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>

      {error && (
        <p className="login-form__error" role="alert">
          {error.message}
        </p>
      )}

      <button
        className="btn btn-primary btn-lg login-form__submit"
        type="submit"
        disabled={isLoading}
      >
        {isLoading ? 'Connexion en cours…' : "Entrer dans l'atelier →"}
      </button>
    </form>
  )
}