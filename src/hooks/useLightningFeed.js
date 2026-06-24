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
  const seenIds = useRef(new Set())

  useEffect(() => {
    const connection = connectToBlitzortung({
      onStateChange: setConnectionState,
      onStrike: (raw) => {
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

  return { strikes, connectionState, lastMessageAt }
}
