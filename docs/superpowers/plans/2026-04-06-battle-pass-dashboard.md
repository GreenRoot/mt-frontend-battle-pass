# Battle Pass Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a fully client-side Next.js 14 dashboard showing World of Tanks battle pass progression for two players, with 10-second polling, animated progress bars, and a daily delta chart.

**Architecture:** Single-page client app. `page.tsx` polls Supabase every 10 seconds and passes data down to display components. URL search param `?player=` controls which players are shown. All animations run via CSS keyframes + `requestAnimationFrame` — no animation library.

**Tech Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, `@supabase/supabase-js`, Recharts, Vitest + React Testing Library

---

## File Map

| File | Responsibility |
|------|----------------|
| `types/battlePass.ts` | `Chapter`, `Snapshot` type definitions |
| `lib/supabase.ts` | Supabase client singleton |
| `lib/queries.ts` | `getLatestSnapshots`, `getSeasonHistory` |
| `lib/battlePass.ts` | Pure functions: `totalPoints`, `buildDailyDeltas`, `getTodayDelta` |
| `lib/__tests__/battlePass.test.ts` | Unit tests for pure functions |
| `app/globals.css` | Base styles + `@keyframes` (fill-in, glow-pulse, border-flash) |
| `app/layout.tsx` | Root layout, Inter font, dark background |
| `app/page.tsx` | Polling loop, state, player filter, page layout |
| `components/AnimatedNumber.tsx` | Number that ease-out animates when value changes |
| `components/SegmentedBar.tsx` | 2px-segment bar: gold (prev) + emerald (today) |
| `components/ChapterRow.tsx` | Chapter label + `SegmentedBar` + points |
| `components/PlayerCard.tsx` | Nickname, overall bar, list of `ChapterRow` |
| `components/DeltaChart.tsx` | Recharts area chart of daily deltas for both players |
| `components/PlayerTabs.tsx` | Tabs synced to `?player=` URL param |
| `components/SeasonTimer.tsx` | Countdown to `2026-06-10T00:30:00Z` |
| `vitest.config.ts` | Vitest config with jsdom + `@` path alias |
| `vitest.setup.ts` | `@testing-library/jest-dom` import |

---

## Task 1: Scaffold Next.js Project

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `.env.local`

- [ ] **Step 1: Create Next.js app**

Run in `/Users/green/dev/mt-frontend-battle-pass`:
```bash
npx create-next-app@latest . \
  --typescript \
  --tailwind \
  --app \
  --no-src-dir \
  --import-alias "@/*" \
  --no-eslint \
  --yes
```
Expected: project scaffolded, `package.json` and `app/` created.

- [ ] **Step 2: Install additional dependencies**
```bash
npm install @supabase/supabase-js recharts
npm install -D vitest @vitejs/plugin-react jsdom \
  @testing-library/react @testing-library/jest-dom \
  @testing-library/user-event
```

- [ ] **Step 3: Create `.env.local`**

Create `.env.local` in project root:
```
NEXT_PUBLIC_SUPABASE_URL=https://grbaqqxioqusiwfrqaut.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_NwRf0sQUGGBrHc2rvgXfIw_lqHtfTpj
```

- [ ] **Step 4: Add test script to `package.json`**

In `package.json`, add to `"scripts"`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 5: Commit**
```bash
git init
git add -A
git commit -m "chore: scaffold Next.js project with dependencies"
```

---

## Task 2: Test Infrastructure

**Files:**
- Create: `vitest.config.ts`
- Create: `vitest.setup.ts`

- [ ] **Step 1: Create `vitest.config.ts`**
```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './vitest.setup.ts',
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})
```

- [ ] **Step 2: Create `vitest.setup.ts`**
```ts
import '@testing-library/jest-dom'
```

- [ ] **Step 3: Verify setup runs**
```bash
npm test
```
Expected: `No test files found` or `0 tests passed` — no errors.

