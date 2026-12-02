# Cours : architecture, données et navigation du LMS

Ce document explique comment une page du LMS passe d’une URL à des données affichées, puis comment ses actions modifient ces données. Il suit un exemple concret — ouvrir un cours, gérer son programme et enregistrer une progression — et décrit ensuite les pages de chaque rôle.

Les chemins `src/...` sans autre précision désignent le frontend React. Les chemins backend sont dans le dépôt `backend-socle-auth-node-master`, situé séparément du frontend.

## 1. Le trajet général d’une donnée

Une page ne va généralement pas elle-même parler à la base de données. Le trajet est découpé en responsabilités :

```text
Navigateur
  -> route React
  -> page / composant
  -> hook de chargement
  -> fonction API du frontend
  -> client HTTP (Axios)
  -> route Express
  -> middleware / validation
  -> contrôleur
  -> service métier
  -> repository
  -> modèle Sequelize
  -> base de données
```

Le résultat remonte dans l’autre sens : le contrôleur produit une réponse JSON, le client HTTP la transmet à la page, le hook conserve l’état de chargement et la page affiche les données.

Dans le frontend, `src/main.jsx` installe `AuthProvider` autour de `Router`. `src/routes/Router.jsx` associe les URL aux pages. Les composants de page utilisent les fonctions API et hooks de leur domaine, par exemple `src/features/courses/useCourseDetails.js` pour récupérer un cours.

Dans le backend, `src/app.ts` initialise les modèles Sequelize, installe les middlewares communs et monte les routeurs sous `/api`. Les contrôleurs appellent les services, qui portent les règles métier et s’appuient sur les repositories pour accéder aux modèles.

## 2. Le modèle métier des cours

La structure centrale est hiérarchique :

```text
Utilisateur enseignant
  └── Cours
       └── Module
            └── Leçon
                 ├── Contenu écrit
                 └── Vidéos (0, 1 ou plusieurs)

Utilisateur apprenant
  └── Inscription à un cours
       └── Progression par leçon
```

Un module appartient à un cours (`course_id`), une leçon appartient à un module (`module_id`) et une vidéo appartient à une leçon (`lesson_id`). L’inscription relie un apprenant et un cours. La progression associe ensuite un apprenant à une leçon avec un état terminé ou non terminé.

Les associations Sequelize sont établies dans le backend `src/database/models.ts`. Elles montrent notamment que la suppression d’un cours entraîne celle de ses modules, et la suppression d’un module entraîne celle de ses leçons. Les vidéos et progressions sont également liées à leur leçon.

**Règle d’organisation du programme :**

- L’administrateur définit les modules à l’intérieur de chaque cours.
- L’enseignant ne crée pas de module : il choisit un module déjà associé à son cours.
- L’enseignant crée et gère les leçons de ce module. Une leçon a un titre et un contenu texte obligatoires ; une ou plusieurs vidéos peuvent y être ajoutées en complément.

Cette règle est visible dans `CourseEditor` et vérifiée côté backend dans les services Module et Lesson. Le contrôle dans l’interface améliore l’expérience, mais c’est le backend qui fait autorité.

## 3. Routes React et navigation

### 3.1 Le routeur

`src/routes/Router.jsx` utilise `BrowserRouter`, `Routes` et `Route`. Une route associe un chemin à un composant :

```jsx
<Route path="/teacher/course/:courseId" element={<CourseDetailsPage />} />
```

La partie `:courseId` est un **paramètre de route**. React Router rend `CourseDetailsPage` pour toutes les valeurs qui correspondent à ce segment.

Les espaces connectés partagent une route parent contenant :

```text
ProtectedRoute
  └── AuthenticatedLayout
       ├── navigation latérale
       ├── barre supérieure
       └── Outlet : page correspondant à l’URL
```

`AuthenticatedLayout` affiche l’utilisateur, la navigation et le bouton de déconnexion ; son `<Outlet />` est remplacé par la page enfant correspondante. `roleNavigation.js` définit les liens propres à chaque rôle et `SidebarNavigation.jsx` les affiche avec `NavLink`.

### 3.2 Protection par rôle

`ProtectedRoute` vérifie la session. Sans session, il redirige vers `/login`. Si un rôle est exigé et que l’utilisateur n’a pas ce rôle, il le renvoie vers `/dashboard`. Le tableau de bord choisit ensuite le composant correspondant au rôle :

