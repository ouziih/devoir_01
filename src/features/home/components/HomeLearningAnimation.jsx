export default function HomeLearningAnimation() {
  return (
    <div className="home-page__hero-art" aria-hidden="true">
      <div className="home-page__animation-canvas">
        <span className="home-page__animation-halo" />
        <span className="home-page__animation-spark">✳</span>

        <div className="home-page__animation-paper">
          <header className="home-page__animation-heading">
            <div className="home-page__animation-title">
              <span>✎</span>
              <strong>Atelier d&apos;idées</strong>
            </div>
            <span className="home-page__animation-status">
              <i />
              en cours
            </span>
          </header>

          <svg
            className="home-page__animation-drawing"
            viewBox="0 0 560 300"
            fill="none"
          >
            <path
              className="home-page__sketch-guide"
              d="M58 233C110 227 91 169 143 163C198 157 186 230 241 216C293 203 277 145 325 145C363 145 373 112 407 105"
            />
            <path
              className="home-page__sketch-line"
              pathLength="1"
              d="M58 233C110 227 91 169 143 163C198 157 186 230 241 216C293 203 277 145 325 145C363 145 373 112 407 105"
            />
            <circle className="home-page__sketch-start" cx="58" cy="233" r="9" />
            <circle className="home-page__sketch-point" cx="241" cy="216" r="7" />
            <circle className="home-page__idea-glow" cx="433" cy="79" r="52" />
            <g className="home-page__idea-bulb" transform="translate(397 32)">
              <path d="M15 47C15 31 27 18 43 18S71 31 71 47c0 12-8 19-14 26v14H29V73c-6-7-14-14-14-26Z" />
              <path d="M31 95h24M34 103h18M40 111h6" />
              <g className="home-page__idea-rays">
                <path d="M43 0v9M2 42h9M75 42h9M13 13l7 7M73 13l-7 7" />
              </g>
            </g>
            <path className="home-page__animation-twinkle" d="M332 67v18m-9-9h18" />
          </svg>

          <footer className="home-page__animation-caption">
            <span className="home-page__animation-caption-mark">✦</span>
            <div>
              <strong>De l&apos;idée au savoir-faire</strong>
              <span>noter · essayer · créer</span>
            </div>
            <span className="home-page__animation-seal">✳</span>
          </footer>
        </div>

        <div className="home-page__animation-note">
          <span>✦</span>
          <strong>un trait,<br />puis un autre</strong>
        </div>
      </div>
    </div>
  )
}
