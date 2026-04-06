'use client'
import { useEffect, useState } from 'react'

// Season ends 2026-06-10 03:30 MSK = 2026-06-10 00:30 UTC
const SEASON_END = new Date('2026-06-10T00:30:00.000Z')

function formatCountdown(ms: number): string {
  if (ms <= 0) return 'Сезон завершён'
  const totalSec = Math.floor(ms / 1000)
  const days = Math.floor(totalSec / 86400)
  const hours = Math.floor((totalSec % 86400) / 3600)
  const mins = Math.floor((totalSec % 3600) / 60)
  const secs = totalSec % 60
  const hh = String(hours).padStart(2, '0')
  const mm = String(mins).padStart(2, '0')
  const ss = String(secs).padStart(2, '0')
  return `${days} дн. ${hh}:${mm}:${ss}`
}

export function SeasonTimer() {
  const [remaining, setRemaining] = useState(SEASON_END.getTime() - Date.now())

  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining(SEASON_END.getTime() - Date.now())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-[var(--text-meta)] uppercase tracking-widest text-xs font-semibold">
        До конца сезона:
      </span>
      <span className="font-mono font-bold text-[var(--gold)]">
        {formatCountdown(remaining)}
      </span>
    </div>
  )
}
