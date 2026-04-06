'use client'
import { useEffect, useRef, useState } from 'react'
import { ChapterRow } from './ChapterRow'
import { SegmentedBar } from './SegmentedBar'
import { AnimatedNumber } from './AnimatedNumber'
import { totalPoints, getTodayDelta } from '@/lib/battlePass'
import type { Snapshot } from '@/types/battlePass'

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

  useEffect(() => {
    if (snapshot.id !== prevIdRef.current) {
      prevIdRef.current = snapshot.id
      setFlashing(false)
      requestAnimationFrame(() => setFlashing(true))
      const t = setTimeout(() => setFlashing(false), 3000)
      return () => clearTimeout(t)
    }
  }, [snapshot.id])

  const bought = snapshot.chapters.some(c => c.bought)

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
          <h2 className="text-2xl font-black tracking-tight text-[var(--text-primary)]">
            {snapshot.player}
          </h2>
          <span className="text-xs font-semibold uppercase tracking-widest text-[var(--text-meta)]">
            S{snapshot.season_num}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span
            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{ background: bought ? 'var(--gold)' : 'var(--text-meta)' }}
          />
          <span className="text-xs font-semibold uppercase tracking-widest text-[var(--text-meta)]">
            {bought ? 'Боевой пропуск куплен' : 'Без пропуска'}
          </span>
        </div>
      </div>

      {/* Overall progress */}
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between items-baseline">
          <span className="text-xs font-semibold uppercase tracking-widest text-[var(--text-meta)]">
            Общий прогресс
          </span>
          <span className="text-sm font-bold" style={{ color: 'var(--gold)' }}>
            <AnimatedNumber value={pct} format={n => `${Math.round(n)}%`} />
          </span>
        </div>
        <SegmentedBar max={max} prev={prevPts} today={delta.total} height={14} />
        <div className="flex justify-between text-xs font-mono text-[var(--text-meta)]">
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
      </div>

      {/* Chapters */}
      <div className="flex flex-col gap-3">
        {snapshot.chapters.map(chapter => (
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