| Rôle de session | Page affichée par `/dashboard` |
|---|---|
| `learner` | `LearnerDashboard` |
| `teacher` | `TeacherDashboard` |
| `admin` | `AdminDashboard` |

Cette protection React est une protection de navigation, pas une autorisation suffisante. Le backend authentifie et autorise aussi chaque requête protégée.

### 3.3 `Link`, `useNavigate` et paramètres

- `<Link to="...">` sert à naviguer depuis l’interface sans recharger toute l’application.
- `useNavigate()` sert à naviguer après une action, par exemple après la création d’un cours.
- `useParams()` lit les segments dynamiques de l’URL.
- `encodeURIComponent(id)` protège l’identifiant lorsqu’il est inséré dans une URL.

Exemple : depuis une carte de cours, l’interface construit :

```jsx
<Link to={`/teacher/course/${encodeURIComponent(course.id)}`}>
  Gérer le cours
</Link>
```

Pour l’URL `/teacher/course/abc-123`, `useParams()` fournit `courseId === "abc-123"`. La page transmet cette valeur à `useCourseDetails`, qui appelle `GET /api/courses/abc-123`.

Le même écran de détail est réutilisé à plusieurs adresses :

| URL | Contexte |
|---|---|
| `/courses/:courseId` | consultation publique |
| `/learner/course/:courseId` | apprenant |
| `/teacher/course/:courseId` | enseignant |
| `/admin/course/:courseId` | administrateur |

Le rôle et le propriétaire du cours déterminent les actions visibles ; l’URL seule ne donne pas les droits.

### 3.4 Identifiants dans les requêtes

Un identifiant de ressource est placé dans le chemin de l’API ; des options de recherche et de pagination vont plutôt dans la query string :

```text
GET /api/courses/:courseId
GET /api/enrollments/me?page=1&per_page=20
PATCH /api/users/:userId/role
POST /api/courses/modules/:moduleId/lessons
PUT /api/enrollments/:enrollmentId/lessons/:lessonId/progress
```

Les données à créer ou à modifier sont envoyées dans le corps JSON. Par exemple, la progression envoie `{ "isCompleted": true }` dans le corps, tandis que `enrollmentId` et `lessonId` restent dans le chemin.

La pagination des cours emploie `page` et `limit`. Les listes d’inscriptions et plusieurs autres endpoints emploient `page` et `per_page`. Les fonctions API traduisent les options JavaScript vers les noms attendus par l’API.

## 4. Clients HTTP et format des réponses

### 4.1 Deux conventions côté frontend

`src/api/httpClient.js` est surtout utilisé pour le contenu public et la connexion. Son intercepteur retourne directement `response.data.data` : le composant reçoit la donnée utile, sans l’enveloppe HTTP. Les deux clients utilisent `src/api/authRefresh.js` pour renouveler une session lorsqu’une requête portant un jeton Bearer reçoit une réponse 401.

`src/api/authenticatedClient.js` retourne `response.data` au complet. Il conserve donc l’enveloppe et expose une fonction `authConfig(token, signal)` pour ajouter le jeton Bearer et, si fourni, le signal d’annulation.

Le client d’administration de `src/features/admin/adminUsers.api.js` conserve lui aussi l’enveloppe. Les pages qui l’utilisent lisent donc `result.data` et `result.meta`.

### 4.2 Session et jeton

`AuthProvider` initialise son état depuis `auth_session` dans `sessionStorage`, puis met à jour cet état après la connexion. La session contient l’utilisateur et les jetons ; les fonctions API protégées transmettent l’`access_token` dans l’en-tête `Authorization: Bearer ...`.

À la déconnexion, le frontend demande au backend de révoquer le `refresh_token`, puis efface toujours la session locale, même si la requête échoue. Lorsqu’une requête protégée reçoit une réponse 401, `authRefresh.js` envoie le `refresh_token` à `/api/auth/refresh`, sauvegarde les nouveaux jetons et rejoue la requête une seule fois. L’événement de mise à jour de session synchronise ensuite l’état de `AuthProvider`. Si le renouvellement échoue, l’erreur est transmise à la page appelante.

### 4.3 Enveloppe backend

Le helper backend `sendSuccess` produit une réponse de cette forme :

