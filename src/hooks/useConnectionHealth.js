import { STALE_DATA_MS } from '../constants'

// "open but no messages in a while" is its own state, distinct from both
// a clean disconnect and a healthy feed — the global feed is normally
// chatty enough that silence past STALE_DATA_MS means something's wrong
// upstream even though the socket itself still thinks it's connected.
export function useConnectionHealth(connectionState, lastMessageAt, now) {
  const dataAgeMs = lastMessageAt === null ? null : now - lastMessageAt
  const isStale = dataAgeMs !== null && dataAgeMs > STALE_DATA_MS
  const isLive = connectionState === 'open' && !isStale

  return { connectionState, dataAgeMs, isStale, isLive }
}
