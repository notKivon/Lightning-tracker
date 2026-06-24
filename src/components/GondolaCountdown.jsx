import { RADIUS_KM, WINDOW_MIN } from '../constants'

function formatMMSS(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export default function GondolaCountdown({ status }) {
  if (status.status === 'clear') {
    return (
      <div className="flex flex-col items-center gap-1 py-6">
        <p className="text-sm font-medium tracking-wide text-emerald-400 uppercase">
          Gondola clear
        </p>
        <p className="text-slate-400">
          No strikes within {RADIUS_KM}km since connecting
        </p>
      </div>
    )
  }

  if (status.status === 'held') {
    return (
      <div className="flex flex-col items-center gap-1 py-6">
        <p className="text-sm font-medium tracking-wide text-red-400 uppercase">
          Gondola held
        </p>
        <p className="font-mono text-7xl font-bold tabular-nums">
          {formatMMSS(status.remainingMs)}
        </p>
        <p className="text-slate-400">
          Restarts after {WINDOW_MIN} min strike-free within {RADIUS_KM}km
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-1 py-6">
      <p className="text-sm font-medium tracking-wide text-emerald-400 uppercase">
        Restart ready
      </p>
      <p className="text-center text-2xl font-semibold">
        No strikes within {RADIUS_KM}km for {WINDOW_MIN} min — gondola may
        restart.
      </p>
    </div>
  )
}
