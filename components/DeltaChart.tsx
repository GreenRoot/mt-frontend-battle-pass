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
      <div className="flex items-center justify-center h-32 text-(--text-meta) text-sm">
        Нет данных
      </div>
    )
  }

  return (
    <div className="w-full" style={{ height: 180 }}>
      <div className="text-xs font-semibold uppercase tracking-widest text-(--text-meta) mb-3">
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
            labelFormatter={(label) => formatDate(String(label))}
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
