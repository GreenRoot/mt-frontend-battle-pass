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
