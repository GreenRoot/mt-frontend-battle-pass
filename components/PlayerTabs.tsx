'use client'
import { useRouter } from 'next/navigation'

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
