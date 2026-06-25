# Implementation Spec

Implementation detail that backs the rules in CLAUDE.md. If this and the
code disagree, the code is probably right and this needs updating — but
check CLAUDE.md's rules haven't been violated first.

## File layout

```
src/
  constants.js              WHISTLER_LAT, WHISTLER_LON, RADIUS_KM, WINDOW_MIN,
                             BLITZORTUNG_SERVER_IDS, strike retention window
  lib/
    geo.js                   haversineKm(a, b) — great-circle distance in km
    blitzortung.js           connectBlitzortung(handlers) — raw WebSocket
                             connection/failover/reconnect, no React
  hooks/
    useLightningFeed.js      React hook wrapping lib/blitzortung.js, exposes
                             { strikes, connectionState, lastMessageAt }
    useLastStrike.js         derives elapsed-since-last-strike state from
                             strikes (ticking clock, doesn't need the socket
                             directly)
  components/
    Map.jsx                  Leaflet map centered on Whistler, strike
                             markers colored by age, radius circle
    LastStrike.jsx           the big headline elapsed-time / status card
    ConnectionBadge.jsx      connection state + data age indicator
  App.jsx                    layout: last-strike card on top, map below,
                             badge pinned somewhere always visible
  main.jsx
  index.css                  `@import "tailwindcss";` only — v4 is CSS-first
```

## Constants (`src/constants.js`)

```js
export const WHISTLER_LAT = 50.1163
export const WHISTLER_LON = -122.9574
export const RADIUS_KM = 60
export const WINDOW_MIN = 20
export const STRIKE_RETENTION_MIN = WINDOW_MIN // no point keeping older strikes in memory
export const BLITZORTUNG_SERVER_IDS = [1, 5, 6, 7]
```

## Blitzortung WebSocket protocol

Source of truth: `SimonSchick/BlitzortungAPI` (`src/index.ts`, MIT, actively
maintained npm package `@simonschick/blitzortungapi`), cross-checked against
a 2020 GitHub issue documenting the `ws{1,5,6,7}.blitzortung.org:3000`
migration to `wss://`.

- Connect: `new WebSocket('wss://ws' + id + '.blitzortung.org:3000/')`
- On `open`: `socket.send(JSON.stringify({ time: 0 }))`
- On `message`: `event.data` is a plain JSON string. `JSON.parse` it
  directly. Wrap in try/catch — skip and log a single malformed message
  rather than crashing the whole feed.
- No subscribe geofence is sent; the server streams global strikes and we
  filter client-side by distance from Whistler.

### Raw strike message shape

```json
{
  "lat": 50.11,
  "lon": -122.95,
  "alt": 1200,
  "time": 1718000000000000000,
  "pol": 1,
  "mds": 12000,
  "mcg": 90,
  "delay": 2,
  "region": 3,
  "sig": [ { "sta": "123", "lat": ..., "lon": ..., "alt": ..., "status": 0, "time": 0 } ]
}
```

- `time` is a **Unix timestamp in nanoseconds**. Convert with
  `Math.floor(time / 1e6)` to get a JS-epoch-ms `Date`.
- Only `lat`, `lon`, `time` are used by this app. `sig` (detector list) is
  dropped immediately — we don't render detector stations.

### Normalized strike shape (used everywhere past the socket layer)

```js
{ id, lat, lon, timeMs, distanceKm }
```

`id` = `` `${timeMs}-${lat}-${lon}` `` (good enough to dedupe within a
session; no server-assigned strike ID exists in the feed).

## Connection state machine (`useLightningFeed`)

States: `"connecting" | "open" | "closed" | "error"`.

- Starts `"connecting"`, tries each server ID in randomized order.
- On `open` event → `"open"`, send subscribe message, reset retry count.
- Each attempt has a `CONNECT_TIMEOUT_MS` (4s) deadline to reach `open`; if
  it doesn't, the socket is force-closed and failover advances to the next
  server. Without this, a node that accepts the TCP connection but never
  finishes the WebSocket handshake would hang on `"connecting"` until the
  browser's own (tens-of-seconds) connection timeout, since only `onclose`
  drives failover.
- On `close`/`error` while a socket was open → `"closed"`, immediately
  attempt the next server ID.
- After all server IDs fail once → backoff before retrying the full list
  again (1s, 2s, 4s, 8s, capped at 15s), state stays `"closed"` /
  `"error"` throughout — never silently reads as connected.
- `lastMessageAt` (ms epoch) updates on every parsed strike message,
  independent of connection state, so the UI can show data age even if
  the state machine itself believes it's connected but the feed has gone
  quiet upstream.

## Last-strike status derivation (`useLastStrike`)

Input: the `strikes` array (already filtered to `RADIUS_KM`), current
time (re-evaluated on a 1s interval timer, not on every render).

```
inRadius = strikes.filter(s => s.distanceKm <= RADIUS_KM)
mostRecent = max(inRadius.map(s => s.timeMs)) or null

if mostRecent is null:
  status = "none"             // never seen a strike — standby, no fake elapsed time
else:
  status = "seen"
  elapsedMs = now - mostRecent  // drives the counting-up M:SS display
```

Note "none" (never seen a strike) and "seen" (saw one, elapsed time keeps
counting up) are different states with different copy — there is no
restart/reopening concept, just whether a nearby strike has ever happened
and how long ago.

## Connection × last-strike UI matrix

The status card and the connection badge are visually separate so a dead
socket can never be mistaken for a clear sky:

| connectionState | last-strike status shown |
|---|---|
| `connecting` / `closed` / `error` | status card replaced with "Connection lost — strike data unknown" banner |
| `open`, data age fresh | normal `none` / `seen` card |
| `open`, but `lastMessageAt` stale (> ~60s with no messages at all, including non-strike traffic) | "connected, no recent data" warning state, distinct from both of the above |

## Map (`components/Map.jsx`)

- `react-leaflet` `MapContainer` centered `[WHISTLER_LAT, WHISTLER_LON]`,
  fixed zoom (~9), `TileLayer` from `tile.openstreetmap.org`.
- A `Circle` of radius `RADIUS_KM * 1000` meters around Whistler, drawn
  once, static.
- One `CircleMarker` per strike still within `STRIKE_RETENTION_MIN`,
  color interpolated by age: red (just happened) → orange → yellow →
  fades out / removed once older than the retention window. Strikes
  outside `RADIUS_KM` still render (lighter/gray) so the map shows context,
  but only in-radius strikes count for the last-strike timer.

## Deployment

- `vercel.json` not strictly required for a static Vite app (Vercel
  auto-detects Vite), but pin the build explicitly so `vercel` CLI / git
  integration doesn't have to guess:
  ```json
  { "buildCommand": "npm run build", "outputDirectory": "dist", "framework": "vite" }
  ```
- No environment variables needed — everything is a public client-side
  constant or a public WebSocket endpoint.
