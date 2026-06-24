# Lightning Tracker — Whistler Gondola Edition

Live lightning tracker for Whistler, BC, showing how long ago the last
strike within 60km happened. See `CLAUDE.md` for the project rules,
`SPEC.md` for implementation detail, and `PROGRESS.md` for the build
checklist.

Frontend-only: React + Vite, Tailwind CSS v4, Leaflet/OpenStreetMap, and a
direct browser connection to the Blitzortung live lightning WebSocket feed.
No backend, no API keys.

```bash
npm install
npm run dev
```
