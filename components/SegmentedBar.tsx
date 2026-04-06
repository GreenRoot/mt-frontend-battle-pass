'use client'
import { useEffect, useRef, useState } from 'react'

const SEG_W = 2   // px
const SEG_GAP = 1 // px

interface Props {
  max: number
  prev: number   // points accumulated before today
  today: number  // points accumulated today
  height?: number
  variant?: 'default' | 'time'  // 'time' uses red segments instead of gold
}

export function SegmentedBar({ max, prev, today, height = 14, variant = 'default' }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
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
        let animation: string | undefined
        let opacity: number | undefined

        if (isGold) {
          if (variant === 'time') {
            if (today === 0 && isLast) {
              bg = '#ef4444'
              boxShadow = '0 0 5px rgba(239,68,68,0.95)'
              animation = 'glow-pulse-red 1s ease-in-out 0ms 3 normal forwards'
            } else {
              bg = '#991b1b'
              boxShadow = '0 0 2px rgba(153,27,27,0.4)'
            }
          } else if (today === 0 && isLast) {
            bg = '#fbbf24'
            boxShadow = '0 0 5px rgba(251,191,36,0.95)'
            animation = 'glow-pulse-gold 1s ease-in-out 0ms 3 normal forwards'
          } else {
            bg = 'var(--gold-dim)'
            boxShadow = '0 0 2px rgba(196,127,23,0.4)'
          }
        } else if (isEmerald) {
          const segIndex = i - prevN
          const delay = Math.round((segIndex / Math.max(todayN, 1)) * 3000)
          bg = isLast ? 'var(--emerald-bright)' : 'var(--emerald)'
          boxShadow = isLast
            ? '0 0 5px rgba(52,211,153,0.95)'
            : '0 0 2px rgba(5,150,105,0.4)'
          opacity = 0
          // Embed delay and fill-mode into the shorthand — no separate animationDelay/animationFillMode
          animation = isLast
            ? `fill-in 0.05s ease-out ${delay}ms 1 normal forwards, glow-pulse-emerald 1s ease-in-out ${delay + 3000}ms 3 normal forwards`
            : `fill-in 0.05s ease-out ${delay}ms 1 normal forwards`
        }

        // Only emerald segments get animKey so only they remount when today changes.
        // Gold/empty segments keep stable keys to avoid flashing.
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
              animation,
            }}
          />
        )
      })}
    </div>
  )
}
