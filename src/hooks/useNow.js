import { useEffect, useState } from 'react'

// Shared ticking clock so age-dependent UI (strike marker colors, the
// last-strike elapsed timer) updates even when no new strike data arrives.
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(interval)
  }, [intervalMs])

  return now
}
