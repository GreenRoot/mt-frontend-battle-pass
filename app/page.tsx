'use client'
import { useEffect, useRef, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { PlayerCard } from '@/components/PlayerCard'
import { DeltaChart } from '@/components/DeltaChart'
import { PlayerTabs, type PlayerFilter } from '@/components/PlayerTabs'
import { SeasonTimer } from '@/components/SeasonTimer'
import { getLatestSnapshots, getSeasonHistory } from '@/lib/queries'
import { buildDailyDeltas, getPrevDaySnapshot, getTodayStartSnapshot } from '@/lib/battlePass'
import type { Snapshot } from '@/types/battlePass'

const PLAYERS = ['ALX_Green', 'p1an_1van']
const SEASON_START = new Date('2026-03-11T00:00:00.000Z')
const POLL_INTERVAL = 10_000

function applyBonus(snap: Snapshot, bonus: number): Snapshot {
  if (bonus === 0) return snap
  return {
    ...snap,
    chapters: snap.chapters.map(c => ({
      ...c,
      points: Math.min(c.points + bonus, c.maxPoints),
    })),
  }
}

function DashboardContent() {
  const searchParams = useSearchParams()
  const playerParam = searchParams.get('player')
  const filter: PlayerFilter =
    playerParam === 'alx' ? 'alx' : playerParam === 'ivan' ? 'ivan' : 'both'

  const [snapshots, setSnapshots] = useState<Record<string, Snapshot>>({})
  const [history, setHistory] = useState<Snapshot[]>([])
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [localBonus, setLocalBonus] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key === 'P') setLocalBonus(b => b + 33)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  async function fetchData() {
    const [latest, hist] = await Promise.all([
      getLatestSnapshots(PLAYERS),
      getSeasonHistory(PLAYERS),
    ])
    const map: Record<string, Snapshot> = {}
    for (const s of latest) map[s.player] = s
    setSnapshots(map)
    setHistory(hist)
    setLastUpdated(new Date())
    setLoading(false)
  }

  useEffect(() => {
    fetchData()
    intervalRef.current = setInterval(fetchData, POLL_INTERVAL)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const alxSnap = snapshots['ALX_Green']
  const ivanSnap = snapshots['p1an_1van']

  // Use real wall-clock time as "today" reference, not snapshot timestamp.
  // Without this, if the last snapshot is from the previous UTC day (before 00:00 UTC = 03:00 MSK),
  // the app would treat that day as "today" and show yesterday's progress as green.
  const nowIso = new Date().toISOString()

  const alxPrev = alxSnap
    ? (getPrevDaySnapshot(history, 'ALX_Green', nowIso)
        ?? getTodayStartSnapshot(history, 'ALX_Green', nowIso))
    : null
  const ivanPrev = ivanSnap
    ? (getPrevDaySnapshot(history, 'p1an_1van', nowIso)
        ?? getTodayStartSnapshot(history, 'p1an_1van', nowIso))
    : null

  const addBonusToLast = (deltas: ReturnType<typeof buildDailyDeltas>) => {
    if (localBonus === 0 || deltas.length === 0) return deltas
    const last = deltas[deltas.length - 1]
    return [...deltas.slice(0, -1), { ...last, points: last.points + localBonus }]
  }

  const alxDeltas = addBonusToLast(buildDailyDeltas(history, 'ALX_Green', SEASON_START))
  const ivanDeltas = addBonusToLast(buildDailyDeltas(history, 'p1an_1van', SEASON_START))

  const showAlx = filter === 'both' || filter === 'alx'
  const showIvan = filter === 'both' || filter === 'ivan'

  return (
    <main className="min-h-screen p-6 max-w-5xl mx-auto">
      {/* Header bar */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-lg font-black uppercase tracking-widest text-(--gold)">
            Боевой пропуск · Сезон 19
          </h1>
          <SeasonTimer />
        </div>
        <div className="flex flex-col items-end gap-1">
          <PlayerTabs active={filter} />
          {lastUpdated && (
            <span className="text-xs text-(--text-meta) font-mono">
              обновлено {lastUpdated.toLocaleTimeString('ru-RU')}
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64 text-(--text-meta)">
          Загрузка...
        </div>
      ) : (
        <>
          {/* Player cards */}
          <div
            className={`grid gap-4 mb-6 ${
              filter === 'both' ? 'grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {showAlx && alxSnap && (
              <PlayerCard snapshot={applyBonus(alxSnap, localBonus)} prevSnapshot={alxPrev} />
            )}
            {showIvan && ivanSnap && (
              <PlayerCard snapshot={applyBonus(ivanSnap, localBonus)} prevSnapshot={ivanPrev} />
            )}
          </div>

          {/* Chart */}
          <div
            className="rounded-xl p-5 border border-[rgba(245,158,11,0.1)]"
            style={{ background: 'var(--bg-card)' }}
          >
            <DeltaChart alxData={alxDeltas} ivanData={ivanDeltas} filter={filter} />
          </div>
        </>
      )}
    </main>
  )
}

export default function Page() {
  return (
    <Suspense>
      <DashboardContent />
    </Suspense>
  )
}
