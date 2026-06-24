import { RADIUS_KM, WINDOW_MIN } from '../constants'

const WINDOW_MS = WINDOW_MIN * 60_000

// "clear" (never saw an in-radius strike) and "restart-ready" (saw one,
// then it aged out) are deliberately distinct states with different copy —
// see CLAUDE.md: a quiet sky must never render as a fake 20:00 countdown.
export function useGondolaStatus(strikes, now) {
  const inRadius = strikes.filter((s) => s.distanceKm <= RADIUS_KM)

  if (inRadius.length === 0) {
    return { status: 'clear' }
  }

  const mostRecentMs = Math.max(...inRadius.map((s) => s.timeMs))
  const elapsedMs = now - mostRecentMs

  if (elapsedMs >= WINDOW_MS) {
    return { status: 'restart-ready', mostRecentMs }
  }

  return { status: 'held', mostRecentMs, remainingMs: WINDOW_MS - elapsedMs }
}
