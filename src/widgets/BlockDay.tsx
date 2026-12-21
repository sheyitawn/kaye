import { useState } from 'react'

export interface BlockDayParams {
  day?: '2h' | 'full'
}

type Seg = { label: string; minutes: number; color: string }

const C = {
  review: 'var(--accent)',
  learn: 'var(--deep)',
  practice: 'var(--primary)',
  broad: 'var(--broad)',
  recall: 'var(--info)',
  brk: 'var(--surface-2)',
}

const DAYS: Record<'2h' | 'full', { title: string; blocks: Seg[][] }> = {
  '2h': {
    title: '2-hour day · 2 Blocks',
    blocks: [
      [
        { label: 'Review', minutes: 25, color: C.review },
        { label: 'Practice', minutes: 25, color: C.practice },
        { label: 'Break', minutes: 10, color: C.brk },
      ],
      [{ label: 'Learn + 3 tomorrow questions', minutes: 60, color: C.learn }],
    ],
  },
  full: {
    title: 'Full day · 7 Blocks',
    blocks: [
      [{ label: 'Review', minutes: 50, color: C.review }, { label: '', minutes: 10, color: C.brk }],
      [{ label: 'Learn', minutes: 50, color: C.learn }, { label: '', minutes: 10, color: C.brk }],
      [{ label: 'Learn', minutes: 50, color: C.learn }, { label: '', minutes: 10, color: C.brk }],
      [{ label: 'Practice', minutes: 50, color: C.practice }, { label: '', minutes: 10, color: C.brk }],
      [{ label: 'Learn', minutes: 50, color: C.learn }, { label: '', minutes: 10, color: C.brk }],
      [{ label: 'Practice (interleaved)', minutes: 50, color: C.practice }, { label: '', minutes: 10, color: C.brk }],
      [{ label: 'Learn (broad module)', minutes: 50, color: C.broad }, { label: '', minutes: 10, color: C.brk }],
      [{ label: 'Evening recall, then stop', minutes: 10, color: C.recall }],
    ],
  },
}

export function BlockDay({ params }: { params: BlockDayParams }) {
  const [day, setDay] = useState<'2h' | 'full'>(params.day ?? 'full')
  const d = DAYS[day]
  const W = 340
  const rowH = 30
  const labelW = 54
  const scale = (W - labelW) / 60
  const H = d.blocks.length * rowH + 4
  return (
    <div>
      <div className="segmented" style={{ marginBottom: 10 }}>
        <button aria-pressed={day === '2h'} onClick={() => setDay('2h')}>
          2-hour day
        </button>
        <button aria-pressed={day === 'full'} onClick={() => setDay('full')}>
          Full day
        </button>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${d.title}: ${d.blocks.map((b) => b.filter((s) => s.label).map((s) => s.label).join(' and ')).join('; ')}`}>
        {d.blocks.map((segs, i) => {
          let x = labelW
          const isRecall = segs.length === 1 && segs[0].label.startsWith('Evening')
          return (
            <g key={i}>
              <text x={0} y={i * rowH + 19} fontSize={11} className="svg-text" fontWeight={600}>
                {isRecall ? 'Evening' : `Block ${i + 1}`}
              </text>
              {segs.map((s, j) => {
                const w = s.minutes * scale
                const el = (
                  <g key={j}>
                    <rect x={x + 1} y={i * rowH + 3} width={w - 2} height={rowH - 6} rx={5} fill={s.color} opacity={s.color === C.brk ? 1 : 0.9} />
                    {s.label && w > 40 && (
                      <text x={x + 8} y={i * rowH + 19} fontSize={11} fill={s.color === C.brk ? 'var(--ink-3)' : '#fff'} fontWeight={600}>
                        {s.label}
                      </text>
                    )}
                  </g>
                )
                x += w
                return el
              })}
            </g>
          )
        })}
      </svg>
      <div className="caption">{d.title}. Each Block is 50 minutes of focus plus a 10-minute break.</div>
    </div>
  )
}