- [ ] **Step 4: Commit**
```bash
git add vitest.config.ts vitest.setup.ts package.json
git commit -m "chore: add vitest + react testing library"
```

---

## Task 3: Types

**Files:**
- Create: `types/battlePass.ts`

- [ ] **Step 1: Create `types/battlePass.ts`**
```ts
export interface Chapter {
  id: number
  bought: boolean
  level: number
  maxLevel: number
  points: number
  maxPoints: number
  completed: boolean
}

export interface Snapshot {
  id: number
  created_at: string        // ISO datetime, e.g. "2026-04-06T10:00:00Z"
  player: string
  season_id: number         // e.g. 20260304
  season_num: number        // e.g. 19
  season_ends: number       // Unix timestamp
  current_chapter_id: number
  chapters: Chapter[]
}
```

- [ ] **Step 2: Commit**
```bash
git add types/
git commit -m "feat: add battle pass type definitions"
```

---

## Task 4: Pure Business Logic (TDD)

**Files:**
- Create: `lib/battlePass.ts`
- Create: `lib/__tests__/battlePass.test.ts`

- [ ] **Step 1: Write failing tests**

Create `lib/__tests__/battlePass.test.ts`:
```ts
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
    // chapter 1: 300-200=100, chapter 2: 150-100=50, total: 150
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
    // Two snaps same MSK day — should use the later one
    const snap1 = makeSnap([100], [500], 'ALX_Green', '2026-03-13T07:00:00.000Z')
    const snap2 = makeSnap([180], [500], 'ALX_Green', '2026-03-13T15:00:00.000Z')
    const seasonStart = new Date('2026-03-13T00:00:00.000Z')
    const result = buildDailyDeltas([snap1, snap2], 'ALX_Green', seasonStart)
    expect(result).toHaveLength(1)
    expect(result[0].points).toBe(180)
  })
})
```

- [ ] **Step 2: Run tests — verify they fail**
```bash
npm test
```
Expected: FAIL with `Cannot find module '../battlePass'`

- [ ] **Step 3: Create `lib/battlePass.ts`**
```ts
import type { Snapshot } from '@/types/battlePass'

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

  // Days from season start up to and including the first snapshot day
  const seasonStartStr = seasonStart.toISOString().slice(0, 10)
  const msPerDay = 24 * 60 * 60 * 1000
  const daysCount = Math.max(
    1,
    Math.round(
      (new Date(firstDateStr).getTime() - new Date(seasonStartStr).getTime()) / msPerDay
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

// Returns the snapshot from a previous calendar day (MSK), or null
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
```

- [ ] **Step 4: Run tests — verify they pass**
```bash
npm test
```
Expected: All tests PASS.

- [ ] **Step 5: Commit**
```bash
git add lib/battlePass.ts lib/__tests__/battlePass.test.ts
git commit -m "feat: add totalPoints, getTodayDelta, buildDailyDeltas with tests"
```

---

## Task 5: Supabase Client + Queries

**Files:**
- Create: `lib/supabase.ts`
- Create: `lib/queries.ts`

- [ ] **Step 1: Create `lib/supabase.ts`**
```ts
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
)
```

- [ ] **Step 2: Create `lib/queries.ts`**
```ts
import { supabase } from './supabase'
import type { Snapshot } from '@/types/battlePass'

export async function getLatestSnapshots(players: string[]): Promise<Snapshot[]> {
  const results = await Promise.all(
    players.map(player =>
      supabase
        .from('battle_pass_snapshots')
        .select('*')
        .eq('player', player)
        .order('created_at', { ascending: false })
        .limit(1)
        .single(),
    ),
  )
  return results.filter(r => r.data != null).map(r => r.data as Snapshot)
}

export async function getSeasonHistory(players: string[]): Promise<Snapshot[]> {
  const { data, error } = await supabase
    .from('battle_pass_snapshots')
    .select('*')
    .in('player', players)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data as Snapshot[]
}
```

