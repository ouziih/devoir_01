import HomeButton from './HomeButton'
import HomeLearningAnimation from './HomeLearningAnimation'

export default function HomeHero() {
  return (
    <section className="home-page__hero" aria-labelledby="home-title">
      <div className="home-page__intro">
        <span className="home-page__eyebrow">
          Le carnet est ouvert <span aria-hidden="true">✳</span>
        </span>
        <h1 id="home-title">
          Chaque compétence commence par
          <span className="home-page__title-highlight"> une page blanche.</span>
        </h1>
        <p className="home-page__lead">
          Des formations pour apprendre en faisant. Choisissez un sujet,
          suivez le fil des leçons et donnez forme à vos idées, à votre rythme.
        </p>

        <div className="home-page__actions">
          <HomeButton href="#formations" size="lg">
            Trouver mon prochain cours <span aria-hidden="true">↘</span>
          </HomeButton>
        </div>
      </div>

      <HomeLearningAnimation />
    </section>
  )
}
