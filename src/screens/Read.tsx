import { useEffect, useRef, useState } from 'react'
import { Speakable } from '../ui/Speak'
import { useLiveQuery } from 'dexie-react-hooks'
import { content, liveModules, type Module } from '../content'
import { db, type ReadingRow } from '../db/db'
import { addCustomCard, getReading, getSettings, logMinutes, saveReading } from '../db/actions'
import { Checklist, Empty, Inline, PageHeader, ProgressBar, ReadKey, ReadTag, formatDate } from '../ui/common'
import { Icon } from '../ui/Icon'
import { formatClock } from '../ui/timer'
import { go, href } from '../router'

/** "pp. 12 to 20", or as it is for books that have sections instead of pages. */
const pageRange = (pages: string) => (/^[\dA-Z]/.test(pages) ? `pp. ${pages}` : pages)

const ROLE_LABEL = { spine: 'Spine', support: 'Support', reference: 'Reference' } as const

export function ReadScreen({ moduleId }: { moduleId?: string }) {
  const settings = useLiveQuery(getSettings, [])
  const live = liveModules()
  const id = moduleId ?? (settings && live.some((m) => m.id === settings.deepModule) ? settings.deepModule : live[0]?.id)
  const module = id ? content.modules.get(id) : undefined
  const rows = useLiveQuery(async () => (module ? await db.readingProgress.where('moduleId').equals(module.id).toArray() : []), [module?.id])
  if (!settings || !rows) return null
  if (!module) return <Empty>No live modules yet.</Empty>
  const done = new Map(rows.map((r) => [r.id, r]))
  return (
    <div>
      <PageHeader title="Read" sub={`${module.title}: read in chunks, question first, recall after.`} />
      {live.length > 1 && (
        <div className="tabs" role="group" aria-label="Module">
          {live.map((m) => (
            <a key={m.id} className="btn small" aria-current={m.id === id ? 'page' : undefined} href={href('read', m.id)}>
              {m.title}
            </a>
          ))}
        </div>
      )}
      <div className="stack">
        {module.reading.map((r) => (
          <BookCard key={r.bookId} module={module} bookId={r.bookId} done={done} />
        ))}
      </div>
      <ReadKey style={{ marginTop: 16 }} />
    </div>
  )
}