```json
{
  "success": true,
  "data": {},
  "meta": {},
  "request_id": "..."
}
```

`meta` est présent lorsque l’endpoint renvoie des métadonnées, comme la pagination. Les contrôleurs d’inscriptions, par exemple, placent les éléments dans `data` et la pagination dans `meta`.

Exemple simplifié de liste de cours :

```json
{
  "success": true,
  "data": {
    "courses": [],
    "pagination": {
      "page": 1,
      "limit": 6,
      "total": 12,
      "totalPage": 2
    }
  },
  "request_id": "..."
}
```

Les pages ne devraient pas afficher une erreur comme si elle était une liste vide. Les hooks valident la forme des réponses, conservent une erreur exploitable et proposent souvent un bouton « Réessayer ».

### 4.4 Chargement, annulation et nouvelle tentative

Les hooks de chargement suivent généralement quatre états :

1. **Chargement** : afficher une indication pendant la requête.
2. **Erreur** : afficher le message et, si possible, permettre une nouvelle tentative.
3. **Vide** : afficher un message métier quand la requête a réussi sans résultat.
4. **Prêt** : afficher les données.

`useDashboardResource` vérifie l’enveloppe `{ success, data, meta }`, transmet un `AbortSignal` et expose `retry`. Les hooks spécialisés comme `usePublishedCourses` et `useCourseDetails` font leur propre validation adaptée à leur format de résultat. L’annulation évite qu’une ancienne requête, devenue inutile après un changement de page ou de filtre, mette à jour l’écran.

## 5. Pages publiques

### Accueil — `/`

`HomePage` compose le bandeau, la section catalogue, les étapes d’apprentissage et la section visio. Les cours viennent de `usePublishedCourses`; les enseignants servant au filtre viennent de `usePublishedCourseTeachers`. Les filtres et la pagination modifient l’état React puis relancent le chargement. Les cartes et contrôles sont assemblés notamment dans `CourseSection`.

### Catalogue — `/catalogue` et `/learner/catalogue`

`CourseCatalogPage` réutilise les mêmes hooks de cours publiés. Il demande une page de résultats, applique la recherche et le filtre enseignant, puis affiche chaque cours dans `CourseListItem`. La page est initialisée à 1 et son hook utilise une limite de 6 cours par page. La pagination est affichée sous la liste.

### Détail — `/courses/:courseId`

`CourseDetailsPage` lit `courseId`, puis `useCourseDetails` demande le cours à l’API. Elle affiche le titre, la description, l’enseignant, l’image et le programme. Une URL de vidéo reconnue comme fichier MP4/WebM/OGG est rendue avec `<video>` ; YouTube et Vimeo sont intégrés dans une iframe ; une autre URL est proposée comme lien externe.

Le backend distingue les informations consultables publiquement du contenu complet des leçons. Le contenu complet est fourni selon l’identité et les droits : administrateur, enseignant propriétaire ou apprenant inscrit, avec les conditions de vérification de compte prévues par le serveur.

### Connexion et inscription — `/login`, `/register`

Les deux routes rendent `LoginPage`. La connexion appelle `POST /api/auth/login` via `auth.api.js`; `AuthProvider` enregistre ensuite la session. L’inscription envoie `name`, `email`, `password` et `password_confirmation` à `POST /api/auth/register`. La page vérifie d’abord que les deux mots de passe correspondent, puis affiche les erreurs renvoyées par le serveur ou son message de succès.

Le backend crée toujours un compte apprenant et envoie un lien de vérification à `/verify-email?token=...`. `EmailVerificationPage` lit le jeton dans la query string et appelle `POST /api/auth/email/verify`. Après la création, le frontend révoque le jeton de session temporaire fourni par l’API ; l’utilisateur vérifie son adresse puis se connecte normalement. Si l’utilisateur est déjà connecté, `LoginPage` le redirige actuellement vers `/`.

### Démos — `/labs/:slug`

`Serve` recherche le slug dans `src/labs/Catalogue` et affiche le composant de démonstration associé. Ce parcours provient du catalogue local de démos, pas des données des cours servis par l’API.

## 6. Espace apprenant

### Tableau de bord — `/dashboard`

Pour un apprenant, `DashboardPage` rend `LearnerDashboard`.

