import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Speakable } from '../ui/Speak'
import { play } from '../ui/sound'
import { useLiveQuery } from 'dexie-react-hooks'
import { catalogEntries, content, isLive } from '../content'
import { db, type CardRow, type TomorrowQRow } from '../db/db'
import {
  addCustomCard,
  answerTomorrowQ,
  cardContent,
  dayStatus,
  dueErrors,
  dueTomorrowQs,
  getSettings,
  logMinutes,
  makeActivityTimer,
  rateCard,
  retryError,
  reviewQueue,
} from '../db/actions'
import { stepItem } from '../db/sessions'
import { previewFsrsCard, type Grade, type PreviewItem } from '../engine/fsrs'
import { formatInterval, endOfDay } from '../engine/dates'
import { REVIEW_GATE_MINUTES } from '../engine/queue'
import { ERROR_TYPE_LABELS, type ErrorEntry } from '../engine/errors'
import { Player } from '../player/Player'
import { Checklist, Empty, Inline, PageHeader, ProgressBar, Rich, SelfMark, formatDate } from '../ui/common'
import { Icon } from '../ui/Icon'
import { back, go, href, parseHash } from '../router'

export function ReviewScreen() {
  const data = useLiveQuery(async () => {
    const [status, maps, lessons] = await Promise.all([
      dayStatus(),
      db.moduleMaps.toArray(),
      db.lessonProgress.where('nextDue').belowOrEqual(endOfDay(Date.now())).toArray(),
    ])
    const rebuilds = maps.flatMap((m) =>
      m.rebuilds.map((r, i) => ({ moduleId: m.id, index: i, ...r })).filter((r) => !r.doneAt && r.due <= endOfDay(Date.now())),
    )
    return { status, rebuilds, lessons: lessons.filter((l) => l.passed) }
  }, [])
  if (!data) return null
  const { status, rebuilds, lessons } = data
  const total = status.dueTomorrow + status.dueCards + status.freshCards + status.dueErrors + lessons.length + rebuilds.length
  const gatePct = Math.min(1, status.reviewMinutesToday / REVIEW_GATE_MINUTES)

  return (
    <div>
      <PageHeader
        title="Review"
        sub={total ? `About ${status.reviewMinutesNeeded} min due` : 'Nothing due right now'}
        right={
          <a className="btn small" href={href('card', 'new')}>
            <Icon name="plus" size={18} /> Card
          </a>
        }
      />
      {!status.unlocked && (
        <div className="card" style={{ marginBottom: 12 }}>
          <div className="row between small" style={{ marginBottom: 6 }}>
            <strong>Review first</strong>
            <span>
              {Math.floor(status.reviewMinutesToday)}/{REVIEW_GATE_MINUTES} min
            </span>
          </div>
          <ProgressBar value={gatePct} label="Review minutes towards unlocking new lessons" />
          <p className="small muted" style={{ margin: '6px 0 0' }}>
            New lessons open when this is clear or after {REVIEW_GATE_MINUTES} minutes of review.
          </p>
        </div>
      )}
      {status.policy.suggestReview && <div className="notice bad" style={{ marginBottom: 12 }}>{status.policy.message}</div>}

      <div className="stack">
        <ReviewRow icon="sparkle" title="Brain dump" detail="5 minutes: everything you remember from yesterday" to={href('review', 'dump')} />
        <ReviewRow icon="talk" title="Tomorrow questions" count={status.dueTomorrow} detail="Answer from memory, then check" to={href('review', 'tomorrow')} />
        <ReviewRow
          icon="review"
          title="Cards"
          count={status.dueCards + status.freshCards}
          detail={`${status.dueCards} due · ${status.freshCards} new (limit ${status.policy.limit} a day)`}
          to={href('review', 'cards')}
        />
        <ReviewRow icon="warning" title="Error Log re-tries" count={status.dueErrors} detail="Mistakes coming back on schedule" to={href('review', 'errors')} />
        {lessons.map((l) => {
          const ref = content.lessons.get(l.id)
          return ref ? <ReviewRow key={l.id} icon="path" title={`Re-check: ${ref.lesson.title}`} count={1} detail={`Mastery ${l.mastery}/5`} to={href('lesson', l.id)} /> : null
        })}
        {rebuilds.map((r) => (
          <ReviewRow
            key={`${r.moduleId}-${r.index}`}
            icon="map"
            title={`Rebuild Module Map: ${content.modules.get(r.moduleId)?.title ?? r.moduleId}`}
            count={1}
            detail={`${r.label} rebuild, from memory`}
            to={`${href('map', r.moduleId)}?rebuild=${r.index}`}
          />
        ))}
      </div>
    </div>
  )
}

