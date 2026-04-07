'use client'
import { useEffect, useRef, useState } from 'react'
import { SegmentedBar } from './SegmentedBar'
import { memo } from 'react'

const SEASON_START = new Date('2026-03-11T00:00:00.000Z').getTime()
const SEASON_END   = new Date('2026-06-10T00:30:00.000Z').getTime()
const SEASON_DURATION = SEASON_END - SEASON_START

// Updates once per minute — progress changes by ~0.002% per minute, not visible in bar
export const TimeBar = memo(function TimeBar() {
  const [elapsed, setElapsed] = useState(() =>
    Math.max(0, Math.min(Date.now() - SEASON_START, SEASON_DURATION))
  )

  useEffect(() => {
    const t = setInterval(() => {
      setElapsed(Math.max(0, Math.min(Date.now() - SEASON_START, SEASON_DURATION)))
    }, 60_000)
    return () => clearInterval(t)
  }, [])

  const pct = (elapsed / SEASON_DURATION) * 100

  const pctRef = useRef(pct)
  pctRef.current = pct

  return (
    <>
      <SegmentedBar
        max={SEASON_DURATION}
        prev={elapsed}
        today={0}
        height={8}
        variant="time"
      />
      <div className="flex justify-end text-xs font-mono" style={{ color: '#ef4444', opacity: 0.7 }}>
        {pct.toFixed(2)}% времени прошло
      </div>
    </>
  )
})
