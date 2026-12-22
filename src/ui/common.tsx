import { type CSSProperties, Fragment, useState, type ReactNode } from 'react'
import { Icon } from './Icon'
import { back } from '../router'

/** Tiny text renderer for content: paragraphs, numbered lists and **bold**. No HTML from content. */
export function Rich({ text, className = '' }: { text: string; className?: string }) {
  const blocks = text.split(/\n\s*\n/)
  return (
    <div className={`rich ${className}`}>
      {blocks.map((block, i) => {
        const lines = block.split('\n')
        if (lines.every((l) => /^\d+\.\s/.test(l)))
          return (
            <ol key={i}>
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\d+\.\s/, ''))}</li>
              ))}
            </ol>
          )
        if (lines.every((l) => /^[-•]\s/.test(l)))
          return (
            <ul key={i}>
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^[-•]\s/, ''))}</li>
              ))}
            </ul>
          )
        return (
          <p key={i}>
            {lines.map((l, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {inline(l)}
              </Fragment>
            ))}
          </p>
        )
      })}
    </div>
  )
}

function inline(s: string): ReactNode {
  const parts = s.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>))
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100)
  return (
    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}

export function BackButton({ fallback = 'today', label = 'Back' }: { fallback?: string; label?: string }) {
  return (
    <button className="icon-btn" onClick={() => back(fallback)} aria-label={label}>
      <Icon name="back" />
    </button>
  )
}

export function PageHeader({ title, sub, back: showBack, right }: { title: string; sub?: ReactNode; back?: string; right?: ReactNode }) {
  return (
    <div className="row" style={{ alignItems: 'flex-start', marginBottom: 12 }}>
      {showBack && <BackButton fallback={showBack} />}
      <div className="grow">
        <h1 style={{ marginBottom: sub ? 2 : 0 }}>{title}</h1>
        {sub && <div className="muted small">{sub}</div>}
      </div>
      {right}
    </div>
  )
}

/** Key-point checklist for self-marking a recall. Returns the share ticked. */
export function Checklist({ points, onChange, disabled }: { points: string[]; onChange?: (ticked: boolean[]) => void; disabled?: boolean }) {
  const [ticked, setTicked] = useState<boolean[]>(() => points.map(() => false))
  return (
    <div className="stack" role="group" aria-label="Key points">
      {points.map((p, i) => (
        <label key={i} className={`check ${ticked[i] ? 'on' : ''}`}>
          <input
            type="checkbox"
            checked={ticked[i]}
            disabled={disabled}
            onChange={(e) => {
              const next = ticked.map((t, j) => (j === i ? e.target.checked : t))
              setTicked(next)
              onChange?.(next)
            }}
          />
          <span>{p}</span>
        </label>
      ))}
    </div>
  )
}

export const SELF_MARKS = [
  { value: 1, label: 'Got it' },
  { value: 0.5, label: 'Partly' },
  { value: 0, label: 'Missed it' },
] as const

export function SelfMark({ onMark, disabled }: { onMark: (v: number) => void; disabled?: boolean }) {
  return (
    <div className="row" style={{ gap: 8 }}>
      {SELF_MARKS.map((m) => (
        <button key={m.label} className={`btn grow ${m.value === 1 ? 'primary' : ''}`} disabled={disabled} onClick={() => onMark(m.value)}>
          {m.label}
        </button>
      ))}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}

export function Pct({ v }: { v: number | null | undefined }) {
  return <>{v === null || v === undefined ? '—' : `${Math.round(v * 100)}%`}</>
}

export function KindPill({ kind }: { kind: 'foundation' | 'deep' | 'broad' }) {
  const label = kind === 'foundation' ? 'Foundation' : kind === 'deep' ? 'Deep' : 'Broad'
  return <span className={`pill ${kind === 'foundation' ? 'primary' : kind}`}>{label}</span>
}

export function ReadTag({ read }: { read?: 'F' | 'S' | 'K' }) {
  if (!read) return null
  const title = read === 'F' ? 'Read fully' : read === 'S' ? 'Selected chapters' : 'Skim or reference'
  return (
    <span className="pill" title={title} aria-label={title}>
      {read}
    </span>
  )
}

/** What the ReadTag letters mean. */
export function ReadKey({ style }: { style?: CSSProperties }) {
  return (
    <p className="tiny muted" style={style}>
      F read fully · S selected chapters · K skim or keep for reference
    </p>
  )
}

export function formatDate(t: number | string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  const d = typeof t === 'string' ? new Date(t + 'T00:00:00') : new Date(t)
  return d.toLocaleDateString(undefined, opts)
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Shuffled indices that never come out in the original order (when there are 2+ items). */
export function shuffledIndices(n: number): number[] {
  const base = Array.from({ length: n }, (_, i) => i)
  if (n < 2) return base
  for (let tries = 0; tries < 10; tries++) {
    const s = shuffle(base)
    if (s.some((v, i) => v !== i)) return s
  }
  return [...base].reverse()
}
