import type { Snapshot } from '@/types/battlePass'

export const CHAPTER_ORDER = [191, 192, 193, 194]

export const CHAPTER_NAMES: Record<number, string> = {
  191: '108 минут',
  192: 'Лунная соната',
  193: 'Покорители космоса',
  194: 'Ключ на старт',
}

export function totalPoints(snapshot: Snapshot): { pts: number; max: number; pct: number } {
  const pts = snapshot.chapters.reduce((s, c) => s + c.points, 0)
  const max = snapshot.chapters.reduce((s, c) => s + c.maxPoints, 0)
  return { pts, max, pct: max > 0 ? (pts / max) * 100 : 0 }
}

export interface TodayDelta {
  total: number
  perChapter: Map<number, number>
}

export function getTodayDelta(current: Snapshot, prev: Snapshot | null): TodayDelta {
  const perChapter = new Map<number, number>()
  for (const chapter of current.chapters) {
    const prevChapter = prev?.chapters.find(c => c.id === chapter.id)
    const delta = prevChapter ? Math.max(0, chapter.points - prevChapter.points) : 0
    perChapter.set(chapter.id, delta)
  }
  const total = Array.from(perChapter.values()).reduce((s, v) => s + v, 0)
  return { total, perChapter }
}

export interface DailyDelta {
  date: string   // YYYY-MM-DD
  points: number
}

// WoT game day = UTC date (daily reset at 00:00 UTC = 03:00 MSK)
function toGameDate(isoString: string): string {
  return isoString.slice(0, 10)
}

export function buildDailyDeltas(
  snapshots: Snapshot[],
  player: string,
  seasonStart: Date,
): DailyDelta[] {
  const playerSnaps = snapshots
    .filter(s => s.player === player)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())

  if (playerSnaps.length === 0) return []

  // Group by game date (UTC), keeping first and last snapshot per day
  const byDay = new Map<string, { first: Snapshot; last: Snapshot }>()
  for (const snap of playerSnaps) {
    const d = toGameDate(snap.created_at)
    const existing = byDay.get(d)
    if (!existing) {
      byDay.set(d, { first: snap, last: snap })
    } else {
      byDay.set(d, { first: existing.first, last: snap })
    }
  }
  const days = Array.from(byDay.entries()).sort(([a], [b]) => a.localeCompare(b))

  const firstDayStr = days[0][0]
  const seasonStartStr = seasonStart.toISOString().slice(0, 10)
  const msPerDay = 24 * 60 * 60 * 1000

  // Historical days = season start up to (but not including) the first data day
  const historicalDays = Math.max(
    0,
    Math.round(
      (new Date(firstDayStr).getTime() - new Date(seasonStartStr).getTime()) / msPerDay,
    ),
  )

  const firstLastTotal = totalPoints(days[0][1].last).pts
  const dailyAvg = historicalDays > 0 ? Math.round(firstLastTotal / historicalDays) : 0

  const result: DailyDelta[] = []

  // Fill historical days with average
  for (let i = 0; i < historicalDays; i++) {
    const d = new Date(new Date(seasonStartStr).getTime() + i * msPerDay)
    result.push({ date: d.toISOString().slice(0, 10), points: dailyAvg })
  }

  // Each data day: within-day delta (last snapshot - first snapshot of that day)
  for (const [date, { first, last }] of days) {
    const delta = Math.max(0, totalPoints(last).pts - totalPoints(first).pts)
    result.push({ date, points: delta })
  }

  return result
}

// Returns the most recent snapshot from a previous calendar day (UTC game day), or null
export function getPrevDaySnapshot(
  history: Snapshot[],
  player: string,
  currentCreatedAt: string,
): Snapshot | null {
  const currentDay = toGameDate(currentCreatedAt)
  const playerSnaps = history
    .filter(s => s.player === player && toGameDate(s.created_at) < currentDay)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  return playerSnaps[0] ?? null
}

// Returns the earliest snapshot from the same calendar day (UTC game day), or null
export function getTodayStartSnapshot(
  history: Snapshot[],
  player: string,
  currentCreatedAt: string,
): Snapshot | null {
  const currentDay = toGameDate(currentCreatedAt)
  const playerSnaps = history
    .filter(s => s.player === player && toGameDate(s.created_at) === currentDay)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
  return playerSnaps[0] ?? null
}
