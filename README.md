# ricky16x.github.io

Interactive systems-engineering portfolio for **Rounak Dey**, built with **React 19, TypeScript, Tailwind CSS v4, and Vite**, and deployed via **GitHub Actions** to GitHub Pages.

## Features

- **Multi-page hash routing** (`#/`, `#/projects`, `#/projects/<id>`, `#/experience`, `#/about`, plus a `404` route for unknown paths) with dynamic `document.title` and focus management.
- **In-browser systems simulations** (`src/lib/engines.ts` + `src/components/Playgrounds.tsx`):
  - **TICKR**: Multi-level `int64`-cents limit order matching engine with WebCrypto `SHA-256` event hashes.
  - **Deferra**: Integer-paise EMI & double-entry ledger schedule calculator with guaranteed zero drift.
  - **Verdis-Go**: `Map`-backed RESP command parser & 16-shard router with strict Redis arity checks and UTF-8 byte lengths.
  - **CipherChat**: Real WebCrypto `HKDF-SHA256` → `AES-256-GCM` AEAD frame inspector.
- **Interactive Shell & Command Palette** (`Ctrl/Cmd+K`): Windowed terminal with close/minimize/maximize controls, multi-token `Tab` autocomplete, command history, and focus trapping.
- **Four real themes**: `Obsidian` (cyan), `Midnight` (emerald), `Aurora` (violet), and `Paper` (light), with `prefers-color-scheme` auto-detection and safe `localStorage` persistence.
- **Self-hosted fonts**: Bundled `@fontsource/inter`, `@fontsource/space-grotesk`, and `@fontsource/jetbrains-mono` with zero render-blocking external font requests.

## Project Structure

```text
.
├── .github/workflows/deploy.yml   # CI: typecheck, lint, test, build & deploy to Pages
├── public/assets/                 # Favicon and RounakDeyResume.pdf
├── src/
│   ├── components/                # React UI pages, modals, and simulations
│   ├── data/portfolio.ts          # Single source of truth for profile, projects, skills
│   ├── lib/                       # Pure simulation engines, WebCrypto, routing & Vitest specs
│   ├── App.tsx
│   ├── index.css
│   ├── index.html
│   └── main.tsx
├── 404.html
├── eslint.config.js
├── package.json
└── vite.config.ts
```

## Development & Verification

```bash
npm install
npm run dev        # Start Vite dev server
npm run typecheck  # Run tsc --noEmit
npm run lint       # Run ESLint
npm test           # Run Vitest unit tests
npm run build      # Build production bundle into dist/
```

## Deployment

Pushes to `main` trigger [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which runs `typecheck`, `lint`, `test`, and `build`, copies `404.html` into `dist/`, and deploys `dist/` to GitHub Pages. (In repository settings, ensure **Settings → Pages → Source** is set to **GitHub Actions**.)

## License

MIT — see [LICENSE](LICENSE).
