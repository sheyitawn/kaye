import { useEffect, useState } from 'react'
import { QuestsCard } from '../ui/Quests'
import { ChestWaiting } from '../ui/Chests'
import { WeekCard } from '../ui/Week'
import { useLiveQuery } from 'dexie-react-hooks'
import { content, liveModules, moduleChunks, moduleLessons } from '../content'
import { db, type DayRow, type Settings } from '../db/db'
import { ACTIVE_DAY_MINUTES, addTomorrowQuestions, dayStatus, getSettings, type DayStatus } from '../db/actions'
import {
  checkInDefaults,
  examsDoneOn,
  getDay,
  noteBlockStarted,
  RATING_LABEL,
  saveCheckIn,
  savePlanSnapshot,
  setShort,
  setShortened,
  setSwap,
  snapshotOf,
  toggleDone,
  toggleSkip,
  type CheckIn,
  type CheckInDefaults,
} from '../db/days'
import {
  adjustPlan,
  buildDayPlan,
  buildShortPlan,
  choiceBlocks,
  choiceLabel,
  KIND_LABEL,
  LISTEN_OPTIONS,
  shorterReviewOptions,
  SWAPPABLE,
  TIME_PRESETS,
  type Energy,
  type ListenMinutes,
  type PlanInput,
  type PlanItem,
  type PlanKind,
  type TimeChoice,
} from '../engine/queue'
import { lessonState } from '../engine/lessons'
import { dayKey, parseDay } from '../engine/dates'
import { Icon } from '../ui/Icon'
import { PageHeader, ProgressBar } from '../ui/common'
import { formatClock, timer, useBlockTimer } from '../ui/timer'
import { celebrate } from '../ui/celebrate'
import { go, href } from '../router'
import { ListenCard } from './Listen'

/** The lesson a Learn item should open: the first re-check due, else the next new one. */
export async function nextLessonIn(moduleId: string | undefined): Promise<string | null> {
  const m = moduleId ? content.modules.get(moduleId) : liveModules()[0]
  if (!m) return null
  const progress = new Map((await db.lessonProgress.where('moduleId').equals(m.id).toArray()).map((p) => [p.id, p]))
  let prevPassed = true
  let firstOpen: string | null = null
  for (const l of moduleLessons(m)) {
    const st = lessonState(progress.get(l.id), prevPassed)
    if (st === 'due') return l.id
    if (st === 'open' && !firstOpen) firstOpen = l.id
    prevPassed = !!progress.get(l.id)?.passed
  }
  return firstOpen
}

/** The first reading chunk not yet done in a module. */
async function nextChunkIn(moduleId: string | undefined): Promise<string | null> {
  const m = moduleId ? content.modules.get(moduleId) : liveModules()[0]
  if (!m) return null
  const rows = new Map((await db.readingProgress.where('moduleId').equals(m.id).toArray()).map((r) => [r.id, r]))
  return moduleChunks(m).find((c) => rows.get(c.chunk.id)?.status !== 'done')?.chunk.id ?? null
}

interface TodayData {
  settings: Settings
  status: DayStatus
  sprintOver: boolean
  day: DayRow | undefined
  defaults: CheckInDefaults
  canPractise: boolean
  examsDone: Set<PlanKind>
  next: { deepLesson: string | null; broadLesson: string | null; deepChunk: string | null; broadChunk: string | null }
}

export const KIND_ICON: Record<PlanKind, string> = {
  review: 'review',
  learn: 'star',
  read: 'read',
  practice: 'dumbbell',
  quick: 'bolt',
  'exam-weekly': 'exam',
  'exam-monthly': 'exam',
  'evening-recall': 'sparkle',
  close: 'trophy',
}