- [ ] **Step 3: Commit**
```bash
git add lib/supabase.ts lib/queries.ts
git commit -m "feat: add supabase client and query functions"
```

---

## Task 6: Global CSS + Keyframes

**Files:**
- Modify: `app/globals.css`

- [ ] **Step 1: Replace `app/globals.css` with base styles and keyframes**
```css
@import "tailwindcss";

:root {
  --bg: #0c1220;
  --bg-card: #111827;
  --gold: #f59e0b;
  --gold-dim: #c47f17;
  --emerald: #059669;
  --emerald-bright: #34d399;
  --seg-empty: #131e30;
  --text-primary: #f1f5f9;
  --text-meta: #475569;
}

body {
  background: var(--bg);
  color: var(--text-primary);
  font-family: 'Inter', sans-serif;
}

/* Emerald segments fill in left-to-right */
@keyframes fill-in {
  from { opacity: 0; }
  to   { opacity: 1; }
}

/* Last segment glow pulse */
@keyframes glow-pulse-gold {
  0%, 100% { box-shadow: 0 0 5px rgba(251,191,36,0.9), 0 0 10px rgba(251,191,36,0.4); }
  50%       { box-shadow: 0 0 10px rgba(251,191,36,1),  0 0 20px rgba(251,191,36,0.7); }
}

@keyframes glow-pulse-emerald {
  0%, 100% { box-shadow: 0 0 5px rgba(52,211,153,0.9), 0 0 10px rgba(52,211,153,0.4); }
  50%       { box-shadow: 0 0 10px rgba(52,211,153,1),  0 0 20px rgba(52,211,153,0.7); }
}

/* Card border flash on data refresh */
@keyframes border-flash {
  0%   { border-color: rgba(245,158,11,0.8); }
  100% { border-color: rgba(245,158,11,0.1); }
}

.card-flash {
  animation: border-flash 3s ease-out forwards;
}

/* Animated number glow */
@keyframes num-glow {
  0%   { text-shadow: 0 0 8px rgba(245,158,11,0.9); }
  100% { text-shadow: none; }
}

.num-glow {
  animation: num-glow 3s ease-out forwards;
}
```

- [ ] **Step 2: Verify Next.js still builds**
```bash
npm run dev
```
Expected: server starts on `localhost:3000` without errors.

- [ ] **Step 3: Commit**
```bash
git add app/globals.css
git commit -m "feat: add CSS custom properties and animation keyframes"
```

---

## Task 7: AnimatedNumber Component

**Files:**
- Create: `components/AnimatedNumber.tsx`

- [ ] **Step 1: Create `components/AnimatedNumber.tsx`**
```tsx
'use client'
import { useEffect, useRef, useState } from 'react'

interface Props {
  value: number
  duration?: number
  className?: string
  format?: (n: number) => string
}

function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

export function AnimatedNumber({
  value,
  duration = 3000,
  className = '',
  format = (n) => Math.round(n).toString(),
}: Props) {
  const [display, setDisplay] = useState(value)
  const [glowing, setGlowing] = useState(false)
  const prevRef = useRef(value)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    const from = prevRef.current
    const to = value
    if (from === to) return

    setGlowing(false)
    // Force re-trigger glow animation
    requestAnimationFrame(() => setGlowing(true))

    const startTime = performance.now()
    const animate = (now: number) => {
      const elapsed = now - startTime
      const t = Math.min(elapsed / duration, 1)
      const eased = easeOut(t)
      setDisplay(from + (to - from) * eased)
      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate)
      } else {
        prevRef.current = to
        setGlowing(false)
      }
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(animate)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [value, duration])

  return (
    <span className={`${className} ${glowing ? 'num-glow' : ''}`}>
      {format(display)}
    </span>
  )
}
```

- [ ] **Step 2: Commit**
```bash
git add components/AnimatedNumber.tsx
git commit -m "feat: add AnimatedNumber component with ease-out animation"
```

---

## Task 8: SegmentedBar Component