function BookCard({ module, bookId, done }: { module: Module; bookId: string; done: Map<string, ReadingRow> }) {
  const book = module.books.find((b) => b.id === bookId)!
  const reading = module.reading.find((r) => r.bookId === bookId)!
  const chunks = reading.chapters.flatMap((c) => c.chunks)
  const n = chunks.filter((c) => done.get(c.id)?.status === 'done').length
  const [open, setOpen] = useState(n < chunks.length)
  return (
    <div className="card">
      <button className="row btn ghost block" style={{ justifyContent: 'flex-start', textAlign: 'left', height: 'auto', padding: 0 }} onClick={() => setOpen(!open)} aria-expanded={open}>
        <Icon name="read" />
        <div className="grow">
          <div className="row wrap" style={{ gap: 6 }}>
            <strong>{book.title}</strong>
            <ReadTag read={book.read} />
            <span className="pill">{ROLE_LABEL[book.role]}</span>
          </div>
          <div className="small muted">
            {book.authors}
            {book.year ? `, ${book.year}` : ''} · {n}/{chunks.length} chunks
          </div>
        </div>
      </button>
      <ProgressBar value={chunks.length ? n / chunks.length : 0} label={`${book.title} progress`} />
      {open && (
        <ul className="list" style={{ marginTop: 8 }}>
          {reading.chapters.map((ch) => (
            <li key={ch.id}>
              <div className="row" style={{ gap: 6, marginBottom: 6 }}>
                <span className="grow small" style={{ fontWeight: 600 }}>
                  {ch.title}
                </span>
                <ReadTag read={ch.read} />
              </div>
              {ch.chunks.map((c, ci) => {
                const row = done.get(c.id)
                return (
                  <a key={c.id} className="row" href={href('chunk', c.id)} style={{ minHeight: 44, textDecoration: 'none', color: 'inherit' }}>
                    <span className={`pill ${row?.status === 'done' ? 'good' : row?.status === 'reading' ? 'accent' : ''}`}>
                      {row?.status === 'done' ? '✓ done' : row?.status === 'reading' ? 'reading' : 'to read'}
                    </span>
                    <span className="grow small">{c.title ?? (ch.chunks.length > 1 ? `Part ${ci + 1}` : 'Whole chapter')}</span>
                    <span className="tiny muted">{pageRange(c.pages)}</span>
                    <span aria-hidden>›</span>
                  </a>
                )
              })}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

type Stage = 'pre' | 'cue' | 'read' | 'recall' | 'cards' | 'done'
const STAGES: { id: Stage; label: string }[] = [
  { id: 'pre', label: 'Questions first' },
  { id: 'cue', label: 'Cue questions' },
  { id: 'read', label: 'Read' },
  { id: 'recall', label: 'Recall' },
  { id: 'cards', label: 'Make cards' },
]

export function ChunkScreen({ chunkId }: { chunkId: string }) {
  const ref = content.chunks.get(chunkId)
  const row = useLiveQuery(() => getReading(chunkId), [chunkId])
  const [stage, setStage] = useState<Stage>('pre')
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [ticked, setTicked] = useState<boolean[]>([])
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const startedAt = useRef<number | null>(null)
  const logged = useRef(0)

  useEffect(() => {
    if (row?.status === 'done') setStage('done')
    // Only on first load.
  }, [row?.id])

  useEffect(() => {
    if (!running) return
    const t = window.setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => window.clearInterval(t)
  }, [running])

  if (!ref) return <Empty>That reading chunk doesn’t exist.</Empty>
  if (!row) return null
  const { chunk, chapter, book, module } = ref

  // Always patch the stored row, not this render's copy, so back-to-back saves don't undo each other.
  const update = async (patch: Partial<ReadingRow> | ((r: ReadingRow) => Partial<ReadingRow>)) => {
    const cur = await getReading(chunkId)
    await saveReading({ ...cur, ...(typeof patch === 'function' ? patch(cur) : patch) })
  }
  const flushMinutes = async () => {
    const mins = (elapsed - logged.current) / 60
    if (mins <= 0) return
    logged.current = elapsed
    await logMinutes('read', module.id, mins)
    await update((r) => ({ minutes: r.minutes + mins, status: r.status === 'todo' ? 'reading' : r.status }))
  }
  const go2 = async (s: Stage) => {
    if (running) setRunning(false)
    await flushMinutes()
    setStage(s)
    window.scrollTo({ top: 0 })
  }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  return (
    <div>
      <PageHeader title={chunk.title ?? chapter.title} sub={`${book.title} · ${chapter.title}${chunk.pages ? ` · ${pageRange(chunk.pages)}` : ''}`} back="read" />
      {!chunk.pages && stage !== 'done' && <div className="notice small" style={{ marginBottom: 12 }}>Page numbers get added once the book is in your library. Use the chapter for now.</div>}
      {stage !== 'done' && (
        <ol className="row wrap" style={{ listStyle: 'none', padding: 0, margin: '0 0 16px', gap: 6 }} aria-label="Steps">
          {STAGES.map((s, i) => (
            <li key={s.id} className={`pill ${i < stageIdx ? 'good' : i === stageIdx ? 'primary' : ''}`} aria-current={i === stageIdx ? 'step' : undefined}>
              {i + 1}. {s.label}
            </li>
          ))}
        </ol>
      )}

      {stage === 'pre' && (
        <div className="stack">
          <p>Before you open the book, try these. Guessing primes you for the answers.</p>
          <ol className="card" style={{ paddingLeft: '2em' }}>
            {chunk.preQuestions.map((q) => (
              <li key={q} style={{ marginBottom: 6 }}>
                <Inline text={q} />
              </li>
            ))}
          </ol>
          <div className="player-actions">
            <button className="btn primary block" onClick={() => void go2('cue')}>
              Next
            </button>
          </div>
        </div>
      )}

      {stage === 'cue' && (
        <div className="stack">
          <p>Copy these into the cue column of your notebook page. You’ll answer them in the notes column as you read.</p>
          <ol className="card" style={{ paddingLeft: '2em' }}>
            {chunk.cueQuestions.map((q) => (
              <li key={q} style={{ marginBottom: 6 }}>
                <Inline text={q} />
              </li>
            ))}
          </ol>
          <label className={`check ${row.cueCopied ? 'on' : ''}`}>
            <input type="checkbox" checked={row.cueCopied} onChange={(e) => void update({ cueCopied: e.target.checked })} />
            <span>Copied to my notebook</span>
          </label>
          <div className="player-actions">
            <button className="btn primary block" onClick={() => void go2('read')}>
              Start reading
            </button>
          </div>
        </div>
      )}

      {stage === 'read' && (
        <div className="stack">
          {chapter.url && (
            <a className="btn block" href={chapter.url} target="_blank" rel="noreferrer">
              Open the chapter online
            </a>
          )}
          <div className="card center">
            <div className="timer">{formatClock(elapsed)}</div>
            <div className="small muted">
              {Math.round(row.minutes + (elapsed - logged.current) / 60)} min on this chunk so far
            </div>
            <div className="row" style={{ justifyContent: 'center', marginTop: 12 }}>
              <button
                className="btn"
                onClick={() => {
                  if (!running && startedAt.current === null) startedAt.current = Date.now()
                  if (running) void flushMinutes()
                  setRunning(!running)
                }}
              >
                <Icon name={running ? 'pause' : 'play'} size={18} /> {running ? 'Pause' : elapsed ? 'Resume' : 'Start timer'}
              </button>
            </div>
          </div>
          <p className="small muted">Read with the cue questions beside you. Answer them in your own words in the notes column. No highlighting.</p>
          <div className="player-actions">
            <button className="btn primary block" onClick={() => void go2('recall')}>
              Close the book: recall
            </button>
          </div>
        </div>
      )}

      {stage === 'recall' && (
        <div className="stack">
          <p>
            <strong>Book closed.</strong> Write the key points from memory at the bottom of the page, then tick what you got.
          </p>
          <Speakable>
            <textarea aria-label="Recall" placeholder="Optional: type it here, or tap Speak…" />
          </Speakable>
          <Checklist points={chunk.recallKeyPoints} onChange={setTicked} />
          <div className="player-actions">
            <button
              className="btn primary block"
              onClick={async () => {
                const score = ticked.length ? ticked.filter(Boolean).length / ticked.length : 0
                await update({ recallDone: true, recallScore: score })
                setStage('cards')
              }}
            >
              Save recall
            </button>
          </div>
        </div>
      )}

      {stage === 'cards' && (
        <div className="stack">
          <p>Turn the points you missed, or that took effort, into 1–3 cards. Ask why or how.</p>
          {row.cardsMade > 0 && <div className="notice good small">{row.cardsMade} card{row.cardsMade > 1 ? 's' : ''} made from this chunk.</div>}
          <div className="card stack">
            <label className="field">
              Front
              <input type="text" value={front} onChange={(e) => setFront(e.target.value)} />
            </label>
            <label className="field">
              Back
              <textarea style={{ minHeight: 80 }} value={back} onChange={(e) => setBack(e.target.value)} />
            </label>
            <button
              className="btn"
              disabled={!front.trim() || !back.trim()}
              onClick={async () => {
                await addCustomCard({ moduleId: module.id, front, back, source: `${book.title}, ${chapter.title}${chunk.pages ? `, ${pageRange(chunk.pages)}` : ''}` })
                await update((r) => ({ cardsMade: r.cardsMade + 1 }))
                setFront('')
                setBack('')
              }}
            >
              Add card
            </button>
          </div>
          <div className="player-actions">
            <button
              className="btn primary block"
              onClick={async () => {
                await flushMinutes()
                await update({ status: 'done', doneAt: Date.now() })
                setStage('done')
              }}
            >
              Mark chunk done
            </button>
          </div>
        </div>
      )}

      {stage === 'done' && (
        <div className="stack">
          <div className="notice good">
            Done{row.doneAt ? ` on ${formatDate(row.doneAt)}` : ''}. Recall {row.recallScore === null ? '—' : `${Math.round(row.recallScore * 100)}%`} ·{' '}
            {row.cardsMade} card{row.cardsMade === 1 ? '' : 's'} · {Math.round(row.minutes)} min
          </div>
          <div className="row">
            <button className="btn grow" onClick={() => setStage('recall')}>
              Recall it again
            </button>
            <button className="btn primary grow" onClick={() => go('read', module.id)}>
              Back to books
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