export function TodayScreen() {
  const data = useLiveQuery(async (): Promise<TodayData> => {
    const settings = await getSettings()
    const today = dayKey()
    const [status, day, defaults, passed, examsDone] = await Promise.all([
      dayStatus(),
      getDay(today),
      checkInDefaults(settings, today),
      db.lessonProgress.filter((p) => p.passed).count(),
      examsDoneOn(today),
    ])
    const [deepLesson, broadLesson, deepChunk, broadChunk] = await Promise.all([
      nextLessonIn(settings.deepModule),
      nextLessonIn(settings.broadModule),
      nextChunkIn(settings.deepModule),
      nextChunkIn(settings.broadModule),
    ])
    return {
      settings,
      status,
      sprintOver: settings.mode === 'sprint' && today > settings.sprintEnd,
      day,
      defaults,
      canPractise: passed > 0,
      examsDone,
      next: { deepLesson, broadLesson, deepChunk, broadChunk },
    }
  }, [])
  const [editing, setEditing] = useState(false)
  if (!data) return null
  const { settings, status, day } = data
  const checkingIn = !day || editing

  return (
    <div>
      <div className="today-head">
        <div>
          <div className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1>Today</h1>
        </div>
        {day && !editing && (
          <button className="checkin-chip" onClick={() => setEditing(true)} aria-label="Change today's check-in">
            {choiceLabel(day.choice)} · {ENERGY_LABEL[day.energy]}
          </button>
        )}
      </div>

      <WeekCard />
      <ChestWaiting />

      {data.sprintOver && (
        <div className="notice warn" style={{ marginBottom: 12 }}>
          The sprint ended on {settings.sprintEnd}. Switch to work mode in <a href={href('settings')}>Settings</a>.
        </div>
      )}
      {status.policy.suggestReview && <div className="notice bad" style={{ marginBottom: 12 }}>{status.policy.message}</div>}

      {checkingIn ? (
        <CheckInCard
          initial={day ? { choice: day.choice, listenMinutes: day.listenMinutes, energy: day.energy } : data.defaults}
          yesterday={day ? undefined : data.defaults.yesterday}
          blockMinutes={settings.blockMinutes}
          onCancel={day ? () => setEditing(false) : undefined}
          onDone={async (c) => {
            await saveCheckIn(c, Date.now(), status.reviewMinutesNeeded)
            setEditing(false)
          }}
        />
      ) : (
        <DayPlan data={data} day={day} />
      )}

      {day && !editing && day.listenMinutes > 0 && <ListenCard minutes={day.listenMinutes} />}

      <div className="section-title">Quick session</div>
      <div className="quick-row">
        {[5, 10, 15].map((m) => (
          <a key={m} className="quick-tile" href={href('quick', m)} aria-label={`Quick session, ${m} minutes`}>
            <Icon name="bolt" size={24} />
            {m}
            <span>min</span>
          </a>
        ))}
      </div>
    </div>
  )
}

// ---------- check-in ----------

const ENERGY: { id: Energy; label: string; detail: string }[] = [
  { id: 'fresh', label: 'Fresh', detail: 'Hardest first' },
  { id: 'normal', label: 'Normal', detail: 'Usual order' },
  { id: 'tired', label: 'Tired', detail: 'Practice, not new' },
]
const ENERGY_LABEL: Record<Energy, string> = { fresh: 'Fresh', normal: 'Normal', tired: 'Tired' }

const sameChoice = (a: TimeChoice, b: TimeChoice) => a.kind === b.kind && (a.kind !== 'blocks' || (b.kind === 'blocks' && a.blocks === b.blocks))

