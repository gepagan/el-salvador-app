# El Salvador '27 App — Project Rules

- **Scope:** Mobile-first Native iOS Bento + Frosted Glass PWA for Guy's Jan 5–19, 2027 El Salvador road trip.
- **Folder Map:**
  - `src/` — React + TypeScript + Framer Motion PWA source.
  - `public/icons/` — Custom obsidian volcano PWA & iOS home-screen icons.
  - `raw_data/` — Stage 1 research notes, QA logs, and archived V4 HTML reference.
  - `dist/` — Built production PWA bundle (gitignored, deployable to GitHub Pages).
- **Verification Commands:**
  - Typecheck & production PWA build: `npm run build`
  - Local mobile preview: `npm run preview -- --port 4174 --host 127.0.0.1`
- **Hard Guardrails:** Never ship dev-only `break-ui` toggles in `dist/`; keep offline precaching intact (`dist/sw.js` + `dist/manifest.webmanifest`).
