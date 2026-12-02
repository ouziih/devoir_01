import { Link } from "react-router-dom";
import { labs } from "../labs/Catalogue";
export function Catalogue() {
  const sessions = [
    ["Démarrer avec React", 0, 4],
    ["Transmettre des données et réagir aux événements", 4, 7],
    ["Afficher et mettre à jour une interface", 7, 10],
    ["Construire un formulaire", 10, 11],
    ["Partager l’état et utiliser les effets", 11, 14],
    ["Mémoriser et accéder au DOM", 14, 17],
    ["Réutiliser et organiser l’état", 17, 20],
    ["Observer les rendus et charger des données", 20, 22],
    ["Composer les pages et organiser la navigation", 22, 25],
    ["Assembler une mini-caisse", 25, 26],
  ];

  console.log(labs);
  

  return (
    <>
      <header className="border-b border-stone-300 print:hidden">
        <div className="mx-auto flex max-w-4xl flex-wrap items-baseline justify-between gap-x-5 gap-y-1 px-5 py-4">
          <a className="font-semibold hover:underline" href="./index.html">
            React Concept Lab
          </a>
          <span className="muted">Cours React · M1</span>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-5 pb-16 pt-9 sm:pt-14">
        <div className="max-w-2xl border-b border-stone-300 pb-6">
          <h1 className="page-title">React Concept Lab</h1>
          <p className="byline">Conçu par Aly Tall Niang</p>
          <p className="mt-4 max-w-prose text-stone-700">
            26 ateliers en JavaScript et Tailwind CSS, répartis sur 10 séances.
          </p>
        </div>
        <div className="mt-8 grid gap-8">
          <section>
            {sessions.map((session, index) => (
              <div key={session[0]}>
                <h2 className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-sm font-semibold text-red-900">
                    Séance {index + 1}
                  </span>
                  <span className="font-serif text-xl font-bold">
                    {session[0]}
                  </span>
                </h2>
                <ol className="border-y border-stone-200" start="1">
                  {labs
                    .slice(
                      session[1] === 0 || session[1] === 25 ? session[1] : session[1] - 1,
                      session[2] < 25 ? session[2] - 1 : session[2],
                    )
                    .map((lesson) => (
                      <li
                        key={lesson.Number}
                        className="border-b border-stone-200 last:border-0"
                      >

                          <Link className="lesson-link" to={`/labs/${lesson.Slug}`}>
                            <span className="text-sm tabular-nums text-red-900">
                              {lesson.Number}
                            </span>
                            <span className="lesson-name">{lesson.Title}</span>
                            <span className="lesson-concept">
                              {lesson.Concept}
                            </span>
                          </Link>

                      </li>
                    ))}
                </ol>
              </div>
            ))}
          </section>
        </div>
      </main>
    </>
  );
}
