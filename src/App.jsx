import Map from './components/Map'

function App() {
  return (
    <div className="flex h-screen flex-col bg-slate-950 text-slate-100">
      <header className="px-4 py-3">
        <h1 className="text-lg font-semibold">Whistler Lightning Tracker</h1>
      </header>
      <main className="min-h-0 flex-1">
        <Map />
      </main>
    </div>
  )
}

export default App
