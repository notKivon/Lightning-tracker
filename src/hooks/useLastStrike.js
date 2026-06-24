import { RADIUS_KM } from '../constants'

// "none" (never saw an in-radius strike) is its own state rather than a
// fabricated elapsed time of 0 — see CLAUDE.md.
export function useLastStrike(strikes, now) {
  const inRadius = strikes.filter((s) => s.distanceKm <= RADIUS_KM)

  if (inRadius.length === 0) {
    return { status: 'none' }
  }

  const mostRecentMs = Math.max(...inRadius.map((s) => s.timeMs))
  return { status: 'seen', mostRecentMs, elapsedMs: now - mostRecentMs }
}
