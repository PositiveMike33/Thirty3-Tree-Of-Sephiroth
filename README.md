# THIRTY3 — Tree of Sephiroth (Live Ascension Room)

Plateforme interactive d'exploration kabbalistique, de psychologie alchimique et de suivi initiatique fondée sur l'Arbre de Vie (10 Sephiroth + Da'at), les 22 Sentiers, le Miroir des Kliphoth, les fréquences binaurales (33 Hz → 963 Hz) et le scellement cryptographique SHA-256.

## Fonctionnalités principales

- **Arbre des Sephiroth interactif** : suivi des 11 sphères, équilibre des 3 Piliers (Rigueur, Équilibre, Miséricorde), déverrouillage de Da'at et illumination dynamique des 22 Sentiers.
- **Studio de Sigils & Audio Binaural** : générateur géométrique à 9 points et moteur audio binaural stéréo calibré par sphère (`33 Hz` Malkuth à `963 Hz` Kether).
- **Registre SHA-256 & Export Obsidian** : chaînage cryptographique vérifiable des activations, journal PaRDeS et export Markdown / JSON scellé.
- **Oracle Kabbalistique IA** : endpoint Express `/api/oracle` connecté au SDK `@google/genai` (optionnel via `GEMINI_API_KEY`).

## Pile technique

- **Frontend** : React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Backend** : Express 4 exécuté via `tsx` (`server.ts`), `@google/genai`
- **Tests** : `node:test` exécuté via `tsx --test`

## Prérequis

- Node.js `>= 22`
- npm `>= 10`

## Installation et démarrage

```bash
npm install
cp .env.example .env
# Optionnel : renseigner GEMINI_API_KEY dans .env pour activer /api/oracle
```

### Développement

```bash
npm run dev
```

Le serveur démarre en mode middleware Vite sur `http://localhost:3000` (configurable via `PORT`).

### Production

```bash
npm run build
npm start
```

## Scripts disponibles

| Script | Description |
| :--- | :--- |
| `npm run dev` | Démarre Express + Vite en mode développement (`tsx server.ts`) |
| `npm run build` | Compile le bundle frontend dans `dist/` |
| `npm start` | Lance le serveur en mode production (`NODE_ENV=production tsx server.ts`) |
| `npm run preview` | Prévisualise le build statique Vite |
| `npm run lint` | Vérifie le typage TypeScript (`tsc --noEmit`) |
| `npm test` | Exécute la suite de tests unitaires (`src/core/engine.test.ts`) |
| `npm run clean` | Supprime le dossier `dist/` |

## Variables d'environnement

Voir [`.env.example`](.env.example) :

- `GEMINI_API_KEY` *(optionnel)* : clé API Gemini utilisée par `POST /api/oracle`.
- `APP_URL` *(optionnel)* : URL publique de l'application.
- `PORT` *(optionnel, défaut `3000`)* : port d'écoute du serveur Express.
