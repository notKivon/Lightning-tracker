import { useEffect, useRef, useState } from 'react'
import { connectToBlitzortung } from '../lib/blitzortung'
import { haversineKm } from '../lib/geo'
import { WHISTLER_LAT, WHISTLER_LON, WINDOW_MIN } from '../constants'

const RETENTION_MS = WINDOW_MIN * 60_000

function normalizeStrike(raw) {
  if (typeof raw.lat !== 'number' || typeof raw.lon !== 'number' || typeof raw.time !== 'number') {
    return null
  }
  const timeMs = Math.floor(raw.time / 1e6)
  return {
    id: `${timeMs}-${raw.lat}-${raw.lon}`,
    lat: raw.lat,
    lon: raw.lon,
    timeMs,
    distanceKm: haversineKm(WHISTLER_LAT, WHISTLER_LON, raw.lat, raw.lon),
  }
}

export function useLightningFeed() {
  const [connectionState, setConnectionState] = useState('connecting')
  const [strikes, setStrikes] = useState([])
  const [lastMessageAt, setLastMessageAt] = useState(null)
  const [diagEvents, setDiagEvents] = useState([])
  const [attempts, setAttempts] = useState(0)
  const seenIds = useRef(new Set())
  // Counted in refs, not state: at full feed volume these tick many times a
  // second and must not trigger a React render each time. The diagnostics
  // readout reads them on the 1s `useNow` re-render, which is frequent enough.
  const messageCount = useRef(0)
  const parseErrors = useRef(0)

  useEffect(() => {
    const connection = connectToBlitzortung({
      onStateChange: setConnectionState,
      onDiag: (event) => {
        if (event.type === 'parse-error') {
          parseErrors.current += 1
          return
        }
        if (event.type === 'connecting') setAttempts((n) => n + 1)
        setDiagEvents((prev) => [...prev, { at: Date.now(), ...event }].slice(-8))
      },
      onStrike: (raw) => {
        messageCount.current += 1
        const strike = normalizeStrike(raw)
        if (!strike) return
        setLastMessageAt(Date.now())
        if (seenIds.current.has(strike.id)) return
        seenIds.current.add(strike.id)

        const cutoff = Date.now() - RETENTION_MS
        setStrikes((prev) => {
          const next = prev.filter((s) => s.timeMs >= cutoff)
          next.push(strike)
          return next
        })
      },
    })

    return () => connection.close()
  }, [])

  // Prune on a timer too, so stale strikes age out even during a quiet sky
  // with no new messages arriving to trigger the filter above.
  useEffect(() => {
    const interval = setInterval(() => {
      const cutoff = Date.now() - RETENTION_MS
      setStrikes((prev) => prev.filter((s) => s.timeMs >= cutoff))
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  const diagnostics = {
    events: diagEvents,
    attempts,
    messageCount: messageCount.current,
    parseErrors: parseErrors.current,
  }

  return { strikes, connectionState, lastMessageAt, diagnostics }
}
