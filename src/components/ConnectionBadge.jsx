function formatAge(ms) {
  const seconds = Math.round(ms / 1000)
  if (seconds < 60) return `${seconds}s ago`
  return `${Math.round(seconds / 60)}m ago`
}

export default function ConnectionBadge({ health }) {
  const { connectionState, dataAgeMs, isStale, isLive } = health

  if (!isLive) {
    const label =
      connectionState !== 'open'
        ? `Disconnected (${connectionState})`
        : 'Connected — no data'
    return (
      <span className="flex items-center gap-1.5 text-sm font-medium text-red-400">
        <span className="h-2 w-2 rounded-full bg-red-500" />
        {label}
        {isStale && dataAgeMs !== null && ` (${formatAge(dataAgeMs)})`}
      </span>
    )
  }

  return (
    <span className="flex items-center gap-1.5 text-sm text-emerald-400">
      <span className="h-2 w-2 rounded-full bg-emerald-500" />
      Live{dataAgeMs !== null ? ` — updated ${formatAge(dataAgeMs)}` : ' — waiting for data'}
    </span>
  )
}
