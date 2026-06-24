import Map from './components/Map'
import { useLightningFeed } from './hooks/useLightningFeed'
import { useNow } from './hooks/useNow'

function App() {
  const { strikes, connectionState } = useLightningFeed()
  const now = useNow()

  return (
    <div className="flex h-screen flex-col bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between px-4 py-3">
        <h1 className="text-lg font-semibold">Whistler Lightning Tracker</h1>
        <span className="text-sm text-slate-400">{connectionState}</span>
      </header>
      <main className="min-h-0 flex-1">
        <Map strikes={strikes} now={now} />
      </main>
    </div>
  )
}

export default App
