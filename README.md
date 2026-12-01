# Turbo Drift — anime racing game

A 3D vehicle racing game that runs in the browser on desktop and mobile.
Built with React, TanStack Start, Three.js (react-three-fiber), Tailwind CSS and Lovable Cloud (auth + database).

## What's inside

| Path | What it does |
| --- | --- |
| `src/routes/index.tsx` | Login / sign-up screen (racer ID + password) |
| `src/routes/garage.tsx` | Dashboard: pick map, difficulty, car colour, load your own background song |
| `src/routes/race.tsx` | Race screen: HUD, pause, results, touch controls |
| `src/components/game/` | 3D car model and the race scene (track, scenery, rivals, camera) |
| `src/lib/game/physics.ts` | Car handling rules (acceleration, braking, grip, nitro, off-road) |
| `src/lib/game/maps.ts` | The 5 maps and the 4 difficulty levels |
| `src/lib/game/track.ts` | Builds the closed-loop road from each map's control points |
| `src/lib/game/input.ts` | Keyboard, on-screen touch buttons and phone tilt |
| `src/lib/game/engineSound.ts` | Engine sound |
| `src/lib/music.ts` | Your background song: playback, volume, on/off |
| `src/lib/auth.ts` | Racer ID sign-in (ID is mapped to an internal email) |
| `src/integrations/supabase/` | Auto-generated backend client — do not hand-edit |
| `drizzle/` | Database schema and migrations |
| `supabase/config.toml` | Backend configuration |

## Maps

Sakura Pass · Red Canyon · Frost Peak · Magma Ring · Moonlit Coast

## Difficulties

Rookie (2 laps, 3 rivals) · Pro (3 laps, 4 rivals) · Expert (3 laps, 5 rivals) · Legend (4 laps, 6 rivals)

## Controls

**Keyboard:** `W` / `↑` gas · `S` / `↓` brake & reverse · `A` `D` or `←` `→` steer · `Space` nitro · `Esc` pause

**Phone:** on-screen gas / brake / steer / nitro buttons, plus a **Tilt** button to steer by leaning the phone.

## Run it locally

You need Node.js 20+ (or Bun).

```sh
npm install     # or: bun install
npm run dev     # or: bun run dev
```

Then open the printed local URL (usually http://localhost:8080).

Other commands:

```sh
npm run build     # production build
npm run preview   # serve the production build
npm run test      # run the game-rule tests
npm run lint      # code checks
```

## Backend

The `.env` file points the app at its hosted backend (URL + publishable key), so
sign-in, stats and best times work straight away. If you move the project to
your own backend, replace the values in `.env` with your own project's URL and
publishable key, then re-run the migrations in `drizzle/`.

Publishable keys are safe to ship in a web app — they are not secret. Never put
a service-role key or a database password in this project.

## Notes

- `src/routeTree.gen.ts` and `src/integrations/supabase/*` are generated — leave them alone.
- Your own song file is not in this archive: it is picked from your device at runtime in the garage.