**Files:**
- Create: `components/SegmentedBar.tsx`

- [ ] **Step 1: Create `components/SegmentedBar.tsx`**
```tsx
'use client'
import { useEffect, useRef, useState } from 'react'

const SEG_W = 2   // px
const SEG_GAP = 1 // px

interface Props {
  max: number
  prev: number   // points accumulated before today
  today: number  // points accumulated today
  height?: number
}

export function SegmentedBar({ max, prev, today, height = 14 }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  // Key changes when today increases, causing emerald segments to re-animate
  const [animKey, setAnimKey] = useState(0)
  const prevTodayRef = useRef(today)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (today !== prevTodayRef.current) {
      prevTodayRef.current = today
      setAnimKey(k => k + 1)
    }
  }, [today])

  if (width === 0) {
    return <div ref={wrapRef} style={{ width: '100%', height }} />
  }

  const n = Math.floor(width / (SEG_W + SEG_GAP))
  const prevN = max > 0 ? Math.min(Math.round((prev / max) * n), n) : 0
  const todayN = max > 0 ? Math.min(Math.round((today / max) * n), n - prevN) : 0
  const lastFilledIdx = prevN + todayN - 1

  return (
    <div
      ref={wrapRef}
      style={{
        width: '100%',
        height,
        background: '#080e18',
        borderRadius: 2,
        padding: '2px 3px',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'stretch',
        gap: SEG_GAP,
        overflow: 'hidden',
      }}
    >
      {Array.from({ length: n }, (_, i) => {
        const isLast = i === lastFilledIdx
        const isEmerald = i >= prevN && i < prevN + todayN
        const isGold = i < prevN

        let bg = 'var(--seg-empty)'
        let boxShadow = 'none'
        let animation = ''
        let animationDelay = ''
        let animationFillMode = ''
        let opacity: number | undefined

        if (isGold) {
          if (today === 0 && isLast) {
            bg = '#fbbf24'
            boxShadow = '0 0 5px rgba(251,191,36,0.95)'
            animation = 'glow-pulse-gold 1s ease-in-out 3'
          } else {
            bg = 'var(--gold-dim)'
            boxShadow = '0 0 2px rgba(196,127,23,0.4)'
          }
        } else if (isEmerald) {
          const segIndex = i - prevN
          bg = isLast ? 'var(--emerald-bright)' : 'var(--emerald)'
          boxShadow = isLast
            ? '0 0 5px rgba(52,211,153,0.95)'
            : '0 0 2px rgba(5,150,105,0.4)'
          opacity = 0
          animation = isLast
            ? 'fill-in 0.05s ease-out forwards, glow-pulse-emerald 1s ease-in-out 3s 3'
            : 'fill-in 0.05s ease-out forwards'
          animationDelay = `${(segIndex / Math.max(todayN, 1)) * 3000}ms`
          animationFillMode = 'forwards'
        }

        // Only emerald segments get animKey in their key so only they remount on today change.
        // Gold and empty segments keep a stable key to avoid flashing.
        const segKey = isEmerald ? `e-${animKey}-${i}` : `s-${i}`

        return (
          <div
            key={segKey}
            style={{
              width: SEG_W,
              minWidth: SEG_W,
              flexShrink: 0,
              borderRadius: 1,
              background: bg,
              boxShadow,
              opacity,
              animation: animation || undefined,
              animationDelay: animationDelay || undefined,
              animationFillMode: animationFillMode || undefined,
            }}
          />
        )
      })}
    </div>
  )
}
```

- [ ] **Step 2: Commit**
```bash
git add components/SegmentedBar.tsx
git commit -m "feat: add SegmentedBar with staggered fill animation"
```

---

## Task 9: SeasonTimer Component

**Files:**
- Create: `components/SeasonTimer.tsx`

- [ ] **Step 1: Create `components/SeasonTimer.tsx`**
```tsx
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
```

