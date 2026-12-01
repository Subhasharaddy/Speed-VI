# Turbo Drift — run locally, publish, install

## What this project actually is (checked in the source)
- Frontend + server: React + TanStack Start (Vite, Nitro). Build target defaults to Cloudflare Workers.
- Backend/database: hosted Lovable Cloud (Supabase). Login, racer IDs and `race_results` already live
  online and persist. There is NO localhost backend and NO hardcoded localhost URL to remove.
- Multiplayer: not implemented. Rivals are AI cars. No WebSocket server exists.

## Environment variables (public, safe in the browser)
| Name | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Backend URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public (publishable) key |
| `VITE_SUPABASE_PROJECT_ID` | Project id |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_ID` | Same values, used server-side |

All six are already in `.env`. Never add a service-role key or database password to this project or GitHub.
If you move to your own Supabase project, replace these values and re-run the SQL in `drizzle/migrations/`.

## Run locally (VS Code terminal, PowerShell)
```powershell
cd turbo-drift-game
npm install
npm run dev          # open the printed URL, usually http://localhost:8080
npm run build; npm run preview   # production build (service worker only runs here)
npm run test
```

## Publish to a public HTTPS URL
Easiest, matches how the project was made: open the project in Lovable and press **Publish**.
You get an `https://<name>.lovable.app` link; share it with friends. Same database, no env setup.

Alternative (Cloudflare Workers, free tier) — NOT tested here:
1. Push the project to a private GitHub repo (`.env` holds only public keys, but you may prefer to
   remove it from git and set the six variables in the host's dashboard instead).
2. Cloudflare dashboard → Workers & Pages → Create → connect the repo.
3. Build command `npm run build`; add the six variables above as build + runtime variables.
4. Deploy. Check the output folder Nitro produces and follow Cloudflare's prompts if it asks for a wrangler config.
In the Supabase/Lovable auth settings, add your final site URL to the allowed redirect URLs.

## Install the app
- Android (Chrome): open the HTTPS link → tap **Install app** (bottom-right) or ⋮ → Add to Home screen.
- Desktop (Chrome/Edge): install icon in the address bar, or the **Install app** button.
- iPhone/iPad (Safari): Share → Add to Home Screen.
PWA install requires HTTPS (localhost is exempt) and the production build.

## PWA files added
`public/manifest.webmanifest`, `public/sw.js`, `public/offline.html`, `public/icon-*.png`,
`public/apple-touch-icon.png`, `src/components/PwaManager.tsx`; head tags in `src/routes/__root.tsx`.
The service worker caches only static files and never touches accounts or saved data.
Updates: change `VERSION` in `public/sw.js`; players see a "Reload" prompt.
