'use client'
import { useEffect, useRef, memo } from 'react'

const SEG_W = 2
const SEG_GAP = 1
const SEG_UNIT = SEG_W + SEG_GAP

interface Props {
  max: number
  prev: number
  today: number
  height?: number
  variant?: 'default' | 'time'
}

export const SegmentedBar = memo(function SegmentedBar({
  max, prev, today, height = 14, variant = 'default',
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number | null>(null)
  const animProgressRef = useRef(1)
  const prevTodayRef = useRef(today)

  // Always-current props for draw()
  const propsRef = useRef({ max, prev, today, variant })
  propsRef.current = { max, prev, today, variant }

  function draw(emeraldProgress: number) {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return

    const dpr = window.devicePixelRatio || 1
    const W = wrap.clientWidth - 6  // 3px padding each side
    const H = height - 4            // 2px padding each side
    if (W <= 0 || H <= 0) return

    const cw = Math.round(W * dpr)
    const ch = Math.round(H * dpr)
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw
      canvas.height = ch
      canvas.style.width = `${W}px`
      canvas.style.height = `${H}px`
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)

    const { max, prev, today, variant } = propsRef.current
    const n = Math.floor(W / SEG_UNIT)
    const prevN = max > 0 ? Math.min(Math.round((prev / max) * n), n) : 0
    const todayN = max > 0 ? Math.min(Math.round((today / max) * n), n - prevN) : 0
    const lastIdx = prevN + todayN - 1

    const filledDim   = variant === 'time' ? '#991b1b' : '#c47f17'
    const filledBright = variant === 'time' ? '#ef4444' : '#fbbf24'
    const filledGlow  = variant === 'time' ? 'rgba(239,68,68,0.9)' : 'rgba(251,191,36,0.9)'
    const emDim   = '#059669'
    const emBright = '#34d399'
    const emGlow  = 'rgba(52,211,153,0.9)'

    ctx.shadowBlur = 0

    for (let i = 0; i < n; i++) {
      const x = i * SEG_UNIT
      const isLast = i === lastIdx
      const isGold = i < prevN
      const isEm = i >= prevN && i < prevN + todayN

      if (isEm) {
        const pos = (i - prevN) / Math.max(todayN - 1, 1)
        if (pos > emeraldProgress) continue
        if (isLast) {
          ctx.shadowBlur = 6 * dpr
          ctx.shadowColor = emGlow
          ctx.fillStyle = emBright
        } else {
          ctx.shadowBlur = 0
          ctx.fillStyle = emDim
        }
      } else if (isGold) {
        if (isLast) {
          ctx.shadowBlur = 6 * dpr
          ctx.shadowColor = filledGlow
          ctx.fillStyle = filledBright
        } else {
          ctx.shadowBlur = 0
          ctx.fillStyle = filledDim
        }
      } else {
        ctx.shadowBlur = 0
        ctx.fillStyle = '#131e30'
      }

      ctx.fillRect(x, 0, SEG_W, H)
    }
  }

  function startAnim() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    animProgressRef.current = 0
    const t0 = performance.now()
    const DURATION = 500

    const step = (now: number) => {
      const t = Math.min((now - t0) / DURATION, 1)
      const eased = 1 - Math.pow(1 - t, 2)
      animProgressRef.current = eased
      draw(eased)
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step)
      }
    }
    rafRef.current = requestAnimationFrame(step)
  }

  // Mount: resize observer + initial paint
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const ro = new ResizeObserver(() => draw(animProgressRef.current))
    ro.observe(wrap)
    startAnim()
    return () => {
      ro.disconnect()
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Prop changes: re-animate on today change, else redraw
  useEffect(() => {
    if (today !== prevTodayRef.current) {
      prevTodayRef.current = today
      startAnim()
    } else {
      draw(animProgressRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [max, prev, today, variant])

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
        alignItems: 'center',
      }}
    >
      <canvas ref={canvasRef} style={{ display: 'block' }} />
    </div>
  )
})