- [ ] **Step 2: Commit**
```bash
git add components/SeasonTimer.tsx
git commit -m "feat: add SeasonTimer countdown component"
```

---

## Task 10: PlayerTabs Component

**Files:**
- Create: `components/PlayerTabs.tsx`

- [ ] **Step 1: Create `components/PlayerTabs.tsx`**
```tsx
'use client'
import { useRouter, useSearchParams } from 'next/navigation'

export type PlayerFilter = 'both' | 'alx' | 'ivan'

const TABS: { value: PlayerFilter; label: string }[] = [
  { value: 'both', label: 'Оба' },
  { value: 'alx',  label: 'ALX' },
  { value: 'ivan', label: 'Ivan' },
]

interface Props {
  active: PlayerFilter
}

export function PlayerTabs({ active }: Props) {
  const router = useRouter()

  function handleClick(value: PlayerFilter) {
    const url = value === 'both' ? '/' : `/?player=${value}`
    router.push(url)
  }

  return (
    <div className="flex gap-1">
      {TABS.map(tab => (
        <button
          key={tab.value}
          onClick={() => handleClick(tab.value)}
          className={[
            'px-4 py-1.5 text-sm font-semibold uppercase tracking-widest transition-colors',
            active === tab.value
              ? 'text-[var(--gold)] border-b-2 border-[var(--gold)]'
              : 'text-[var(--text-meta)] border-b-2 border-transparent hover:text-[var(--text-primary)]',
          ].join(' ')}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}
```

- [ ] **Step 2: Commit**
```bash
git add components/PlayerTabs.tsx
git commit -m "feat: add PlayerTabs with URL sync"
```

---

## Task 11: ChapterRow Component

**Files:**
- Create: `components/ChapterRow.tsx`

- [ ] **Step 1: Create `components/ChapterRow.tsx`**
```tsx
import { SegmentedBar } from './SegmentedBar'
import { AnimatedNumber } from './AnimatedNumber'
import type { Chapter } from '@/types/battlePass'

interface Props {
  chapter: Chapter
  todayDelta: number
}

export function ChapterRow({ chapter, todayDelta }: Props) {
  const prevPoints = Math.max(0, chapter.points - todayDelta)

  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between items-baseline">
        <span className="text-xs font-semibold uppercase tracking-widest text-[var(--text-meta)]">
          Глава {chapter.id}
          {chapter.completed && (
            <span className="ml-2 text-[var(--gold)]">✓</span>
          )}
        </span>
        <span className="text-xs font-mono text-[var(--text-meta)]">
          <AnimatedNumber value={chapter.points} format={n => Math.round(n).toLocaleString('ru')} />
          {' / '}
          {chapter.maxPoints.toLocaleString('ru')}
        </span>
      </div>
      <SegmentedBar
        max={chapter.maxPoints}
        prev={prevPoints}
        today={todayDelta}
        height={12}
      />
    </div>
  )
}
```

- [ ] **Step 2: Commit**
```bash
git add components/ChapterRow.tsx
git commit -m "feat: add ChapterRow with SegmentedBar and AnimatedNumber"
```

---

## Task 12: DeltaChart Component

**Files:**
- Create: `components/DeltaChart.tsx`

