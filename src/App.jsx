import Map from './components/Map'
import LastStrike from './components/LastStrike'
import ConnectionBadge from './components/ConnectionBadge'
import Diagnostics from './components/Diagnostics'
import { useLightningFeed } from './hooks/useLightningFeed'
import { useNow } from './hooks/useNow'
import { useLastStrike } from './hooks/useLastStrike'
import { useConnectionHealth } from './hooks/useConnectionHealth'

function App() {
  const { strikes, connectionState, lastMessageAt, diagnostics } = useLightningFeed()
  const now = useNow()
  const lastStrike = useLastStrike(strikes, now)
  const health = useConnectionHealth(connectionState, lastMessageAt, now)

  return (
    <div className="flex h-screen flex-col bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between px-4 py-3">
        <h1 className="text-lg font-semibold">Whistler Lightning Tracker</h1>
        <ConnectionBadge health={health} />
      </header>
      {health.isLive ? (
        <LastStrike status={lastStrike} />
      ) : (
        <div className="px-4 py-6 text-center">
          <p className="text-sm font-medium tracking-wide text-red-400 uppercase">
            Strike data unknown
          </p>
          <p className="text-slate-400">
            Connection lost — last strike status can't be confirmed right now
          </p>
          <Diagnostics diagnostics={diagnostics} />
        </div>
      )}
      <main className="min-h-0 flex-1">
        <Map strikes={strikes} now={now} />
      </main>
    </div>
  )
}

export default App
