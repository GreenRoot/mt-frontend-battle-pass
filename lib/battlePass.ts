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

// MSK = UTC+3
function toMskDate(isoString: string): string {
  const ms = new Date(isoString).getTime() + 3 * 60 * 60 * 1000
  return new Date(ms).toISOString().slice(0, 10)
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

  // Group by MSK day, keeping the last snapshot of each day
  const byDay = new Map<string, Snapshot>()
  for (const snap of playerSnaps) {
    byDay.set(toMskDate(snap.created_at), snap)
  }
  const days = Array.from(byDay.entries()).sort(([a], [b]) => a.localeCompare(b))

  const firstDateStr = days[0][0]
  const firstTotal = totalPoints(days[0][1]).pts

  const seasonStartStr = seasonStart.toISOString().slice(0, 10)
  const msPerDay = 24 * 60 * 60 * 1000
  const daysCount = Math.max(
    1,
    Math.round(
      (new Date(firstDateStr).getTime() - new Date(seasonStartStr).getTime()) / msPerDay,
    ) + 1,
  )
  const dailyAvg = Math.round(firstTotal / daysCount)

  const result: DailyDelta[] = []

  // Fill days before first snapshot with average
  for (let i = 0; i < daysCount - 1; i++) {
    const d = new Date(new Date(seasonStartStr).getTime() + i * msPerDay)
    result.push({ date: d.toISOString().slice(0, 10), points: dailyAvg })
  }

  // First snapshot day gets the average
  result.push({ date: days[0][0], points: dailyAvg })

  // Subsequent days: delta between consecutive days
  for (let i = 1; i < days.length; i++) {
    const delta = Math.max(
      0,
      totalPoints(days[i][1]).pts - totalPoints(days[i - 1][1]).pts,
    )
    result.push({ date: days[i][0], points: delta })
  }

  return result
}

// Returns the most recent snapshot from a previous calendar day (MSK), or null
export function getPrevDaySnapshot(
  history: Snapshot[],
  player: string,
  currentCreatedAt: string,
): Snapshot | null {
  const currentDay = toMskDate(currentCreatedAt)
  const playerSnaps = history
    .filter(s => s.player === player && toMskDate(s.created_at) < currentDay)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  return playerSnaps[0] ?? null
}
