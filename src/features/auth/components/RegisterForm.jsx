export default function RegisterForm({ onSubmit, isLoading, error }) {
  function handleSubmit(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    onSubmit({
      name: String(formData.get('name')).trim(),
      email: String(formData.get('email')).trim(),
      password: String(formData.get('password')),
      password_confirmation: String(formData.get('password_confirmation')),
    })
  }

  return (
    <form className="register-form" id="signup-form" onSubmit={handleSubmit}>
      <div className="login-form__field">
        <label className="login-form__label" htmlFor="signup-name">
          Nom complet ou pseudonyme
        </label>
        <input
          autoComplete="name"
          className="login-form__input"
          id="signup-name"
          maxLength="120"
          minLength="2"
          name="name"
          placeholder="ex. Juliette Sanguine"
          required
          type="text"
        />
      </div>

      <div className="login-form__field">
        <label className="login-form__label" htmlFor="signup-email">
          Adresse e-mail
        </label>
        <input
          autoComplete="email"
          className="login-form__input"
          id="signup-email"
          maxLength="190"
          name="email"
          placeholder="nom@exemple.com"
          required
          type="email"
        />
      </div>

      <div className="register-form__passwords">
        <div className="login-form__field">
          <label className="login-form__label" htmlFor="signup-password">
            Mot de passe
          </label>
          <input
            autoComplete="new-password"
            className="login-form__input"
            id="signup-password"
            maxLength="128"
            minLength="8"
            name="password"
            placeholder="••••••••"
            pattern="(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9]).{8,128}"
            required
            type="password"
            title="Utilisez au moins 8 caractères, une majuscule, une minuscule et un chiffre."
          />
        </div>

        <div className="login-form__field">
          <label className="login-form__label" htmlFor="signup-confirm">
            Confirmation
          </label>
          <input
            autoComplete="new-password"
            className="login-form__input"
            id="signup-confirm"
            maxLength="128"
            minLength="8"
            name="password_confirmation"
            placeholder="••••••••"
            required
            type="password"
          />
        </div>
      </div>

      <label className="register-form__consent">
        <input required type="checkbox" />
        <span>J&apos;accepte la charte de respect et d&apos;apprentissage de l&apos;atelier.</span>
      </label>

      {error ? (
        <p className="login-form__error" role="alert">
          {error}
        </p>
      ) : null}

      <button
        className="btn btn-primary btn-lg login-form__submit"
        disabled={isLoading}
        type="submit"
      >
        {isLoading ? 'Création du compte…' : 'Créer mon carnet'}
        {!isLoading ? <span aria-hidden="true">↗</span> : null}
      </button>
    </form>
  )
}
