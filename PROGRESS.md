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

- [x] 4.1 `components/ConnectionBadge.jsx`: shows connecting / open /
      closed / error, and data age (time since `lastMessageAt`). Backed by
      `hooks/useConnectionHealth.js`, which adds a `STALE_DATA_MS` (60s)
      threshold in `constants.js` — a nominally "open" socket with no
      messages in over a minute is treated as stale, not live.
- [x] 4.2 Wired the connection × gondola UI matrix from SPEC.md into
      `App.jsx`: `GondolaCountdown` only renders when `health.isLive`
      (open AND not stale); otherwise a red "Strike data unknown" banner
      replaces it, so a dead/stale socket can never be misread as a clear
      sky.
- [x] 4.3 Manual check, two ways: (a) this sandbox's real connection
      genuinely cannot reach Blitzortung, so the actual `error` state was
      screenshotted live — badge correctly shows "Disconnected (error)" in
      red and the "Strike data unknown" banner replaces the countdown; (b)
      to specifically exercise the stale-but-open path (which the sandbox
      can't trigger naturally, since it never reaches `open`), temporarily
      patched `useLightningFeed` behind a throwaway `?debug=live|stale`
      query param, screenshotted both states with headless Chromium, then
      fully reverted the patch before committing (same pattern as Phase 3's
      `?debug` harness — not in the repo). `?debug=live` showed a green
      "Live — updated 4s ago" badge with the normal countdown; `?debug=stale`
      showed connection state forced to `open` but data 90s old (over the
      60s threshold) — badge read "Connected — no data (2m ago)" in red and
      the "Strike data unknown" banner correctly took over, proving stale
      data alone (independent of socket state) triggers the not-live
      treatment. Zero console errors in either screenshot.
- [ ] 4.4 Final pass: README update, re-deploy, confirm live (re-deploy
      depends on the user's Vercel account/project linkage, see 1.8)

## Phase 5 — Replace the gondola countdown with a last-strike elapsed timer

Headline feature changed at the user's request: the countdown-to-reopening
framing (and all gondola-restart copy/logic) is gone. The headline card now
just answers "how long ago was the last strike within 60km?" — counting
*up* from the most recent in-radius strike, with no restart rule at all.

- [x] 5.1 `hooks/useGondolaStatus.js` → `hooks/useLastStrike.js`: drops the
      `held`/`restart-ready` states and `WINDOW_MIN`-based countdown;
      returns `{ status: 'none' }` (never seen a strike) or
      `{ status: 'seen', mostRecentMs, elapsedMs }` (counts up, no cap)
- [x] 5.2 `components/GondolaCountdown.jsx` → `components/LastStrike.jsx`:
      "Clear / No strikes within 60km since connecting" for `none`, or
      "Last strike within 60km" + counting-up `M:SS` + "ago" for `seen`
- [x] 5.3 `App.jsx` wired to `useLastStrike`/`LastStrike`; the disconnected
      banner copy changed from "gondola status can't be confirmed" to
      "last strike status can't be confirmed"
- [x] 5.4 Scrubbed remaining "gondola rule"/"gondola countdown" wording
      from code comments (`Map.jsx`, `useNow.js`) and from CLAUDE.md/SPEC.md
      so the docs match the new feature, not the old one
- [x] 5.5 Manual check: temporarily patched `useLightningFeed` behind a
      throwaway `?debug=none|seen` query param (one seeding a fake
      in-radius strike 47s old), screenshotted both states with headless
      Chromium, reverted before committing. `none` showed "CLEAR — No
      strikes within 60km since connecting"; `seen` showed "LAST STRIKE
      WITHIN 60KM — 0:48 — ago". Zero console errors in either screenshot.
      `WINDOW_MIN` is unchanged and still governs strike map-retention/
      color-fade — only the headline-card logic changed.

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
