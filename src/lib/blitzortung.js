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

// Connects to the Blitzortung live lightning feed, failing over across the
// known server IDs and backing off once a full cycle has failed. See
// SPEC.md "Blitzortung WebSocket protocol" for why no decode/decompress
// step is needed: permessage-deflate is handled transparently by the
// browser's native WebSocket, so `event.data` is already plain JSON text.
export function connectToBlitzortung({ onStateChange, onStrike }) {
  let stopped = false
  let socket = null
  let serverQueue = []
  let backoffMs = 1000
  let retryTimer = null

  function nextServerUrl() {
    if (serverQueue.length === 0) {
      serverQueue = shuffled(BLITZORTUNG_SERVER_IDS)
    }
    const id = serverQueue.shift()
    return `wss://ws${id}.blitzortung.org:3000/`
  }

  function connect() {
    if (stopped) return
    onStateChange('connecting')
    let erroredThisAttempt = false

    socket = new WebSocket(nextServerUrl())

    socket.onopen = () => {
      backoffMs = 1000
      onStateChange('open')
      socket.send(JSON.stringify({ time: 0 }))
    }

    socket.onmessage = (event) => {
      let raw
      try {
        raw = JSON.parse(event.data)
      } catch {
        return // malformed message, skip rather than crash the feed
      }
      onStrike(raw)
    }

    socket.onerror = () => {
      erroredThisAttempt = true
      onStateChange('error')
    }

    socket.onclose = () => {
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
      socket?.close()
    },
  }
}
