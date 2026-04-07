'use client'
import { useEffect, useRef } from 'react'

interface Props {
  value: number
  duration?: number
  className?: string
  format?: (n: number) => string
}

export function AnimatedNumber({
  value,
  duration = 800,
  className = '',
  format = (n) => Math.round(n).toString(),
}: Props) {
  const spanRef = useRef<HTMLSpanElement>(null)
  const fromRef = useRef(value)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    const from = fromRef.current
    const to = value
    if (from === to) return

    const span = spanRef.current
    if (span) {
      span.style.animation = 'none'
      // Restart glow animation on next frame
      requestAnimationFrame(() => {
        if (span) span.style.animation = `num-glow ${duration}ms ease-out forwards`
      })
    }

    const t0 = performance.now()
    const tick = (now: number) => {
      const t = Math.min((now - t0) / duration, 1)
      const eased = 1 - Math.pow(1 - t, 3)
      const cur = from + (to - from) * eased
      if (span) span.textContent = format(cur)
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        fromRef.current = to
        if (span) span.textContent = format(to)
      }
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(tick)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [value, duration, format])

  return (
    <span ref={spanRef} className={className}>
      {format(value)}
    </span>
  )
}
