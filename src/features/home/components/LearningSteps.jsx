import useRevealOnScroll from '../../../hooks/useRevealOnScroll'

const steps = [
  {
    number: '01',
    title: 'Choisissez une piste',
    description: 'Parcourez les formations et trouvez le sujet qui vous motive.',
  },
  {
    number: '02',
    title: 'Apprenez en pratiquant',
    description: 'Avancez à travers les leçons, à votre rythme et avec méthode.',
  },
  {
    number: '03',
    title: 'Échangez en direct',
    description: 'Les espaces de visio viendront compléter l’apprentissage.',
  },
]

function LearningStep({ step, index }) {
  const { ref, isVisible } = useRevealOnScroll()

  return (
    <li
      className={`home-page__step home-page__reveal${isVisible ? ' is-visible' : ''}`}
      ref={ref}
      style={{ '--reveal-delay': `${index * 120}ms` }}
    >
      <span className="home-page__step-number" aria-hidden="true">
        {step.number}
      </span>
      <h3>{step.title}</h3>
      <p>{step.description}</p>
    </li>
  )
}

export default function LearningSteps() {
  return (
    <section className="home-page__method" aria-labelledby="method-title">
      <header className="home-page__section-heading">
        <div>
          <span className="home-page__section-kicker">La méthode du carnet</span>
          <h2 id="method-title">Chaque idée mérite sa première page.</h2>
        </div>
        <p>Un parcours simple, du premier sujet aux échanges en atelier.</p>
      </header>

      <ol className="home-page__steps">
        {steps.map((step, index) => (
          <LearningStep index={index} key={step.number} step={step} />
        ))}
      </ol>
    </section>
  )
}