/** A row of the Review page. "None due" is not "done": nothing here ticks unless you did it. */
function ReviewRow({ icon, title, detail, count, to }: { icon: string; title: string; detail: string; count?: number; to: string }) {
  const empty = count === 0
  return (
    <a className={`card row review-row${empty ? ' none-due' : ''}`} href={to}>
      <span className="row-icon">
        <Icon name={icon} />
      </span>
      <div className="grow">
        <strong>{title}</strong>
        <div className="small muted">{detail}</div>
      </div>
      {count === undefined ? <Icon name="chevron" size={20} /> : count ? <span className="pill primary">{count} due</span> : <span className="pill">None due</span>}
    </a>
  )
}

// ---------- cards ----------

export function CardsSession() {
  const [queue, setQueue] = useState<CardRow[] | null>(null)
  const [pos, setPos] = useState(0)
  const [shown, setShown] = useState(false)
  const [preview, setPreview] = useState<PreviewItem[]>([])
  const [done, setDone] = useState(0)
  const timer = useRef(makeActivityTimer('review', null))
  const retention = useRef(0.9)

  useEffect(() => {
    void (async () => {
      retention.current = (await getSettings()).desiredRetention
      const q = await reviewQueue()
      setQueue([...q.due, ...q.fresh])
    })()
    const t = timer.current
    return () => void t.leave()
  }, [])

  const card = queue?.[pos]
  useEffect(() => {
    if (card && shown) void previewFsrsCard(card.fsrs, new Date(), retention.current).then(setPreview)
  }, [card, shown])

  const reveal = () => {
    play('flip')
    setShown(true)
  }

  const rate = async (grade: Grade) => {
    if (!card || !queue) return
    play('slide')
    const out = await rateCard(card.id, grade)
    void timer.current(card.moduleId)
    setDone(done + 1)
    let next = queue
    // Cards in a short learning step come back at the end of this session.
    if (out && out.due - Date.now() < 20 * 60_000) {
      const fresh = await db.cardState.get(card.id)
      if (fresh) next = [...queue, fresh]
    }
    setQueue(next)
    setPos(pos + 1)
    setShown(false)
    setPreview([])
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'TEXTAREA' || (e.target as HTMLElement).tagName === 'INPUT') return
      if (!shown && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault()
        reveal()
      } else if (shown && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault()
        void rate(Number(e.key) as Grade)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!queue) return null
  if (!card)
    return (
      <div>
        <PageHeader title="Cards" back="review" />
        <Empty>
          {done ? `${done} card${done === 1 ? '' : 's'} reviewed. Nothing else is due.` : 'No cards due. Pass a lesson to add its cards.'}
          <div style={{ marginTop: 16 }}>
            <a className="btn primary" href={href('review')}>
              Back to Review
            </a>
          </div>
        </Empty>
      </div>
    )
  const c = cardContent(card)
  const mod = content.modules.get(card.moduleId)
  return (
    <div>
      <div className="player-head">
        <button className="icon-btn" aria-label="Leave" onClick={() => back('review')}>
          <Icon name="close" />
        </button>
        <ProgressBar value={pos / queue.length} label={`Card ${pos + 1} of ${queue.length}`} />
        <span className="small muted">{queue.length - pos} left</span>
      </div>
      <div key={`${pos}-${shown}`} className={`card flashcard ${shown ? 'flipped' : ''}`} aria-live="polite">
        <div className="tiny muted" style={{ marginBottom: 12 }}>
          {card.state === 0 ? 'New · ' : ''}
          {mod?.title ?? card.moduleId}
        </div>
        <div className="front">
          <Inline text={c?.front ?? '(card content missing)'} />
        </div>
        {shown && (
          <div className="back">
            <Rich text={c?.back ?? ''} />
            {c?.source && <div className="source">{c.source}</div>}
          </div>
        )}
      </div>
      <div className="player-actions">
        {!shown ? (
          <button className="btn primary block" onClick={reveal} autoFocus data-sound="none">
            Show answer <kbd>Space</kbd>
          </button>
        ) : (
          <div className="ratings" role="group" aria-label="How well did you recall it?">
            {preview.map((p) => (
              <button key={p.grade} className={p.label.toLowerCase()} onClick={() => void rate(p.grade)} data-sound="none">
                {p.label}
                <small>{formatInterval(p.days)}</small>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ---------- Error Log re-tries ----------

export function ErrorsSession() {
  const [queue, setQueue] = useState<ErrorEntry[] | null>(null)
  const [pos, setPos] = useState(0)
  const [right, setRight] = useState(0)
  const timer = useRef(makeActivityTimer('review', null))
  useEffect(() => {
    void dueErrors().then(setQueue)
    const t = timer.current
    return () => void t.leave()
  }, [])
  if (!queue) return null
  const e = queue[pos]
  const next = async (correct: boolean) => {
    await retryError(e.id!, correct)
    void timer.current(e.moduleId)
    if (correct) setRight(right + 1)
    setPos(pos + 1)
  }
  if (!e)
    return (
      <div>
        <PageHeader title="Error Log re-tries" back="review" />
        <Empty>
          {queue.length ? `${right} of ${queue.length} right. Right answers move on; wrong ones restart at +3 days.` : 'No re-tries due.'}
          <div style={{ marginTop: 16 }}>
            <a className="btn primary" href={href('review')}>
              Back to Review
            </a>
          </div>
        </Empty>
      </div>
    )
  const item = e.source === 'step' && e.refId ? stepItem(e.refId) : null
  const header = (
    <div className="row wrap small" style={{ gap: 6, marginBottom: 12 }}>
      <span className="pill">
        Re-try {pos + 1} of {queue.length}
      </span>
      <span className="pill bad">{ERROR_TYPE_LABELS[e.errorType]}</span>
      {e.illusion && <span className="pill accent">illusion of knowing</span>}
      {e.page && <span className="pill">page {e.page}</span>}
    </div>
  )
  if (item && item.step.type !== 'notebook') {
    return (
      <div>
        {header}
        <Player key={e.id} items={[{ ...item, errorId: e.id }]} mode="retry" title="Re-try" onExit={() => back('review')} onDone={(o) => void next(!!o[0]?.correct)} />
      </div>
    )
  }
  return <ManualRetry key={e.id} entry={e} header={header} onDone={(ok) => void next(ok)} />
}

function ManualRetry({ entry, header, onDone }: { entry: ErrorEntry; header: ReactNode; onDone: (ok: boolean) => void }) {
  const [shown, setShown] = useState(false)
  const ref = entry.refId ? content.steps.get(entry.refId) : undefined
  const problem = entry.refId ? [...content.modules.values()].flatMap((m) => m.problems).find((p) => p.id === entry.refId) : undefined
  const prompt = entry.prompt ?? (ref && 'prompt' in ref.step ? ref.step.prompt : problem?.prompt) ?? entry.note
  const answer = ref?.step.type === 'notebook' ? ref.step.modelAnswer : problem?.solution
  return (
    <div>
      {header}
      <div className="prompt">
        <Rich text={prompt || 'Re-do this mistake from your notebook.'} />
      </div>
      {entry.note && entry.note !== prompt && <div className="notice small">Your note: {entry.note}</div>}
      <p className="small muted">Do it again on paper{entry.page ? ` (page ${entry.page})` : ''}, without looking at the old attempt.</p>
      {shown && answer && (
        <div className="card">
          <h3>Model answer</h3>
          <Rich text={answer} />
        </div>
      )}
      <div className="player-actions">
        {!shown && answer ? (
          <button className="btn primary block" onClick={() => setShown(true)}>
            Show model answer
          </button>
        ) : (
          <div className="row">
            <button
              className="btn primary grow"
              onClick={() => {
                play('correct')
                onDone(true)
              }}
            >
              Got it right
            </button>
            <button className="btn grow" onClick={() => onDone(false)}>
              Still wrong
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ---------- tomorrow questions ----------

export function TomorrowSession() {
  const [queue, setQueue] = useState<TomorrowQRow[] | null>(null)
  const [pos, setPos] = useState(0)
  const [shown, setShown] = useState(false)
  const timer = useRef(makeActivityTimer('review', null))
  useEffect(() => {
    void dueTomorrowQs().then(setQueue)
    const t = timer.current
    return () => void t.leave()
  }, [])
  if (!queue) return null
  const q = queue[pos]
  if (!q)
    return (
      <div>
        <PageHeader title="Tomorrow questions" back="review" />
        <Empty>
          {queue.length ? 'All answered.' : 'None due. Finishing a lesson sets three for the next day.'}
          <div style={{ marginTop: 16 }}>
            <a className="btn primary" href={href('review')}>
              Back to Review
            </a>
          </div>
        </Empty>
      </div>
    )
  return (
    <div key={q.id}>
      <PageHeader title="Tomorrow questions" sub={`${pos + 1} of ${queue.length} · from ${formatDate(q.createdAt)}`} back="review" />
      <div className="prompt">
        <Inline text={q.question} />
      </div>
      <Speakable disabled={shown}>
        <textarea aria-label="Your answer" placeholder="Answer from memory…" disabled={shown} />
      </Speakable>
      {shown && (
        <div style={{ marginTop: 16 }}>
          <p className="small">
            <strong>Compare with:</strong>
          </p>
          <Checklist points={q.keyPoints} />
        </div>
      )}
      <div className="player-actions">
        {!shown ? (
          <button className="btn primary block" onClick={() => setShown(true)}>
            Check
          </button>
        ) : (
          <SelfMark
            onMark={async (v) => {
              await answerTomorrowQ(q.id!, v)
              void timer.current(null)
              setShown(false)
              setPos(pos + 1)
            }}
          />
        )}
      </div>
    </div>
  )
}

// ---------- brain dump ----------

export function BrainDump({ evening = false }: { evening?: boolean }) {
  const [text, setText] = useState('')
  const [started] = useState(Date.now())
  const [left, setLeft] = useState(300)
  useEffect(() => {
    const t = window.setInterval(() => setLeft(Math.max(0, 300 - Math.floor((Date.now() - started) / 1000))), 1000)
    return () => window.clearInterval(t)
  }, [started])
  return (
    <div>
      <PageHeader
        title={evening ? 'Evening recall' : 'Brain dump'}
        sub={evening ? 'Everything you studied today, from memory. Then stop for the day.' : 'Everything you remember from yesterday’s study. No notes, no book.'}
        back={evening ? 'today' : 'review'}
      />
      <div className="row between" style={{ marginBottom: 8 }}>
        <span className="timer" aria-live="off">
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </span>
        {left === 0 && <span className="pill good">Time</span>}
      </div>
      <Speakable>
        <textarea value={text} onChange={(e) => setText(e.target.value)} style={{ minHeight: 260 }} aria-label="Brain dump" autoFocus placeholder="Write fast, or tap Speak and say it. Gaps are the point: they show what to review." />
      </Speakable>
      <p className="small muted">Paper works just as well. This text isn’t saved; the minutes count as {evening ? 'study time' : 'review'}.</p>
      <div className="player-actions">
        <button
          className="btn primary block"
          onClick={async () => {
            await logMinutes(evening ? 'recall' : 'review', null, Math.min(15, (Date.now() - started) / 60_000))
            go(evening ? 'today' : 'review')
          }}
        >
          Done
        </button>
      </div>
    </div>
  )
}

// ---------- add a card ----------

export function NewCardScreen() {
  const settings = useLiveQuery(getSettings, [])
  // Listen opens this with a line from an episode filled in, sometimes from a module that isn't live yet.
  const [given] = useState(() => parseHash(window.location.hash).query)
  const live = catalogEntries().filter((e) => isLive(e.id) || e.id === given.get('module'))
  const [moduleId, setModuleId] = useState<string>(given.get('module') ?? '')
  const [front, setFront] = useState(given.get('front') ?? '')
  const [backText, setBack] = useState(given.get('back') ?? '')
  const [source, setSource] = useState(given.get('source') ?? '')
  const [added, setAdded] = useState(0)
  if (!settings) return null
  const mod = moduleId || settings.deepModule
  return (
    <div>
      <PageHeader title="Add a card" sub={given.get('back') ? 'Turn what you heard into one why or how question.' : 'Ask why or how, not just what. One idea per card.'} back="review" />
      <div className="card stack">
        <label className="field">
          Module
          <select value={mod} onChange={(e) => setModuleId(e.target.value)}>
            {live.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Front (question)
          <textarea style={{ minHeight: 80 }} value={front} onChange={(e) => setFront(e.target.value)} />
        </label>
        <label className="field">
          Back (answer)
          <textarea style={{ minHeight: 100 }} value={backText} onChange={(e) => setBack(e.target.value)} />
        </label>
        <label className="field">
          Source (optional)
          <input type="text" value={source} onChange={(e) => setSource(e.target.value)} placeholder="Make It Stick, ch. 2, p. 31" />
        </label>
        <button
          className="btn primary"
          disabled={!front.trim() || !backText.trim()}
          onClick={async () => {
            await addCustomCard({ moduleId: mod, front, back: backText, source: source.trim() || undefined })
            setFront('')
            setBack('')
            setAdded(added + 1)
          }}
        >
          Add card
        </button>
        {added > 0 && (
          <div className="notice good small" role="status">
            {added} card{added > 1 ? 's' : ''} added. New cards start in Review within today’s limit.
          </div>
        )}
      </div>
    </div>
  )
}
