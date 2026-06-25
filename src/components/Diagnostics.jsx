// Visible feed diagnostics. The live Blitzortung connection can't be reached
// from the dev sandbox, so when the app is stuck not-live this readout is the
// only way to see *why* from a real browser without opening DevTools: which
// server it's trying, how each attempt ended, and the close codes.

function host(server) {
  try {
    return new URL(server).host
  } catch {
    return server ?? '—'
  }
}

// Plain-language hint for the common WebSocket close codes seen here.
function closeHint(code) {
  if (code === 1006) return 'abnormal — no close frame (network/TLS blocked, or port 3000 filtered)'
  if (code === 1000) return 'normal'
  if (code === 1015) return 'TLS failure'
  return ''
}

function describe(e) {
  const where = host(e.server)
  switch (e.type) {
    case 'connecting':
      return `connecting → ${where}`
    case 'open':
      return `open ✓ ${where} (${e.elapsed}ms)`
    case 'timeout':
      return `timeout ${where} after ${e.elapsed}ms — giving up, next server`
    case 'error':
      return `error ${where} (${e.elapsed}ms)`
    case 'close': {
      const hint = closeHint(e.code)
      return `close ${where} code=${e.code}${hint ? ` — ${hint}` : ''}`
    }
    default:
      return `${e.type} ${where}`
  }
}

export default function Diagnostics({ diagnostics }) {
  const { events, attempts, messageCount, parseErrors } = diagnostics
  const latest = events[events.length - 1]

  return (
    <details className="mx-auto mt-4 max-w-xl rounded border border-slate-700 bg-slate-900/60 px-3 py-2 text-left text-xs text-slate-300">
      <summary className="cursor-pointer font-medium text-slate-200">
        Feed diagnostics — {attempts} attempt{attempts === 1 ? '' : 's'}, {messageCount} message
        {messageCount === 1 ? '' : 's'}
        {latest ? ` · last: ${latest.type}` : ''}
      </summary>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
        <dt className="text-slate-500">Attempts</dt>
        <dd>{attempts}</dd>
        <dt className="text-slate-500">Messages</dt>
        <dd>{messageCount}</dd>
        <dt className="text-slate-500">Parse errors</dt>
        <dd>{parseErrors}</dd>
      </dl>
      <p className="mt-2 mb-1 text-slate-500">Recent connection events (newest last):</p>
      <ul className="space-y-0.5 font-mono">
        {events.length === 0 ? (
          <li className="text-slate-500">none yet</li>
        ) : (
          events.map((e, i) => <li key={`${e.at}-${i}`}>{describe(e)}</li>)
        )}
      </ul>
    </details>
  )
}
