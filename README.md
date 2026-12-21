# Kàyé

A retention-first learning app: retrieval practice, spacing and review first. It works offline and installs to your phone's home screen. Progress is stored only on the device (export a backup from Settings).

## Run it

```
npm install
npm run dev      # http://localhost:5173
npm test         # scheduler, queue, streaks, answer checking, content
npm run build    # production build in dist/
```

## On your phone

Every push to `main` builds the app, runs the tests and publishes it with GitHub Pages (see `.github/workflows/deploy.yml`).

- **iPhone (Safari):** open the site, tap Share, then **Add to Home Screen**.
- **Android (Chrome):** open the site, tap the ⋮ menu, then **Install app** (or **Add to Home screen**).

## Content

Modules live in `content/` as JSON and are checked on load and by `npm run validate`.
