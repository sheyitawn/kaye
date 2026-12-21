import { useEffect, useState } from 'react'
import { newFsrsCard, previewFsrsCard, reviewFsrsCard, type FsrsCard, type Grade, type PreviewItem } from '../engine/fsrs'
import { formatInterval } from '../engine/dates'

const START = new Date(2027, 0, 4, 9)

/** A demo card run through the real scheduler: rate it and watch the gaps grow. */
export function IntervalPreview() {
  const [card, setCard] = useState<FsrsCard | null>(null)
  const [now, setNow] = useState(START)
  const [preview, setPreview] = useState<PreviewItem[]>([])
  const [history, setHistory] = useState<{ label: string; days: number }[]>([])

  const reset = async () => {
    const c = await newFsrsCard(START, 0.9)
    setCard(c)
    setNow(START)
    setHistory([])
  }
  useEffect(() => {
    void reset()
  }, [])
  useEffect(() => {
    if (card) void previewFsrsCard(card, now, 0.9).then(setPreview)
  }, [card, now])

  const rate = async (grade: Grade) => {
    if (!card) return
    const out = await reviewFsrsCard(card, grade, now, 0.9)
    const days = (out.due - now.getTime()) / 86_400_000
    setHistory((h) => [...h, { label: preview.find((p) => p.grade === grade)?.label ?? '', days }])
    setCard(out.card)
    setNow(new Date(out.due))
  }

  const maxDays = Math.max(1, ...history.map((h) => h.days))
  return (
    <div>
      <div className="small muted" style={{ marginBottom: 8 }}>
        Demo card · review {history.length + 1}. Each button shows when you'd see the card next.
      </div>
      <div className="ratings" role="group" aria-label="Rate the demo card">
        {preview.map((p) => (
          <button key={p.grade} className={p.label.toLowerCase()} onClick={() => void rate(p.grade)}>
            {p.label}
            <small>{formatInterval(p.days)}</small>
          </button>
        ))}
      </div>
      {history.length > 0 && (
        <div style={{ marginTop: 12 }}>
          {history.map((h, i) => (
            <div key={i} className="row small" style={{ gap: 8, marginTop: 4 }}>
              <span className="muted" style={{ width: 62 }}>
                #{i + 1} {h.label}
              </span>
              <div className="grow progress" style={{ height: 10 }}>
                <span style={{ width: `${Math.max(2, (h.days / maxDays) * 100)}%`, background: h.label === 'Again' ? 'var(--bad)' : 'var(--primary)' }} />
              </div>
              <span style={{ width: 44, textAlign: 'right' }}>{formatInterval(h.days)}</span>
            </div>
          ))}
          <button className="btn small ghost" style={{ marginTop: 8 }} onClick={() => void reset()}>
            Start again
          </button>
        </div>
      )}
    </div>
  )
}
