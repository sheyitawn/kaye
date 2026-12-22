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

## Sync between devices

Sync uses [Dexie Cloud](https://dexie.org/cloud/). It's off until the build has a database URL:

1. `npx dexie-cloud create` (once): it asks for your email and a code, then writes
   `dexie-cloud.json` and `dexie-cloud.key`. Neither goes in git; the `.key` file is the secret.
2. `npx dexie-cloud whitelist https://sheyitawn.github.io` and `npx dexie-cloud whitelist http://localhost:5173`
3. Put the URL from `dexie-cloud.json` in `.env.production` and `.env.development` as
   `VITE_DEXIE_CLOUD_URL=https://….dexie.cloud` (it isn't secret: it ships in the app).

Then Settings has a Sync card: sign in with the same email on each device (a code by email, no
password). The free plan has 3 production seats; new accounts start on a 30-day trial, so make
your account a production user in Dexie Cloud to keep syncing.

## Sounds

Card flips, slides, taps and the chest are CC0 recordings by [Kenney](https://www.kenney.nl) (see `public/sounds/CREDITS.txt`). The chimes for right and wrong answers, goals, quests, streaks and finished lessons are synthesised in `src/ui/sound.ts`. Settings > Appearance turns them off.

## Content

Modules live in `content/` as JSON and are checked on load and by `npm run validate`.
