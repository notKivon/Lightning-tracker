import { BLITZORTUNG_SERVER_IDS } from '../constants'

function shuffled(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

const MAX_BACKOFF_MS = 15000

// How long to wait for a single server to reach `open` before giving up on it
// and failing over to the next one. Without this, a server that accepts the
// TCP connection but never completes the WebSocket handshake (a dead or
// overloaded node) leaves the UI stuck on "connecting" until the browser's own
// connection timeout — tens of seconds — finally fires. Since onclose only
// triggers failover, a silent socket would otherwise never advance.
const CONNECT_TIMEOUT_MS = 4000

// Connects to the Blitzortung live lightning feed, failing over across the
// known server IDs and backing off once a full cycle has failed. See
// SPEC.md "Blitzortung WebSocket protocol" for why no decode/decompress
// step is needed: permessage-deflate is handled transparently by the
// browser's native WebSocket, so `event.data` is already plain JSON text.
export function connectToBlitzortung({ onStateChange, onStrike, onDiag = () => {} }) {
  let stopped = false
  let socket = null
  let serverQueue = []
  let backoffMs = 1000
  let retryTimer = null
  let attemptTimer = null

  function nextServerUrl() {
    if (serverQueue.length === 0) {
      serverQueue = shuffled(BLITZORTUNG_SERVER_IDS)
    }
    const id = serverQueue.shift()
    return `wss://ws${id}.blitzortung.org:3000/`
  }

  function connect() {
    if (stopped) return
    const server = nextServerUrl()
    const startedAt = Date.now()
    onStateChange('connecting')
    onDiag({ type: 'connecting', server })
    let erroredThisAttempt = false
    let settled = false

    socket = new WebSocket(server)

    attemptTimer = setTimeout(() => {
      if (settled) return
      // Handshake never completed in time — abandon this server. close()
      // aborts the pending connection and fires onclose, which drives
      // failover to the next server exactly like a real error would.
      erroredThisAttempt = true
      onDiag({ type: 'timeout', server, elapsed: Date.now() - startedAt })
      socket.close()
    }, CONNECT_TIMEOUT_MS)

    socket.onopen = () => {
      settled = true
      clearTimeout(attemptTimer)
      backoffMs = 1000
      onStateChange('open')
      onDiag({ type: 'open', server, elapsed: Date.now() - startedAt })
      socket.send(JSON.stringify({ time: 0 }))
    }

    socket.onmessage = (event) => {
      let raw
      try {
        raw = JSON.parse(event.data)
      } catch {
        onDiag({ type: 'parse-error', server })
        return // malformed message, skip rather than crash the feed
      }
      onStrike(raw)
    }

    socket.onerror = () => {
      erroredThisAttempt = true
      onStateChange('error')
      // Browsers deliberately give no detail on WebSocket error events; the
      // close code that follows is the only real signal about what failed.
      onDiag({ type: 'error', server, elapsed: Date.now() - startedAt })
    }

    socket.onclose = (event) => {
      settled = true
      clearTimeout(attemptTimer)
      onDiag({
        type: 'close',
        server,
        code: event?.code,
        reason: event?.reason || '',
        elapsed: Date.now() - startedAt,
      })
      if (stopped) return
      onStateChange(erroredThisAttempt ? 'error' : 'closed')
      if (serverQueue.length > 0) {
        connect()
      } else {
        retryTimer = setTimeout(() => {
          backoffMs = Math.min(backoffMs * 2, MAX_BACKOFF_MS)
          connect()
        }, backoffMs)
      }
    }
  }

  connect()

  return {
    close() {
      stopped = true
      clearTimeout(retryTimer)
      clearTimeout(attemptTimer)
      socket?.close()
    },
  }
}