- [ ] **Step 1: Create `components/DeltaChart.tsx`**
```tsx
'use client'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import type { DailyDelta } from '@/lib/battlePass'
import type { PlayerFilter } from './PlayerTabs'

interface Props {
  alxData: DailyDelta[]
  ivanData: DailyDelta[]
  filter: PlayerFilter
}

interface ChartPoint {
  date: string
  alx?: number
  ivan?: number
}

function mergeData(alx: DailyDelta[], ivan: DailyDelta[]): ChartPoint[] {
  const map = new Map<string, ChartPoint>()
  for (const d of alx)  map.set(d.date, { date: d.date, alx: d.points })
  for (const d of ivan) {
    const existing = map.get(d.date) ?? { date: d.date }
    map.set(d.date, { ...existing, ivan: d.points })
  }
  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date))
}

function formatDate(dateStr: string): string {
  const [, month, day] = dateStr.split('-')
  return `${parseInt(day)}.${parseInt(month)}`
}

export function DeltaChart({ alxData, ivanData, filter }: Props) {
  const data = mergeData(alxData, ivanData)

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-[var(--text-meta)] text-sm">
        Нет данных
      </div>
    )
  }

  return (
    <div className="w-full" style={{ height: 180 }}>
      <div className="text-xs font-semibold uppercase tracking-widest text-[var(--text-meta)] mb-3">
        Очки за день
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#059669" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#059669" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            tick={{ fill: '#374151', fontSize: 9 }}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fill: '#374151', fontSize: 9 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: '#111827',
              border: '1px solid #1e293b',
              borderRadius: 6,
              fontSize: 11,
              color: '#f1f5f9',
            }}
            labelFormatter={formatDate}
          />
          {(filter === 'both' || filter === 'alx') && (
            <Area
              type="monotone"
              dataKey="alx"
              name="ALX"
              stroke="#f59e0b"
              strokeWidth={1.5}
              fill="url(#goldGrad)"
              dot={false}
              activeDot={{ r: 4, fill: '#fbbf24' }}
              isAnimationActive
              animationDuration={3000}
              animationEasing="ease-out"
            />
          )}
          {(filter === 'both' || filter === 'ivan') && (
            <Area
              type="monotone"
              dataKey="ivan"
              name="Ivan"
              stroke="#059669"
              strokeWidth={1.5}
              fill="url(#emeraldGrad)"
              dot={false}
              activeDot={{ r: 4, fill: '#34d399' }}
              isAnimationActive
              animationDuration={3000}
              animationEasing="ease-out"
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
```

- [ ] **Step 2: Commit**
```bash
git add components/DeltaChart.tsx
git commit -m "feat: add DeltaChart with Recharts area lines"
```

---

## Task 13: PlayerCard Component

**Files:**
- Create: `components/PlayerCard.tsx`

- [ ] **Step 1: Create `components/PlayerCard.tsx`**
```tsx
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
      className={`rounded-xl p-5 flex flex-col gap-4 border transition-colors ${flashing ? 'card-flash' : 'border-[rgba(245,158,11,0.1)]'}`}
      style={{ background: 'var(--bg-card)' }}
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
            className="w-1.5 h-1.5 rounded-full"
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
            <AnimatedNumber
              value={pct}
              format={n => `${Math.round(n)}%`}
            />
          </span>
        </div>
        <SegmentedBar max={max} prev={prevPts} today={delta.total} height={14} />
        <div className="flex justify-between text-xs font-mono text-[var(--text-meta)]">
          <span>
            <AnimatedNumber value={pts} format={n => Math.round(n).toLocaleString('ru')} />
            {' / '}
            {max.toLocaleString('ru')}
          </span>
          {delta.total > 0 && (
            <span style={{ color: 'var(--emerald-bright)' }}>
              +<AnimatedNumber value={delta.total} format={n => Math.round(n).toLocaleString('ru')} /> сегодня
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
```

- [ ] **Step 2: Commit**
```bash
git add components/PlayerCard.tsx
git commit -m "feat: add PlayerCard with chapter rows and flash animation"
```

---

## Task 14: Main Page + Layout

**Files:**
- Modify: `app/page.tsx`
- Modify: `app/layout.tsx`

- [ ] **Step 1: Replace `app/layout.tsx`**
```tsx
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin', 'cyrillic'], weight: ['400', '600', '800', '900'] })

export const metadata: Metadata = {
  title: 'Battle Pass — Мир Танков',
  description: 'Прогресс боевого пропуска сезона 19',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
```

