import { SegmentedBar } from './SegmentedBar'
import { AnimatedNumber } from './AnimatedNumber'
import { CHAPTER_NAMES } from '@/lib/battlePass'
import type { Chapter } from '@/types/battlePass'

interface Props {
  chapter: Chapter
  todayDelta: number
}

export function ChapterRow({ chapter, todayDelta }: Props) {
  const prevPoints = Math.max(0, chapter.points - todayDelta)
  const name = CHAPTER_NAMES[chapter.id] ?? `Глава ${chapter.id}`

  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between items-baseline">
        <span className="text-xs font-semibold uppercase tracking-widest text-(--text-meta)">
          {name}
          {chapter.completed && (
            <span className="ml-2 text-(--gold)">✓</span>
          )}
        </span>
        <span className="text-xs font-mono text-(--text-meta)">
          <AnimatedNumber
            value={chapter.points}
            format={n => Math.round(n).toLocaleString('ru')}
          />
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
