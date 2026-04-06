# Battle Pass Dashboard — Design Spec

**Date:** 2026-04-06  
**Project:** mt-frontend-battle-pass  
**Players:** ALX_Green, p1an_1van  
**Game:** World of Tanks

---

## Overview

Single-page Next.js application displaying World of Tanks battle pass progression for two players. Fully client-side, polling Supabase every 10 seconds for fresh data.

---

## Visual Style

- **Theme:** Dark with gold accents
- **Background:** `#0c1220` (deep navy-black)
- **Primary accent:** Gold (`#f59e0b` / `#fbbf24`)
- **Today's progress:** Emerald (`#059669` / `#34d399`)
- **Typography:** Inter (900 for nicknames, 600 for metadata)
- **Nickname:** Large, white (`#f1f5f9`), Inter 900
- **Metadata:** Small, uppercase, muted gray (`#475569`), letter-spacing

---

## Layout

### Page Structure

```
[ PlayerTabs: Оба | ALX | Ivan ]
[ SeasonTimer: обратный отсчёт до 10 июня ]

[ PlayerCard: ALX_Green ]  [ PlayerCard: p1an_1van ]   ← side-by-side grid

[ DeltaChart: линейный график, обе линии ]
```

When a single player is selected via tab/URL, the opposite card is hidden and the chart shows only that player's line.

### URL Behaviour

| URL | View |
|-----|------|
| `/` | Both players |
| `/?player=alx` | ALX_Green only |
| `/?player=ivan` | p1an_1van only |

`PlayerTabs` calls `router.push()` on click; view reads `useSearchParams()`.

---

## Components

### `PlayerCard`

Props: `snapshot: Snapshot`, `prevSnapshot: Snapshot | null`

Displays:
1. Nickname (Inter 900, white)
2. Meta row: season number, `bought` status (купил / не купил)
3. Overall progress bar (all chapters combined) with label
4. List of chapter rows (`ChapterRow` per chapter)

The "today delta" per chapter is `chapter.points - prevChapter.points` where `prevChapter` is the matching chapter (by `id`) from the most recent snapshot taken on a previous calendar day (Europe/Moscow timezone). The overall bar's today delta is the sum of all chapter deltas. If no previous snapshot exists, all deltas = 0. The page computes `prevSnapshot` before passing it to `PlayerCard`.

### `ChapterRow`

Props: `chapter: Chapter`, `todayDelta: number`

Displays chapter name/number, `SegmentedBar`, and points label (`680 / 1 000`).

### `SegmentedBar`

Props: `max: number`, `prev: number`, `today: number`

- Renders N segments of 2px width with 1px gap
- N is computed dynamically via `ResizeObserver` on the container width
- Segment colours:
  - `0..prev-1` — gold (`#c47f17`), last gold segment brighter (`#fbbf24`) if no today
  - `prev..prev+today-1` — emerald (`#059669`), last emerald segment brighter (`#34d399`) + glow
  - rest — empty (`#131e30`)
- On data update: new emerald segments animate in left-to-right over 3 seconds total, each segment's `animation-delay` = `(i / greenCount) * 3000ms`
- Last segment: `glow-pulse` keyframe, 3 cycles × 1s after fill animation completes

### `AnimatedNumber`

Props: `value: number`, `duration?: number` (default 3000ms)

Uses `requestAnimationFrame` to interpolate from previous value to new value over 3000ms with ease-out easing. On increase, applies a brief gold/emerald text glow via a CSS class toggled for the duration.

### `DeltaChart`

Library: **Recharts** (`LineChart`)

- X axis: dates from 2026-03-11 to today
- Y axis: points earned that day
- ALX line: gold (`#f59e0b`), area fill with gold gradient
- Ivan line: emerald (`#059669`), area fill with emerald gradient
- Today's point highlighted with a dot
- Recharts built-in animation on mount; on data update, new point animates in

### `PlayerTabs`

Three buttons: `Оба` / `ALX` / `Ivan`. Active tab highlighted with gold border-bottom. On click: `router.push('/?player=...')`. Reads current tab from `useSearchParams()`.

### `SeasonTimer`

Counts down to `2026-06-10T00:30:00Z` (3:30 МСК). Updates every second via `setInterval`. Displays `ДД дн. ЧЧ:ММ:СС`.

---

## Data Layer

### `lib/supabase.ts`

```ts
import { createClient } from '@supabase/supabase-js'
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)
```

### `lib/queries.ts`

```ts
// Latest snapshot per player
getLatestSnapshots(players: string[]): Promise<Snapshot[]>

// Full history for the season (for chart)
getSeasonHistory(players: string[]): Promise<Snapshot[]>
```

### `lib/battlePass.ts`

```ts
// Sum points across all chapters
totalPoints(snapshot: Snapshot): { pts: number, max: number, pct: number }

// Build daily delta series for the chart
// - Before first real snapshot: distribute totalPoints evenly from 2026-03-11
// - After first snapshot: delta between consecutive snapshots grouped by calendar day (MSK)
buildDailyDeltas(
  snapshots: Snapshot[],
  player: string,
  seasonStart: Date  // 2026-03-11
): { date: string, points: number }[]
```

---

## Polling & State (`page.tsx`)

```ts
// State
snapshots: Record<string, Snapshot>   // keyed by player name
history:   Record<string, Snapshot[]> // keyed by player name
loading:   boolean
lastUpdated: Date | null

// On mount + every 10 seconds:
1. Fetch latest snapshots for both players
2. Fetch full season history for both players
3. Update state → triggers AnimatedNumber and SegmentedBar animations
4. Flash card border (gold → fade over 3s) to indicate refresh
```

History is re-fetched every 10 seconds alongside snapshots — the dataset is small (one row per day per player) so the query is cheap.

---

## Animations Summary

| Element | Trigger | Duration | Effect |
|---------|---------|----------|--------|
| `AnimatedNumber` | value changes | 3000ms | ease-out counter interpolation + text glow |
| `SegmentedBar` new segments | today delta increases | 3000ms | segments fill left-to-right with staggered delay |
| Last segment glow | after fill | 3×1s | `glow-pulse` keyframe |
| Card border flash | any data refresh | 3000ms | gold border → fade to transparent |
| `DeltaChart` new point | data refresh | Recharts default | line extends to new point |

---

## Season Parameters

| Parameter | Value |
|-----------|-------|
| Season start | 2026-03-11 |
| Season end | 2026-06-10 03:30 MSK (`2026-06-10T00:30:00Z`) |
| Season number | 19 |
| Players | `ALX_Green`, `p1an_1van` |
| Supabase table | `battle_pass_snapshots` |

---

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=https://grbaqqxioqusiwfrqaut.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_NwRf0sQUGGBrHc2rvgXfIw_lqHtfTpj
```

---

## Dependencies

```
next, react, react-dom          (Next.js 14)
typescript
tailwindcss
@supabase/supabase-js
recharts                        (chart)
```

No additional animation libraries — all animations via CSS keyframes + `requestAnimationFrame`.
