# Kofi Agyekum’s Portfolio

A single-page portfolio built with React, TypeScript, Vite, Sass, and GSAP. It includes project details, a Firestore-backed blog with comments and reactions, and blog search.

## Run locally

Use Node.js 20 or later and npm. From the repository root in PowerShell:

```powershell
npm ci
Copy-Item .env.example .env
```

Fill in the `VITE_FIREBASE_*` values in `.env` from your Firebase web app configuration. The app initializes Firestore on startup, so set these values before running the frontend. Use a development Firebase project to exercise blog writes. See the [Firestore guide](FIRESTORE_RULES.md) for the collections and access requirements.

```powershell
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173`.

## Common commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Run TypeScript checks and build the site into `dist/`. |
| `npm run preview` | Preview the built frontend locally. |
| `npm run lint` | Run ESLint across the TypeScript source. |

## Chat with Kofi

The site includes an in-browser assistant that answers questions about Kofi from a local knowledge base. It uses a self-hosted sentence-embedding model and runs in a Web Worker, with no backend or API keys. See [docs/CHATBOT.md](docs/CHATBOT.md) for how it works, how to update its knowledge base, and how to tune it.

## Maintain and deploy

See the [project structure](PROJECT_STRUCTURE.md) for the active content files, components, and animation hooks.

Set the `VITE_FIREBASE_*` values in the build environment when deploying. Vite embeds `VITE_*` values in the browser bundle.

The Docker image serves the static build from `dist/`. The Docker Compose environment applies at container runtime, so passing `VITE_*` values there does not configure the build.