- [ ] **Step 2: Replace `app/page.tsx`**
```tsx
'use client'
import { useEffect, useRef, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { PlayerCard } from '@/components/PlayerCard'
import { DeltaChart } from '@/components/DeltaChart'
import { PlayerTabs, type PlayerFilter } from '@/components/PlayerTabs'
import { SeasonTimer } from '@/components/SeasonTimer'
import { getLatestSnapshots, getSeasonHistory } from '@/lib/queries'
import { buildDailyDeltas, getPrevDaySnapshot } from '@/lib/battlePass'
import type { Snapshot } from '@/types/battlePass'

const PLAYERS = ['ALX_Green', 'p1an_1van']
const SEASON_START = new Date('2026-03-11T00:00:00.000Z')
const POLL_INTERVAL = 10_000

function DashboardContent() {
  const searchParams = useSearchParams()
  const playerParam = searchParams.get('player')
  const filter: PlayerFilter =
    playerParam === 'alx' ? 'alx' : playerParam === 'ivan' ? 'ivan' : 'both'

  const [snapshots, setSnapshots] = useState<Record<string, Snapshot>>({})
  const [history, setHistory] = useState<Snapshot[]>([])
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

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
  }, [])

  const alxSnap = snapshots['ALX_Green']
  const ivanSnap = snapshots['p1an_1van']

  const alxPrev = alxSnap ? getPrevDaySnapshot(history, 'ALX_Green', alxSnap.created_at) : null
  const ivanPrev = ivanSnap ? getPrevDaySnapshot(history, 'p1an_1van', ivanSnap.created_at) : null

  const alxDeltas = buildDailyDeltas(history, 'ALX_Green', SEASON_START)
  const ivanDeltas = buildDailyDeltas(history, 'p1an_1van', SEASON_START)

  const showAlx = filter === 'both' || filter === 'alx'
  const showIvan = filter === 'both' || filter === 'ivan'

  return (
    <main className="min-h-screen p-6 max-w-5xl mx-auto">
      {/* Header bar */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-lg font-black uppercase tracking-widest text-[var(--gold)]">
            Боевой пропуск · Сезон 19
          </h1>
          <SeasonTimer />
        </div>
        <div className="flex flex-col items-end gap-1">
          <PlayerTabs active={filter} />
          {lastUpdated && (
            <span className="text-xs text-[var(--text-meta)] font-mono">
              обновлено {lastUpdated.toLocaleTimeString('ru-RU')}
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64 text-[var(--text-meta)]">
          Загрузка...
        </div>
      ) : (
        <>
          {/* Player cards */}
          <div className={`grid gap-4 mb-6 ${filter === 'both' ? 'grid-cols-2' : 'grid-cols-1 max-w-lg'}`}>
            {showAlx && alxSnap && (
              <PlayerCard snapshot={alxSnap} prevSnapshot={alxPrev} />
            )}
            {showIvan && ivanSnap && (
              <PlayerCard snapshot={ivanSnap} prevSnapshot={ivanPrev} />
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
```

- [ ] **Step 3: Run development server and verify it works**
```bash
npm run dev
```
Open `http://localhost:3000` — should see the dashboard loading data from Supabase.

- [ ] **Step 4: Check player filter URLs work**

Open `http://localhost:3000/?player=alx` — should show only ALX_Green card.
Open `http://localhost:3000/?player=ivan` — should show only p1an_1van card.
Open `http://localhost:3000` — should show both cards side by side.

- [ ] **Step 5: Verify polling**

Wait 10 seconds — the "обновлено" timestamp should tick forward.

- [ ] **Step 6: Final commit**
```bash
git add app/page.tsx app/layout.tsx
git commit -m "feat: add main page with polling, player filter, and full layout"
```

---

## Task 15: Production Build Verification

- [ ] **Step 1: Run full test suite**
```bash
npm test
```
Expected: all tests PASS.

- [ ] **Step 2: Run production build**
```bash
npm run build
```
Expected: build completes without errors or type errors.

- [ ] **Step 3: Final commit if any fixes needed**
```bash
git add -A
git commit -m "fix: resolve any build-time type errors"
```