- `usePublishedCourses({ page: 1, limit: 1 })` récupère le total des cours publiés à découvrir.
- `useLearnerDashboardData` demande jusqu’à cinq inscriptions récentes via `/api/enrollments/me`, puis récupère la progression des trois premières.
- La moyenne affichée est calculée côté frontend à partir de ces progressions.
- Les trois inscriptions retenues alimentent la liste « Mes cours actifs ».

Les sections de visio affichent explicitement l’indisponibilité des données, au lieu de présenter des rendez-vous fictifs.

### Mes cours inscrits — `/learner/courses`

`LearnerCoursesPage` demande `/api/enrollments/me` par pages de 20. Elle affiche les cours inscrits et permet de quitter un cours. L’action utilise l’identifiant de l’inscription, et non l’identifiant du cours :

```text
DELETE /api/enrollments/:enrollmentId
```

### Ma progression — `/learner/progress`

Cette page reprend les inscriptions paginées, puis demande la progression de chacune :

```text
GET /api/enrollments/:enrollmentId/progress
```

Le serveur renvoie le nombre de leçons terminées, le nombre total de leçons et un pourcentage. La page affiche ces champs sous forme de texte et de barre de progression.

### Détail d’un cours inscrit

Sur `/learner/course/:courseId`, `CourseDetailsPage` recherche l’inscription correspondant au cours, puis charge sa progression. L’apprenant peut s’inscrire, se désinscrire et marquer une leçon comme terminée ou à faire.

Le changement de progression envoie :

```text
PUT /api/enrollments/:enrollmentId/lessons/:lessonId/progress
Corps JSON : { "isCompleted": true }
```

Le backend vérifie que l’inscription appartient à l’apprenant et que la leçon appartient au cours associé à cette inscription. Le pourcentage de progression est recalculé à partir du nombre total de leçons du cours.

## 7. Espace enseignant

### Tableau de bord et liste de cours

`TeacherDashboard` et `TeacherCoursesPage` utilisent `useTeacherDashboardData`. La liste appelle `GET /api/courses` avec `scope=mine`, une page de 20 résultats et le jeton de l’enseignant. Le backend associe cette portée à l’utilisateur connecté ; le frontend ne décide pas seul quels cours lui appartiennent.

Le tableau de bord demande aussi la progression par cours. Il additionne les inscriptions des cours présents dans la page affichée et calcule une moyenne des progressions chargées. Le hook demande jusqu’à 100 inscriptions de progression par cours pour ce calcul ; le total des inscriptions vient des métadonnées de pagination.

### Création d’un cours — `/teacher/courses/new`

`TeacherCourseCreatePage` envoie le titre, la description et l’URL d’illustration à `POST /api/courses`. Le cours est créé en brouillon. Une fois la réponse vérifiée, `useNavigate()` ouvre :

```text
/teacher/course/<id-du-cours>
```

### Modification du cours et gestion des leçons

Le détail de cours rend `CourseEditor` pour l’administrateur ou pour l’enseignant propriétaire. Le lien « Accéder à la gestion des modules et leçons » mène à la section `#course-editor-curriculum`.

Dans ce composant partagé :

- l’enseignant peut modifier les informations de son cours, gérer les états de publication autorisés et choisir un module appartenant à ce cours ;
- l’administrateur peut en plus créer, renommer et supprimer les modules de ce cours ;
- les leçons se gèrent à l’intérieur du module sélectionné ;
- le contenu écrit est obligatoire, la vidéo est facultative ;
- l’enseignant peut ajouter, modifier ou supprimer les vidéos d’une leçon.

Les principales requêtes de programme sont :

| Action | Requête |
|---|---|
| Créer un module (administrateur) | `POST /api/courses/:courseId/modules` |
| Modifier / supprimer un module (administrateur) | `PATCH` ou `DELETE /api/courses/modules/:moduleId` |
| Ajouter une leçon au module | `POST /api/courses/modules/:moduleId/lessons` |
| Modifier / supprimer une leçon | `PATCH` ou `DELETE /api/courses/lessons/:lessonId` |
| Ajouter une vidéo à une leçon | `POST /api/courses/lessons/:lessonId/videos` |
| Modifier / supprimer une vidéo | `PATCH` ou `DELETE /api/courses/lessons/:lessonId/videos/:videoId` |

