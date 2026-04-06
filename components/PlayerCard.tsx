'use client'
import { useEffect, useRef, useState } from 'react'
import { ChapterRow } from './ChapterRow'
import { SegmentedBar } from './SegmentedBar'
import { AnimatedNumber } from './AnimatedNumber'
import { totalPoints, getTodayDelta, CHAPTER_ORDER } from '@/lib/battlePass'
import type { Snapshot } from '@/types/battlePass'

const SEASON_START = new Date('2026-03-11T00:00:00.000Z').getTime()
const SEASON_END   = new Date('2026-06-10T00:30:00.000Z').getTime()
const SEASON_DURATION = SEASON_END - SEASON_START

interface Props {
  snapshot: Snapshot
  prevSnapshot: Snapshot | null
}

export function PlayerCard({ snapshot, prevSnapshot }: Props) {
  const { pts, max, pct } = totalPoints(snapshot)
  const delta = getTodayDelta(snapshot, prevSnapshot)
  const prevPts = Math.max(0, pts - delta.total)

  const [flashing, setFlashing] = useState(false)
  const prevIdRef = useRef(snapshot.id)

  // Live time elapsed — updates every second
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (snapshot.id !== prevIdRef.current) {
      prevIdRef.current = snapshot.id
      setFlashing(false)
      requestAnimationFrame(() => setFlashing(true))
      const t = setTimeout(() => setFlashing(false), 3000)
      return () => clearTimeout(t)
    }
  }, [snapshot.id])

  const timeElapsed = Math.max(0, Math.min(now - SEASON_START, SEASON_DURATION))
  const timePct = (timeElapsed / SEASON_DURATION) * 100

  // Sort chapters by canonical order
  const sortedChapters = [...snapshot.chapters].sort((a, b) => {
    const ai = CHAPTER_ORDER.indexOf(a.id)
    const bi = CHAPTER_ORDER.indexOf(b.id)
    if (ai === -1 && bi === -1) return a.id - b.id
    if (ai === -1) return 1
    if (bi === -1) return -1
    return ai - bi
  })

  return (
    <div
      className={`rounded-xl p-5 flex flex-col gap-4 border transition-colors ${flashing ? 'card-flash' : ''}`}
      style={{
        background: 'var(--bg-card)',
        borderColor: flashing ? undefined : 'rgba(245,158,11,0.1)',
      }}
    >
      {/* Header */}
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-2xl font-black tracking-tight text-(--text-primary)">
            {snapshot.player}
          </h2>
          <span className="text-xs font-semibold uppercase tracking-widest text-(--text-meta)">
            S{snapshot.season_num}
          </span>
        </div>
      </div>

      {/* Overall + Time progress stacked */}
      <div className="flex flex-col gap-1">
        {/* Overall progress */}
        <div className="flex justify-between items-baseline mb-1">
          <span className="text-xs font-semibold uppercase tracking-widest text-(--text-meta)">
            Общий прогресс
          </span>
          <span className="text-sm font-bold" style={{ color: 'var(--gold)' }}>
            <AnimatedNumber value={pct} format={n => `${n.toFixed(2)}%`} />
          </span>
        </div>
        <SegmentedBar max={max} prev={prevPts} today={delta.total} height={14} />
        <div className="flex justify-between text-xs font-mono text-(--text-meta) mb-2">
          <span>
            <AnimatedNumber
              value={pts}
              format={n => Math.round(n).toLocaleString('ru')}
            />
            {' / '}
            {max.toLocaleString('ru')}
          </span>
          {delta.total > 0 && (
            <span style={{ color: 'var(--emerald-bright)' }}>
              +<AnimatedNumber
                value={delta.total}
                format={n => Math.round(n).toLocaleString('ru')}
              />{' '}сегодня
            </span>
          )}
        </div>

        {/* Time progress */}
        <SegmentedBar
          max={SEASON_DURATION}
          prev={timeElapsed}
          today={0}
          height={8}
          variant="time"
        />
        <div className="flex justify-end text-xs font-mono" style={{ color: '#ef4444', opacity: 0.7 }}>
          {timePct.toFixed(2)}% времени прошло
        </div>
      </div>

      {/* Chapters */}
      <div className="flex flex-col gap-3">
        {sortedChapters.map(chapter => (
          <ChapterRow
            key={chapter.id}
            chapter={chapter}
            todayDelta={delta.perChapter.get(chapter.id) ?? 0}
          />
        ))}
      </div>
    </div>
  )
}