/** Three one-tap questions on the first open of the day. */
function CheckInCard({
  initial,
  yesterday,
  blockMinutes,
  onDone,
  onCancel,
}: {
  initial: CheckIn
  yesterday?: DayRow['rating']
  blockMinutes: number
  onDone: (c: CheckIn) => Promise<void>
  onCancel?: () => void
}) {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<CheckIn>(initial)
  const [blocksOpen, setBlocksOpen] = useState(initial.choice.kind === 'blocks')
  const [blocks, setBlocks] = useState(initial.choice.kind === 'blocks' ? initial.choice.blocks : 3)
  const [saving, setSaving] = useState(false)

  const finish = async (energy: Energy) => {
    setSaving(true)
    await onDone({ ...answers, energy })
  }
  const titles = ['How much time today?', 'Any listening time?', 'How do you feel?']

  return (
    <section className="card checkin" aria-labelledby="checkin-title">
      <div className="row between">
        <div className="checkin-steps" aria-label={`Step ${step + 1} of 3`}>
          {[0, 1, 2].map((i) => (
            <i key={i} className={i <= step ? 'on' : ''} />
          ))}
        </div>
        {onCancel && (
          <button className="btn small ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
      <h2 id="checkin-title" className="checkin-q" key={step}>
        {titles[step]}
      </h2>

      {step === 0 && (
        <div className="step-enter">
          <div className="choice-grid">
            {TIME_PRESETS.map((p) => (
              <button
                key={p.label}
                className="choice"
                aria-pressed={!blocksOpen && sameChoice(answers.choice, p.choice)}
                onClick={() => {
                  setBlocksOpen(false)
                  setAnswers({ ...answers, choice: p.choice })
                  setStep(1)
                }}
              >
                <b>{p.label}</b>
                <span>{p.detail}</span>
              </button>
            ))}
            <button className="choice" aria-pressed={blocksOpen} aria-expanded={blocksOpen} onClick={() => setBlocksOpen(true)}>
              <b>Blocks</b>
              <span>Pick a number</span>
            </button>
          </div>
          {blocksOpen && (
            <div className="row" style={{ marginTop: 12 }}>
              <label htmlFor="blocks" className="small grow" style={{ fontWeight: 700 }}>
                {blockMinutes}-minute Blocks
              </label>
              <input id="blocks" type="number" min={1} max={10} style={{ width: 80 }} value={blocks} onChange={(e) => setBlocks(Math.max(1, Math.min(10, Number(e.target.value) || 1)))} />
              <button
                className="btn primary small"
                onClick={() => {
                  setAnswers({ ...answers, choice: { kind: 'blocks', blocks } })
                  setStep(1)
                }}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {step === 1 && (
        <div className="step-enter">
          <p className="small muted" style={{ marginTop: -8 }}>
            Walks, commutes, the gym. You’ll find episodes to fill it under your plan.
          </p>
          <div className="choice-grid four">
            {LISTEN_OPTIONS.map((m) => (
              <button
                key={m}
                className="choice"
                aria-pressed={answers.listenMinutes === m}
                onClick={() => {
                  setAnswers({ ...answers, listenMinutes: m as ListenMinutes })
                  setStep(2)
                }}
              >
                <b>{m === 0 ? 'None' : `${m} min`}</b>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="step-enter">
          {yesterday && (
            <p className="small muted" style={{ marginTop: -8 }}>
              Yesterday: {RATING_LABEL[yesterday].toLowerCase()}.
            </p>
          )}
          <div className="choice-grid three">
            {ENERGY.map((e) => (
              <button key={e.id} className="choice" aria-pressed={answers.energy === e.id} disabled={saving} onClick={() => void finish(e.id)}>
                <b>{e.label}</b>
                <span>{e.detail}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {step > 0 && (
        <button className="btn small ghost" style={{ marginTop: 8 }} onClick={() => setStep(step - 1)}>
          <Icon name="back" size={16} /> Back
        </button>
      )}
    </section>
  )
}

// ---------- the plan ----------

function weekday(date: string): string {
  return parseDay(date).toLocaleDateString(undefined, { weekday: 'long' })
}

function moduleTitle(id?: string): string | undefined {
  return id ? content.modules.get(id)?.title ?? content.catalog.modules.find((m) => m.id === id)?.title : undefined
}

function DayPlan({ data, day }: { data: TodayData; day: DayRow }) {
  const { settings, status } = data
  const t = useBlockTimer()
  const input: PlanInput = {
    choice: day.choice,
    date: new Date(),
    examDay: settings.examDay,
    deepModule: settings.deepModule,
    broadModule: settings.broadModule,
    // The check-in's estimate keeps the plan's shape as review gets done.
    reviewMinutesNeeded: Math.max(status.reviewMinutesNeeded, day.reviewMinutes ?? 0),
    blockMinutes: settings.blockMinutes,
    newLimitReached: status.newLimitReached,
    energy: day.energy,
    canPractise: data.canPractise,
    carried: day.carried,
  }
  const plan = adjustPlan(buildDayPlan(input), day)
  const shortPlan = adjustPlan(buildShortPlan(input), day)
  const singleBlock = day.choice.kind === '30m' || day.choice.kind === '1h' || day.short
  const timerBlocksDone = t.phase === 'focus' ? t.block - 1 : t.block

  // Keep the full plan as it stands, so whatever is left unfinished rolls to tomorrow.
  const snapshot = JSON.stringify(snapshotOf(plan))
  useEffect(() => {
    void savePlanSnapshot(plan)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot])

  /** Done by hand, or worked out from what you did: review time logged, exam taken, Block finished, day closed. */
  const autoDone = (it: PlanItem): boolean => {
    if (it.kind === 'review') return status.reviewMinutesToday >= ACTIVE_DAY_MINUTES && (status.reviewMinutesNeeded === 0 || status.reviewMinutesToday >= it.minutes)
    if (it.kind === 'exam-weekly' || it.kind === 'exam-monthly') return data.examsDone.has(it.kind)
    if (it.kind === 'close') return !!day.closedAt
    return !singleBlock && (it.kind === 'learn' || it.kind === 'read' || it.kind === 'practice') && it.block <= timerBlocksDone
  }
  const shown = (day.short ? shortPlan : plan).map((it) => {
    const done = !!it.done || autoDone(it)
    // Nothing to review and none done: say so, without a tick, and don't count it.
    const clear = it.kind === 'review' && !done && status.reviewMinutesNeeded === 0
    return { ...it, auto: autoDone(it), done, clear }
  })
  const active = shown.filter((it) => !it.skipped && !it.clear)
  const doneCount = active.filter((it) => it.done).length
  const next = active.find((it) => !it.done)
  const totalBlocks = Math.ceil(choiceBlocks(day.choice))
  const blocks = [...new Set(shown.map((p) => p.block))].sort((a, b) => a - b)

  // A small cheer when the last item is ticked while you watch.
  const allDone = active.length > 0 && !next
  const [wasDone, setWasDone] = useState(allDone)
  useEffect(() => {
    if (allDone && !wasDone) celebrate({ confetti: true, title: 'Plan done!', sub: day.closedAt ? 'Rest now; sleep does the rest.' : 'Close the day to finish.', icon: 'trophy', color: 'var(--gold)', sound: 'finish' })
    setWasDone(allDone)
  }, [allDone, wasDone, day.closedAt])

  const linkFor = (item: PlanItem): string => {
    const broad = item.moduleId === settings.broadModule && item.moduleId !== settings.deepModule
    switch (item.kind) {
      case 'review':
        return href('review')
      case 'learn': {
        const target = broad ? data.next.broadLesson : data.next.deepLesson
        return target ? href('lesson', target) : href('path', item.moduleId ?? '')
      }
      case 'read': {
        const target = broad ? data.next.broadChunk : data.next.deepChunk
        return target ? href('chunk', target) : href('read', item.moduleId ?? '')
      }
      case 'practice':
        return href('quick', 15, item.moduleId ?? '')
      case 'quick':
        return href('quick', item.minutes <= 5 ? 5 : item.minutes <= 10 ? 10 : 15)
      case 'exam-weekly':
        return href('exam', 'weekly')
      case 'exam-monthly':
        return href('exam', 'monthly')
      case 'evening-recall':
        return href('recall')
      case 'close':
        return href('close')
    }
  }
  const gated = (it: PlanItem) => it.kind === 'learn' && !status.unlocked

  /** Starting an item in a Block that hasn't begun also starts that Block's timer. */
  const onStart = (it: PlanItem) => {
    if (singleBlock || t.phase !== 'idle' || it.block <= t.block || it.kind === 'close') return
    timer.start(settings.blockMinutes, settings.breakMinutes)
    void noteBlockStarted(it.block)
  }

  return (
    <>
      {next ? (
        <UpNext
          item={next}
          to={linkFor(next)}
          blockLabel={singleBlock ? null : `Block ${next.block} of ${totalBlocks}`}
          gated={gated(next)}
          reviewSoFar={Math.floor(status.reviewMinutesToday)}
          onStart={() => onStart(next)}
        />
      ) : (
        <AllDone closed={!!day.closedAt} rating={day.rating} />
      )}

      {t.phase !== 'idle' && <TimerStrip />}

      <QuestsCard />

      <div className="section-title-row">
        <div className="section-title">{day.short ? 'Next 20 minutes' : 'Your plan'}</div>
        <button className="btn small ghost" onClick={() => void setShort(!day.short)}>
          {day.short ? 'Full plan' : 'Only 20 min?'}
        </button>
      </div>
      <div className="day-progress" aria-label={`${doneCount} of ${active.length} done`}>
        <ProgressBar value={active.length ? doneCount / active.length : 0} />
        <span className="count">
          {doneCount}/{active.length}
        </span>
      </div>
      {!day.short && day.carried.length > 0 && (
        <p className="small muted" style={{ marginTop: -4 }}>
          {day.carried.length} left from {weekday(day.carried[0].from)}, added after review.
        </p>
      )}

      <ol className="plan">
        {shown.map((item, i) => (
          <PlanStep
            key={item.key}
            item={item}
            to={linkFor(item)}
            blockLabel={!singleBlock && blocks.length > 1 && shown[i - 1]?.block !== item.block ? `Block ${item.block}` : null}
            showModule={!!item.moduleId && item.moduleId !== settings.deepModule}
            current={item.key === next?.key}
            clear={item.clear}
            auto={item.auto}
            gated={gated(item)}
            adjustable={!day.short}
            onStart={() => onStart(item)}
          />
        ))}
      </ol>
    </>
  )
}

function UpNext({ item, to, blockLabel, gated, reviewSoFar, onStart }: { item: PlanItem; to: string; blockLabel: string | null; gated: boolean; reviewSoFar: number; onStart: () => void }) {
  const mod = moduleTitle(item.moduleId)
  return (
    <section className={`card up-next k-${item.kind}`} aria-label="Up next" key={item.key}>
      <div className="row-between">
        <div className="eyebrow">Up next{blockLabel ? ` · ${blockLabel}` : ''}</div>
        <button className="btn ghost small" onClick={() => void toggleDone(item.key)}>
          Mark done
        </button>
      </div>
      <div className="up-next-main">
        <span className="kind-badge">
          <Icon name={KIND_ICON[item.kind]} size={30} />
        </span>
        <div className="grow">
          <h2>{item.label}</h2>
          <div className="small muted" style={{ fontWeight: 700 }}>
            {item.minutes} min{mod ? ` · ${mod}` : ''}
          </div>
        </div>
      </div>
      <p className="small why">{gated ? `Opens after review: clear it, or do 25 min (${reviewSoFar} so far).` : item.note ?? item.reason}</p>
      {gated ? (
        <button className="btn primary block big" disabled>
          <Icon name="lock" size={18} /> Locked
        </button>
      ) : (
        <a className="btn primary block big" href={to} onClick={onStart}>
          Start
        </a>
      )}
    </section>
  )
}

function AllDone({ closed, rating }: { closed: boolean; rating?: DayRow['rating'] }) {
  return (
    <section className="card all-done k-close" aria-label="All done">
      <span className="kind-badge" style={{ ['--k' as string]: 'var(--gold)' }}>
        <Icon name="trophy" size={36} />
      </span>
      <h2 style={{ marginBottom: 4 }}>{closed ? 'Day closed' : 'Plan done'}</h2>
      <p className="small muted" style={{ fontWeight: 700 }}>
        {closed ? `${rating ? RATING_LABEL[rating] + '. ' : ''}Rest now; sleep does the rest.` : 'Nice work. Close the day to wrap up.'}
      </p>
      {!closed && (
        <a className="btn primary block big" href={href('close')}>
          Close the day
        </a>
      )}
    </section>
  )
}

function PlanStep({
  item,
  to,
  blockLabel,
  showModule,
  current,
  clear,
  auto,
  gated,
  adjustable,
  onStart,
}: {
  item: PlanItem
  to: string
  blockLabel: string | null
  showModule: boolean
  current: boolean
  clear: boolean
  auto: boolean
  gated: boolean
  adjustable: boolean
  onStart: () => void
}) {
  const [open, setOpen] = useState(false)
  const act = async (fn: () => Promise<void>) => {
    await fn()
    setOpen(false)
  }
  const state = item.skipped ? 'skipped' : item.done ? 'done' : clear ? 'clear' : current ? 'current' : 'todo'
  const swapTo = SWAPPABLE.includes(item.kind) ? SWAPPABLE.filter((k) => k !== item.kind) : []
  const shorter = item.kind === 'review' ? shorterReviewOptions(item.fullMinutes ?? item.minutes) : []
  const mod = showModule ? moduleTitle(item.moduleId) : undefined

  return (
    <>
      <li className={`plan-step ${state} k-${item.kind}`}>
        <button
          className="step-node"
          disabled={auto || item.skipped || clear}
          aria-pressed={!!item.done}
          aria-label={item.done ? `${item.label}: done${auto ? '' : '. Tap to undo'}` : `Mark ${item.label} done`}
          onClick={() => void toggleDone(item.key)}
        >
          <Icon name={item.done ? 'check' : KIND_ICON[item.kind]} size={24} />
        </button>
        {item.skipped ? (
          <div className="step-body">
            <s>{item.label}</s>
            <div className="meta">Skipped</div>
          </div>
        ) : (
          <a className="step-body" href={gated ? undefined : to} onClick={gated ? undefined : onStart} aria-disabled={gated || undefined}>
            <span>
              {item.label} {gated && <Icon name="lock" size={14} />}
            </span>
            <div className="meta">
              {blockLabel ? `${blockLabel} · ` : ''}
              {clear ? 'Nothing due' : `${item.minutes} min`}
              {mod ? ` · ${mod}` : ''}
              {item.carriedFrom ? ' · rolled over' : item.swappedFrom ? ' · swapped' : ''}
            </div>
          </a>
        )}
        {item.skipped ? (
          <button className="btn small ghost" onClick={() => void toggleSkip(item.key)}>
            Undo
          </button>
        ) : (
          adjustable &&
          !item.done &&
          !clear && (
            <button className="icon-btn" aria-expanded={open} aria-label={`Change ${item.label}`} onClick={() => setOpen(!open)}>
              <Icon name="dots" size={20} />
            </button>
          )
        )}
      </li>
      {open && (
        <li className="plan-adjust">
          {item.kind === 'review' ? (
            <div className="chips">
              <span className="tiny muted chips-label">Shorten (can't skip)</span>
              {shorter.map((m) => (
                <button key={m} className="chip" aria-pressed={item.minutes === m} onClick={() => void act(() => setShortened(item.key, m))}>
                  {m} min
                </button>
              ))}
              {item.fullMinutes && (
                <button className="chip" onClick={() => void act(() => setShortened(item.key, null))}>
                  Full {item.fullMinutes} min
                </button>
              )}
            </div>
          ) : (
            <div className="chips">
              {swapTo.length > 0 && <span className="tiny muted chips-label">Swap for</span>}
              {swapTo.map((k) => (
                <button key={k} className="chip" onClick={() => void act(() => setSwap(item.key, k))}>
                  {KIND_LABEL[k]}
                </button>
              ))}
              {item.swappedFrom && (
                <button className="chip" onClick={() => void act(() => setSwap(item.key, null))}>
                  Undo swap
                </button>
              )}
              <button className="chip" onClick={() => void act(() => toggleSkip(item.key))}>
                Skip
              </button>
            </div>
          )}
        </li>
      )}
    </>
  )
}

function TimerStrip() {
  const t = useBlockTimer()
  const total = (t.phase === 'focus' ? t.focusMinutes : t.breakMinutes) * 60
  return (
    <div className={`timer-strip ${t.phase === 'break' ? 'break' : ''}`} aria-label="Block timer">
      <div className="grow">
        <div className="tiny muted">{t.phase === 'focus' ? `Block ${t.block}` : 'Break'}</div>
        <div className="timer" aria-live="off">
          {formatClock(t.left)}
        </div>
        <ProgressBar value={1 - t.left / Math.max(1, total)} />
      </div>
      <button className="icon-btn" onClick={() => (t.pausedLeft === null ? timer.pause() : timer.resume())} aria-label={t.pausedLeft === null ? 'Pause' : 'Resume'}>
        <Icon name={t.pausedLeft === null ? 'pause' : 'play'} />
      </button>
      <button className="btn small" onClick={() => timer.skip()}>
        {t.phase === 'focus' ? 'End' : 'Skip'}
      </button>
    </div>
  )
}

// ---------- tomorrow questions ----------

/** Three questions about today's study, to answer from memory tomorrow. */
export function TomorrowQuestionsForm({ onSaved }: { onSaved?: (n: number) => void }) {
  const [qs, setQs] = useState(['', '', ''])
  const [saved, setSaved] = useState<number | null>(null)
  return (
    <div className="stack">
      {qs.map((q, i) => (
        <label key={i} className="field">
          Question {i + 1}
          <input type="text" value={q} onChange={(e) => setQs(qs.map((x, j) => (j === i ? e.target.value : x)))} />
        </label>
      ))}
      <button
        className="btn primary"
        disabled={!qs.some((q) => q.trim())}
        onClick={async () => {
          const n = await addTomorrowQuestions(qs.filter((q) => q.trim()).map((q) => ({ question: q.trim(), keyPoints: ['Check it against your notes or the book.'] })))
          setSaved(n)
          setQs(['', '', ''])
          onSaved?.(n)
        }}
      >
        Save for tomorrow
      </button>
      {saved !== null && (
        <div className="notice good small" role="status">
          {saved} question{saved === 1 ? '' : 's'} saved. They’ll be in tomorrow’s Review.
        </div>
      )}
    </div>
  )
}

export function TomorrowNewScreen() {
  const [done, setDone] = useState(false)
  return (
    <div>
      <PageHeader title="Three tomorrow questions" sub="Questions about today’s study you’ll answer from memory tomorrow." back="today" />
      <div className="card">
        <TomorrowQuestionsForm onSaved={() => setDone(true)} />
        {done && (
          <button className="btn small ghost" style={{ marginTop: 8 }} onClick={() => go('today')}>
            Back to Today
          </button>
        )}
      </div>
    </div>
  )
}
