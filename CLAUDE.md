# Lightning Tracker — Whistler Gondola Edition

Durable spec and rules for this project. Read this first in any new session.
For implementation detail (data shapes, file layout, algorithms) see SPEC.md.
For current build status and the phase checklist see PROGRESS.md.

## What this is

A frontend-only React app that watches live lightning strikes near Whistler,
BC and answers one question front and center: **how long ago was the last
strike within 60km?**

No backend. No Supabase. No serverless functions. The browser connects
directly to the Blitzortung live lightning WebSocket feed and renders
straight to a static site deployed on Vercel.

## Stack (fixed — do not swap without discussion)

- Vite + React, **plain JavaScript** (`.jsx`, no TypeScript)
- Tailwind CSS v4 via `@tailwindcss/vite` (no `tailwind.config.js` needed —
  v4 is CSS-first, configured in `src/index.css`)
- Leaflet + `react-leaflet` v5, OpenStreetMap tiles, no API key
- Deploy target: Vercel, static build (`vite build` → `dist/`)

## Location constants (hardcoded, never use Geolocation API)

Defined once in `src/constants.js`:

- `WHISTLER_LAT = 50.1163`, `WHISTLER_LON = -122.9574`
- `RADIUS_KM = 60`
- `WINDOW_MIN = 20`

The map is always centered on Whistler. There is no "use my location."

## Data source: Blitzortung live WebSocket

Connects directly from the browser — confirmed against the actively
maintained reference client `SimonSchick/BlitzortungAPI` (real npm package,
not a guess):

- Servers: `wss://ws{1,5,6,7}.blitzortung.org:3000/` — pick one at random,
  fail over to the next on error/close/timeout.
- On `open`, send `JSON.stringify({ time: 0 })` to start the subscription.
- Incoming messages are **plain JSON text**, parsed directly with
  `JSON.parse`. There is no custom unpack/decompress function to write:
  the protocol-level compression (`permessage-deflate`, RFC 7692) is
  negotiated and decompressed transparently by the browser's native
  WebSocket implementation — every spec-compliant client gets plain text
  in the `message` event for free. Do not reintroduce a hand-rolled LZW or
  base64 decoder; it isn't needed and was a feature of an older,
  unrelated protocol version some blog posts describe.
- This MUST be `wss://`, never `ws://` — the app is served over HTTPS on
  Vercel and an insecure socket is silently blocked as mixed content.
- Full message field mapping is in SPEC.md.

## Last-strike elapsed time (the headline feature)

- Shows time elapsed since the most recent strike within `RADIUS_KM` of
  Whistler, counting up (`M:SS ago`), not down. There is no restart rule
  and no reference to the gondola reopening — this is purely "how long
  since the last nearby strike."
- Every new in-radius strike resets the elapsed timer back to `0:00`.
- If no in-radius strike has ever been seen since connecting (quiet sky),
  show a clear/standby state — never a fabricated `0:00` elapsed time that
  implies a strike just happened.
- `WINDOW_MIN` still governs how long a strike stays on the map (retention
  window) and the marker age-fade — it no longer drives any restart logic.

## Integrity rules (non-negotiable)

- Always show WebSocket connection state and data age on screen.
- A dead/disconnected socket must look obviously dead. It must never be
  rendered the same as "connected, clear sky."
- Three distinct states the UI must be able to show:
  1. Connected, clear (no in-radius strikes seen since connecting) —
     standby state, no timer.
  2. Connected, seen (at least one in-radius strike) — elapsed time
     ticking up since the most recent one.
  3. Disconnected / connecting / errored — unknown state, rendered as a
     visible warning, not blended into "clear."

## Project conventions

- Small, individually-committable steps. Commit each step as soon as it
  renders or runs — don't batch unrelated steps into one commit.
- Three root docs (this file, SPEC.md, PROGRESS.md) must always be enough
  for a fresh session to resume work from `git log`/`git diff` alone, no
  other memory required.
- PROGRESS.md holds the full phase plan up front and gets a checklist
  update committed after every step.
- No comments explaining *what* code does; only the non-obvious *why*
  (e.g. the permessage-deflate note above belongs in a comment near the
  socket code, not just here).
- No premature abstraction — this is a small single-purpose app.