Pour les opérations de leçon, `LessonService` retrouve le chemin leçon → module → cours et vérifie que l’utilisateur est administrateur ou enseignant propriétaire du cours. Les contrôles existent donc aussi côté serveur.

## 8. Espace administrateur

### Tableau de bord — `/dashboard`

`AdminDashboard` utilise `useAdminDashboardData`. Ce hook lance en parallèle quatre requêtes avec `Promise.all` : une pour le total d’utilisateurs, une pour le total de cours tous statuts, une pour le total d’inscriptions et une pour les cinq activités récentes. Les totaux proviennent des métadonnées de pagination, sans charger toutes les lignes.

### Utilisateurs — `/admin/users`

`AdminUsersPage` demande `/api/users` avec une page de 20, une recherche éventuelle et des filtres de rôle/statut. Elle affiche les utilisateurs, leur rôle et leur état. Les actions disponibles incluent la promotion d’un apprenant en enseignant et la suspension/réactivation d’un compte. La page empêche également de suspendre le compte administrateur actuellement connecté.

Les identifiants sont envoyés dans le chemin :

```text
PATCH /api/users/:userId/role
PATCH /api/users/:userId/active
```

### Cours et modules — `/admin/courses` et `/admin/course/:courseId`

`AdminCoursesPage` charge les cours avec `scope=all`, la recherche, le statut et la pagination. Elle propose publier, dépublier, archiver ou réactiver un cours. Le lien vers le détail utilise l’ID du cours.

Dans le détail, l’administrateur utilise le même `CourseEditor`, mais son mode lui permet de définir les modules du cours et de gérer leur programme. Le backend limite les routes de création, modification et suppression des modules au rôle administrateur.

### Inscriptions — `/admin/enrollments`

`AdminEnrollmentsPage` charge `/api/enrollments` par pages de 20 et permet de retirer une inscription. Ici encore, le bouton envoie l’ID de l’inscription à `DELETE /api/enrollments/:enrollmentId`.

### Journal d’activité — `/admin/activity`

`AdminActivityPage` demande `/api/admin/activity` avec pagination et recherche. Elle affiche le type d’événement, son résultat, sa date et, si disponible, l’identifiant utilisateur.

## 9. Architecture backend et autorisations

`backend-socle-auth-node-master/src/app.ts` installe d’abord les middlewares communs : identifiant de requête, journalisation, en-têtes de sécurité, CORS, lecture JSON et limitation de débit. Il monte ensuite les routeurs, notamment :

| Préfixe | Responsabilité |
|---|---|
| `/api/auth` | connexion, inscription backend, session et profil |
| `/api/users` | annuaire et actions d’administration |
| `/api/courses` | cours, modules, leçons, vidéos et progression par cours |
| `/api/enrollments` | inscriptions et progression des apprenants |
| `/api/admin` | journal d’activité administrateur |

Une route peut appliquer plusieurs vérifications avant son contrôleur :

1. **Authentification** : lire le jeton Bearer et vérifier la session active.
2. **Vérification de l’adresse e-mail** : exigée sur les opérations métier protégées.
3. **Autorisation par rôle** : par exemple `authorize('admin')`.
4. **Validation** : analyser les paramètres, query strings ou corps avec le schéma de la route.
5. **Service métier** : contrôler notamment la propriété du cours ou de l’inscription.

Le middleware de validation place les données validées dans `request.validated`. Les contrôleurs utilisent ces valeurs plutôt que de traiter directement des paramètres non validés. Les erreurs passent par le middleware central `errorHandler`.

Exemple important : un enseignant peut accéder à l’éditeur de son cours dans l’interface, mais le backend vérifie que le cours lui appartient avant de modifier une leçon. Pour les modules, le rôle administrateur est requis aussi bien par le routeur que par `ModuleService`.

## 10. Parcours complet : de l’ID du cours à une leçon terminée

Prenons un cours dont l’identifiant est `c-42`.

