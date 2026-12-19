# Kike Photobooth: Frontend

React 19 + TypeScript + Vite. Animasyon gamit ang GSAP.

## Mga command

```bash
npm install
npm run dev        # dev server sa http://localhost:5173 (ipoproxy ang /api sa backend port 3000)
npm run build      # typecheck + production build
npm run typecheck  # typecheck lang
npm run lint       # oxlint
```

## Environment

Gumawa ng `frontend/.env.local`:

```
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
```

Ang `.env.local` ay naka-ignore sa git.

## Istruktura

```
src/
  app/          App shell, routing, transition
  components/   Mga shared na component (home, layout)
  features/     Mga feature module (auth)
  lib/          API helper
  pages/        Mga page (home, login, gallery, privacy, contact)
  styles/       Global CSS
```

Ang dokumentasyon ng proyekto ay nasa `../docs/`. Nakalista doon ang mga phase at ang kasalukuyang status.
