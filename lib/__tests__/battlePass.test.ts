import { describe, it, expect } from 'vitest'
import { totalPoints, buildDailyDeltas, getTodayDelta } from '../battlePass'
import type { Snapshot } from '@/types/battlePass'

function makeSnap(
  pts: number[],
  maxPts: number[],
  player = 'ALX_Green',
  createdAt = '2026-04-06T10:00:00.000Z'
): Snapshot {
  return {
    id: 1,
    created_at: createdAt,
    player,
    season_id: 20260304,
    season_num: 19,
    season_ends: 1749514200,
    current_chapter_id: 1,
    chapters: pts.map((p, i) => ({
      id: i + 1,
      bought: true,
      level: 0,
      maxLevel: 50,
      points: p,
      maxPoints: maxPts[i],
      completed: p >= maxPts[i],
    })),
  }
}

describe('totalPoints', () => {
  it('sums points and maxPoints across all chapters', () => {
    const snap = makeSnap([100, 200, 50], [500, 500, 500])
    expect(totalPoints(snap)).toEqual({
      pts: 350,
      max: 1500,
      pct: (350 / 1500) * 100,
    })
  })

  it('returns pct=0 when max is 0', () => {
    const snap = makeSnap([], [])
    expect(totalPoints(snap).pct).toBe(0)
  })
})

describe('getTodayDelta', () => {
  it('returns delta per chapter between two snapshots', () => {
    const curr = makeSnap([300, 150], [500, 500])
    const prev = makeSnap([200, 100], [500, 500])
    const delta = getTodayDelta(curr, prev)
    expect(delta.total).toBe(150)
    expect(delta.perChapter.get(1)).toBe(100)
    expect(delta.perChapter.get(2)).toBe(50)
  })

  it('returns zero delta when prevSnapshot is null', () => {
    const curr = makeSnap([300], [500])
    const delta = getTodayDelta(curr, null)
    expect(delta.total).toBe(0)
    expect(delta.perChapter.get(1)).toBe(0)
  })

  it('clamps negative deltas to 0', () => {
    const curr = makeSnap([100], [500])
    const prev = makeSnap([200], [500])
    const delta = getTodayDelta(curr, prev)
    expect(delta.total).toBe(0)
    expect(delta.perChapter.get(1)).toBe(0)
  })
})

describe('buildDailyDeltas', () => {
  it('distributes first snapshot points evenly before first snapshot day', () => {
    // 500 total points, first snap on Mar 13 = 3 days (Mar 11, 12, 13)
    const snap = makeSnap([300, 200], [500, 500], 'ALX_Green', '2026-03-13T10:00:00.000Z')
    const seasonStart = new Date('2026-03-11T00:00:00.000Z')
    const result = buildDailyDeltas([snap], 'ALX_Green', seasonStart)
    expect(result).toHaveLength(3)
    const avg = Math.round(500 / 3)
    expect(result[0].date).toBe('2026-03-11')
    expect(result[0].points).toBe(avg)
    expect(result[2].date).toBe('2026-03-13')
    expect(result[2].points).toBe(avg)
  })

  it('computes deltas between consecutive snapshot days', () => {
    const snap1 = makeSnap([100], [500], 'ALX_Green', '2026-03-13T08:00:00.000Z')
    const snap2 = makeSnap([150], [500], 'ALX_Green', '2026-03-14T08:00:00.000Z')
    const seasonStart = new Date('2026-03-13T00:00:00.000Z')
    const result = buildDailyDeltas([snap1, snap2], 'ALX_Green', seasonStart)
    const mar13 = result.find(r => r.date === '2026-03-13')!
    const mar14 = result.find(r => r.date === '2026-03-14')!
    expect(mar13.points).toBe(100)
    expect(mar14.points).toBe(50)
  })

  it('returns [] when no snapshots for the given player', () => {
    const snap = makeSnap([100], [500], 'ALX_Green')
    const result = buildDailyDeltas([snap], 'p1an_1van', new Date('2026-03-11'))
    expect(result).toHaveLength(0)
  })

  it('uses the last snapshot per calendar day (MSK)', () => {
    const snap1 = makeSnap([100], [500], 'ALX_Green', '2026-03-13T07:00:00.000Z')
    const snap2 = makeSnap([180], [500], 'ALX_Green', '2026-03-13T15:00:00.000Z')
    const seasonStart = new Date('2026-03-13T00:00:00.000Z')
    const result = buildDailyDeltas([snap1, snap2], 'ALX_Green', seasonStart)
    expect(result).toHaveLength(1)
    expect(result[0].points).toBe(180)
  })
})
