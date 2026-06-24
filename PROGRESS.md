# Progress

Full phase plan laid out up front, per CLAUDE.md conventions. Check items
off and commit this file in the same commit as the step it describes.
A fresh session should be able to read this + `git log` and know exactly
what's done and what's next.

## Phase 1 — Scaffold + deploy pipeline

- [x] 1.1 `npm create vite@latest . -- --template react` (plain JS)
- [x] 1.2 Install Tailwind v4 (`tailwindcss`, `@tailwindcss/vite`), Leaflet,
      `react-leaflet`; wire `@tailwindcss/vite` into `vite.config.js`;
      `@import "tailwindcss";` in `src/index.css`
- [x] 1.3 Strip Vite/React template boilerplate (counter demo, default
      assets, template CSS)
- [x] 1.4 Write root docs: CLAUDE.md, SPEC.md, PROGRESS.md (this commit)
- [x] 1.5 `src/constants.js` with `WHISTLER_LAT/LON`, `RADIUS_KM`,
      `WINDOW_MIN`
- [x] 1.6 `components/Map.jsx`: Leaflet map centered on Whistler with one
      static marker; mounted from `App.jsx`. Confirms Leaflet + Tailwind +
      Vite all render together. Verified via headless Chromium screenshot:
      header, layout, and the Whistler marker render correctly. OSM tile
      images themselves couldn't be verified from this sandbox — the
      egress policy here blocks `tile.openstreetmap.org` (403 at the
      proxy), which is a sandbox restriction, not an app issue; tiles are
      a public unauthenticated service and will load normally on Vercel.
- [x] 1.7 `vercel.json` pinning build command/output dir/framework; commit
- [ ] 1.8 Push branch, deploy to Vercel, confirm the live URL actually
      renders the map — pipeline confirmed end to end (needs a Vercel
      account/project linked to this repo — see note below)

## Phase 2 — Connect + decode the live feed

- [x] 2.1 `lib/geo.js`: `haversineKm`
- [x] 2.2 `lib/blitzortung.js`: raw WebSocket connect/failover across
      `ws{1,5,6,7}.blitzortung.org:3000`, subscribe handshake, JSON parse
      with malformed-message guard
- [x] 2.3 `hooks/useLightningFeed.js`: React hook around `lib/blitzortung.js`
      exposing `{ strikes, connectionState, lastMessageAt }`; strikes
      normalized + distance-from-Whistler computed + pruned to retention
      window
- [x] 2.4 Wire the hook into `App.jsx`, plot strike markers on the map
      color-coded by age (also added the static `RADIUS_KM` circle around
      Whistler). Verified in headless Chromium: builds clean, no console
      errors, renders the circle/marker, and the connection state
      correctly surfaces `"error"` — confirmed this sandbox's egress
      policy cannot reach `wss://ws*.blitzortung.org:3000` at all (CONNECT
      tunnels but the upstream TLS handshake fails), so the failover/error
      state logic was exercised for real, just not a successful strike
      payload. **Still needs a real browser session (outside this
      sandbox) to confirm live strikes actually plot and color-fade
      correctly** — flagging this rather than claiming full verification.

## Phase 3 — Gondola restart countdown (headline feature)

- [x] 3.1 `hooks/useGondolaStatus.js`: derive `clear` / `held` /
      `restart-ready` + `remainingMs` from strikes, per the rule in
      CLAUDE.md/SPEC.md, ticking on a 1s interval (via `useNow`)
- [x] 3.2 `components/GondolaCountdown.jsx`: big central MM:SS display +
      the three status copy variants; mounted prominently in `App.jsx`
- [x] 3.3 Manual check in browser: temporarily seeded fake in-radius
      strikes (via a throwaway `?debug=held|restart-ready` branch in
      `useLightningFeed`, reverted before committing — not in the repo)
      and screenshotted all three states with headless Chromium: `clear`,
      `held` ticking 18:59 down, and the `restart-ready` banner. All
      rendered with zero console errors. Real live-strike behavior still
      needs confirming against the actual feed in a real browser, since
      this sandbox can't reach Blitzortung's servers (see Phase 2 note).

## Phase 4 — Connection & data-age integrity

- [ ] 4.1 `components/ConnectionBadge.jsx`: shows connecting / open /
      closed / error, and data age (time since `lastMessageAt`)
- [ ] 4.2 Wire the connection × gondola UI matrix from SPEC.md — dead
      socket visibly distinct from clear sky, "connected but stale data"
      as its own state
- [ ] 4.3 Manual check: kill network/devtools-offline, confirm the UI
      reads as "unknown," not "clear"
- [ ] 4.4 Final pass: README update, re-deploy, confirm live

## Notes for resuming cold

- Repo had zero commits when this project started; there is no prior
  "usual structure" to mirror from this repo's own history — structure
  follows CLAUDE.md/SPEC.md as written.
- The WebSocket endpoint/protocol in SPEC.md was confirmed against a real
  maintained client library, not guessed — see SPEC.md's "Source of truth"
  note before changing it.
- This environment cannot open real WebSocket connections (HTTPS-only
  egress through a proxy), so the live feed has not been empirically
  tested end-to-end from here. Phase 2/3/4 manual-check steps need a real
  browser session.
