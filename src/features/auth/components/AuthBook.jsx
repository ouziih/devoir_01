import BrandMark from '../../home/components/BrandMark'
import LoginForm from './LoginForm'
import RegisterForm from './RegisterForm'

function PageBinding({ side = 'left' }) {
  return (
    <div
      aria-hidden="true"
      className={`login-page__binding login-page__binding--${side}`}
    >
      <span />
      <span />
      <span />
      <span />
      <span />
    </div>
  )
}

export default function AuthBook({
  isRegisterPage,
  isLoading,
  error,
  registerError,
  registerIsLoading,
  registerSuccess,
  onLogin,
  onRegister,
  onTurnPage,
}) {
  return (
    <div
      className={`login-page__book${isRegisterPage ? ' login-page__book--register' : ''}`}
    >
      <aside className="login-page__spread-page login-page__spread-page--intro" aria-hidden="true">
        <div className="login-page__spread-brand">
          <BrandMark />
          <span>Le carnet de l&apos;atelier</span>
        </div>
        <div className="login-page__spread-copy">
          <span className="login-page__spread-kicker">À votre rythme</span>
          <h2>Apprendre, une découverte à la fois.</h2>
          <p>
            Découvrir, essayer, recommencer et garder une trace de chaque
            nouvelle compétence.
          </p>
        </div>
        <svg className="login-page__spread-doodle" viewBox="0 0 460 260" fill="none">
          <path className="login-page__doodle-line" d="M38 207c45-30 52-89 103-90 54-1 48 78 99 70 33-5 41-47 73-47" />
          <path className="login-page__doodle-book" d="M174 70c-27-13-52-13-77 0v92c25-13 50-13 77 0m0-92c27-13 52-13 77 0v92c-25-13-50-13-77 0m0-92v92" />
          <path className="login-page__doodle-learning" d="m296 141 41-19 41 19-41 19-41-19Z" />
          <path className="login-page__doodle-learning" d="M311 149v19c15 10 35 10 50 0v-19m17-8v22" />
          <circle className="login-page__doodle-point" cx="38" cy="207" r="7" />
          <circle className="login-page__doodle-point" cx="378" cy="165" r="4" />
          <path className="login-page__doodle-star" d="m394 55 5 13 13 5-13 5-5 13-5-13-13-5 13-5 5-13Z" />
        </svg>
        <div className="login-page__spread-footer">
          <span>découvrir</span><i /><span>comprendre</span><i /><span>progresser</span>
        </div>
      </aside>

      <aside className="login-page__spread-page login-page__spread-page--next" aria-hidden="true">
        <span className="login-page__spread-kicker">Votre parcours d&apos;apprentissage</span>
        <h2>Une progression à votre rythme.</h2>
        <p>
          Explorez un sujet, pratiquez de nouvelles compétences et observez vos
          progrès.
        </p>
        <div className="login-page__learning-steps">
          <div className="login-page__learning-step">
            <span>01</span>
            <strong>Explorer</strong>
          </div>
          <div className="login-page__learning-step">
            <span>02</span>
            <strong>Pratiquer</strong>
          </div>
          <div className="login-page__learning-step">
            <span>03</span>
            <strong>Progresser</strong>
          </div>
        </div>
        <p className="login-page__next-note">
          <span aria-hidden="true">✦</span>
          Une étape à la fois, à votre rythme.
        </p>
      </aside>

      <div className="login-page__spine" aria-hidden="true" />
      <div className="login-page__leaf">
        <section
          aria-hidden={isRegisterPage}
          className="login-page__sheet login-page__sheet--login"
          inert={isRegisterPage}
        >
          <PageBinding />
          <span className="login-page__tape" aria-hidden="true" />
          <div className="login-page__annotation">
            <span aria-hidden="true">✦</span>
            Bon retour à l&apos;atelier
          </div>
          <h1>Ouvrir sa session</h1>
          <p className="login-page__description">
            Retrouvez vos cours, vos notes et la suite de votre parcours d&apos;apprentissage.
          </p>

          <LoginForm
            onSubmit={onLogin}
            isLoading={isLoading}
            error={error}
          />

          <div className="login-page__page-turn-prompt">
            <span>Vous n&apos;avez pas encore de carnet ?</span>
            <button
              className="login-page__page-turn-link"
              onClick={() => onTurnPage(true)}
              type="button"
            >
              Tourner la page <span aria-hidden="true">↗</span>
            </button>
          </div>
        </section>

        <section
          aria-hidden={!isRegisterPage}
          className="login-page__sheet login-page__sheet--register"
          inert={!isRegisterPage}
        >
          <PageBinding side="right" />
          <span className="login-page__tape" aria-hidden="true" />
          <div className="login-page__annotation">
            <span aria-hidden="true">✦</span>
            Une première page
          </div>
          <h1>Rejoindre l&apos;atelier</h1>
          <p className="login-page__description">
            Créez votre carnet et commencez à apprendre en faisant.
          </p>

          {registerSuccess ? (
            <div className="register-form__success">
              <p role="status">{registerSuccess}</p>
              <p>
                Ouvrez le lien reçu par e-mail pour vérifier votre adresse, puis
                connectez-vous.
              </p>
              <button
                className="btn btn-primary btn-lg login-form__submit"
                onClick={() => onTurnPage(false)}
                type="button"
              >
                Aller à la connexion
              </button>
            </div>
          ) : (
            <RegisterForm
              error={registerError}
              isLoading={registerIsLoading}
              onSubmit={onRegister}
            />
          )}

          <div className="login-page__page-turn-prompt">
            <span>Vous avez déjà un carnet ?</span>
            <button
              className="login-page__page-turn-link"
              onClick={() => onTurnPage(false)}
              type="button"
            >
              Retourner à la connexion <span aria-hidden="true">↶</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
