# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Lives LMS

Le backend se trouve dans `/home/ousmane/Téléchargements/backend-socle-auth-node-master`. Les deux migrations Live LMS créent les activités, les réponses, les invités, la salle d’attente, les demandes de partage d’écran et les événements d’engagement. Le serveur LiveKit local est défini dans `docker-compose.livekit.yml` du backend.

### Démarrage en développement

1. Dans le backend, lancer LiveKit avec `docker compose -f docker-compose.livekit.yml up -d` (port WebSocket `ws://localhost:7880`).
2. Vérifier que le `.env` backend pointe vers la base locale et que `FRONTEND_URL` correspond à l’URL Vite, généralement `http://localhost:5173`. En développement, LiveKit utilise les clés locales `devkey` / `secret`; configurez `LIVEKIT_URL`, `LIVEKIT_API_KEY` et `LIVEKIT_API_SECRET` en production.
3. Démarrer le backend avec `npm run dev` (port API par défaut `3000`).
4. Dans ce projet frontend, lancer `npm run dev` puis se connecter avec un compte enseignant, apprenant ou administrateur.

### Parcours

- Enseignant : ouvrir **Lives**, planifier une session, démarrer la salle, puis ouvrir **Gérer le live**. Les liens invités sont fournis dans la fiche de session. L’enseignant ouvre et ferme les activités, puis révèle les corrections et consulte les statistiques.
- Apprenant inscrit : ouvrir **Lives accessibles** et rejoindre une session en direct. Le lien apprenant invité peut également être transmis à un apprenant non inscrit.
- Visiteur externe : ouvrir le lien visiteur, renseigner son nom et son adresse e-mail, puis attendre l’admission de l’enseignant.
- Dans la salle, micro et caméra sont désactivés au départ. Les participants peuvent lever la main et réagir; le partage d’écran d’un participant requiert l’accord de l’enseignant.

Le jeton média LiveKit a une durée de validité de dix minutes pour l’admission à la salle; une reconnexion demande un nouveau jeton. Les visiteurs reçoivent un ticket d’admission à usage unique et un jeton API limité à leur session. La configuration de production doit utiliser un domaine HTTPS/WSS et les ports média LiveKit requis par le réseau; un serveur local de développement n’est pas destiné à l’exposition publique.
