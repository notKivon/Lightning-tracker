import { RADIUS_KM } from '../constants'

function formatElapsed(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export default function LastStrike({ status }) {
  if (status.status === 'none') {
    return (
      <div className="flex flex-col items-center gap-1 py-6">
        <p className="text-sm font-medium tracking-wide text-emerald-400 uppercase">
          Clear
        </p>
        <p className="text-slate-400">
          No strikes within {RADIUS_KM}km since connecting
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-1 py-6">
      <p className="text-sm font-medium tracking-wide text-slate-300 uppercase">
        Last strike within {RADIUS_KM}km
      </p>
      <p className="font-mono text-7xl font-bold tabular-nums">
        {formatElapsed(status.elapsedMs)}
      </p>
      <p className="text-slate-400">ago</p>
    </div>
  )
}
