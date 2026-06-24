import Map from './components/Map'
import GondolaCountdown from './components/GondolaCountdown'
import ConnectionBadge from './components/ConnectionBadge'
import { useLightningFeed } from './hooks/useLightningFeed'
import { useNow } from './hooks/useNow'
import { useGondolaStatus } from './hooks/useGondolaStatus'
import { useConnectionHealth } from './hooks/useConnectionHealth'

function App() {
  const { strikes, connectionState, lastMessageAt } = useLightningFeed()
  const now = useNow()
  const gondolaStatus = useGondolaStatus(strikes, now)
  const health = useConnectionHealth(connectionState, lastMessageAt, now)

  return (
    <div className="flex h-screen flex-col bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between px-4 py-3">
        <h1 className="text-lg font-semibold">Whistler Lightning Tracker</h1>
        <ConnectionBadge health={health} />
      </header>
      {health.isLive ? (
        <GondolaCountdown status={gondolaStatus} />
      ) : (
        <div className="py-6 text-center">
          <p className="text-sm font-medium tracking-wide text-red-400 uppercase">
            Strike data unknown
          </p>
          <p className="text-slate-400">
            Connection lost — gondola status can't be confirmed right now
          </p>
        </div>
      )}
      <main className="min-h-0 flex-1">
        <Map strikes={strikes} now={now} />
      </main>
    </div>
  )
}

export default App
