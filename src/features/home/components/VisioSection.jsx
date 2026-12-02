import useRevealOnScroll from '../../../hooks/useRevealOnScroll'

export default function VisioSection() {
  const { ref, isVisible } = useRevealOnScroll()

  return (
    <section
      className={`home-page__visio home-page__reveal${isVisible ? ' is-visible' : ''}`}
      id="visios"
      ref={ref}
      aria-labelledby="visio-title"
    >
      <div className="home-page__visio-copy">
        <span className="sticker sticker-pending">L&apos;atelier se prépare</span>
        <h2 id="visio-title">Apprendre ensemble, aussi en direct.</h2>
        <p>
          Les espaces de visioconférence sont en cours d&apos;intégration. Ils
          viendront prolonger les cours par des échanges et des ateliers en
          direct, dès qu&apos;ils seront disponibles.
        </p>
        <a className="home-page__text-link" href="#formations">
          Commencer par les cours <span aria-hidden="true">↗</span>
        </a>
      </div>

      <div className="home-page__visio-art" aria-hidden="true">
        <span className="home-page__visio-scribble">on se retrouve bientôt</span>
        <div className="home-page__visio-screen">
          <div className="home-page__visio-screen-lines">
            <span />
            <span />
            <span />
          </div>
          <div className="home-page__visio-screen-copy">
            <span className="home-page__visio-play">▶</span>
            <strong>Un espace pour échanger</strong>
            <span>Les ateliers prennent forme</span>
          </div>
        </div>
        <span className="home-page__visio-pencil">✎</span>
      </div>
    </section>
  )
}
