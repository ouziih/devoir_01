import HomeButton from './HomeButton'
import useRevealOnScroll from '../../../hooks/useRevealOnScroll'

export default function TeacherInvite() {
  const { ref, isVisible } = useRevealOnScroll()

  return (
    <section
      className={`home-page__teacher home-page__reveal${isVisible ? ' is-visible' : ''}`}
      id="enseignants"
      ref={ref}
      aria-labelledby="teacher-title"
    >
      <div className="home-page__teacher-mark" aria-hidden="true">✎</div>
      <div className="home-page__teacher-copy">
        <span className="home-page__section-kicker">Vous enseignez ?</span>
        <h2 id="teacher-title">Votre savoir a sa place dans le carnet.</h2>
        <p>
          Rejoignez l&apos;atelier et partagez vos formations avec celles et ceux
          qui veulent apprendre en pratiquant.
        </p>
      </div>
      <HomeButton href="/views/public/inscription.html" variant="outline" size="lg">
        Créer un compte enseignant <span aria-hidden="true">↗</span>
      </HomeButton>
    </section>
  )
}