1. La carte construit `/learner/course/c-42` en encodant l’identifiant.
2. `Router.jsx` rend `CourseDetailsPage`.
3. `useParams()` fournit `courseId = "c-42"`.
4. `useCourseDetails` appelle `GET /api/courses/c-42`, avec le jeton si l’utilisateur est connecté.
5. Pour vérifier l’inscription, la page demande `/api/enrollments/me` avec `course_id=c-42`.
6. La réponse contient l’inscription, dont l’identifiant peut être différent, par exemple `e-73`.
7. La page demande `/api/enrollments/e-73/progress`.
8. Quand l’apprenant termine la leçon `l-9`, le frontend envoie `PUT /api/enrollments/e-73/lessons/l-9/progress` avec `{ "isCompleted": true }`.
9. Le serveur vérifie la propriété de l’inscription et l’appartenance de la leçon au cours, puis enregistre la progression.
10. Le frontend met à jour son état local pour refléter immédiatement le résultat. Une nouvelle lecture du serveur reste possible via le mécanisme de rechargement du hook.

Ce parcours montre pourquoi les trois IDs ne sont pas interchangeables :

- `c-42` identifie le cours ;
- `e-73` identifie l’inscription de l’apprenant à ce cours ;
- `l-9` identifie la leçon à marquer comme terminée.

## 11. Pages qui ne sont pas encore reliées à des données métier

Dans `Router.jsx`, plusieurs chemins affichent `FeaturePendingPage` :

- `/learner/visio`
- `/teacher/visios`
- `/teacher/live`
- `/admin/visios`
- `/admin/settings`

Cette page indique que la fonction utilise encore une ancienne démonstration et qu’aucun endpoint correspondant n’est relié aux services React. Il faut donc considérer ces écrans comme non connectés aux données métier, et non comme des tableaux de bord vides dont les données seraient simplement cachées. Le flux d’inscription et la vérification d’adresse e-mail, eux, sont reliés aux endpoints backend.

## 12. Carte des fichiers à consulter

### Frontend

| Sujet | Fichiers |
|---|---|
| Démarrage et routes | `src/main.jsx`, `src/routes/Router.jsx` |
| Protection et layout | `src/routes/ProtectedRoute.jsx`, `src/layouts/AuthenticatedLayout.jsx`, `src/layouts/roleNavigation.js` |
| Session, connexion et inscription | `src/features/auth/AuthProvider.jsx`, `src/features/auth/auth.api.js`, `src/features/auth/components/RegisterForm.jsx`, `src/features/auth/pages/EmailVerificationPage.jsx`, `src/api/httpClient.js` |
| Client protégé, renouvellement et erreurs | `src/api/authenticatedClient.js`, `src/api/authRefresh.js`, `src/api/apiError.js` |
| Données partagées du dashboard | `src/features/dashboard/dashboard.api.js`, `src/features/dashboard/useDashboardResource.js` |
| Catalogue et détail | `src/features/courses/usePublishedCourses.js`, `src/features/courses/useCourseDetails.js`, `src/features/courses/pages/CourseDetailsPage.jsx` |
| Gestion du programme | `src/features/courses/components/CourseEditor.jsx` |
| Pages apprenant | `src/features/learner/pages/LearnerDashboard.jsx`, `src/features/learner/pages/LearnerStudyPages.jsx` |
| Pages enseignant | `src/features/teacher/pages/TeacherDashboard.jsx`, `src/features/teacher/pages/TeacherCoursesPage.jsx`, `src/features/teacher/pages/TeacherCourseCreatePage.jsx` |
| Pages administrateur | `src/features/admin/pages/AdminDashboard.jsx`, `src/features/admin/pages/AdminUsersPage.jsx`, `src/features/admin/pages/AdminDataPages.jsx` |

### Backend

| Sujet | Fichiers |
|---|---|
| Montage Express et associations ORM | `src/app.ts`, `src/database/models.ts` |
| Réponses et validation | `src/shared/api-response.ts`, `src/middlewares/validate.ts` |
| Authentification et rôles | `src/middlewares/authenticate.ts` |
| Routes et contrôleur des cours | `src/modules/courses/course.routes.ts`, `src/modules/courses/course.controller.ts` |
| Règles des cours et modules | `src/modules/courses/course.service.ts`, `src/modules/courses/module/module.service.ts` |
| Règles des leçons et vidéos | `src/modules/courses/lesson/lesson.service.ts` |
| Inscriptions et progression | `src/modules/enrollments/enrollment.routes.ts`, `src/modules/enrollments/enrollment.controller.ts`, `src/modules/enrollments/enrollment.service.ts` |
| Comptes et journal d’activité | `src/modules/users/user.routes.ts`, `src/modules/admin/admin.routes.ts` |

