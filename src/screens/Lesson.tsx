import { useMemo, useState } from 'react'
import { GoalBar, XpEarned } from '../ui/Quests'
import { Cheer } from '../ui/celebrate'
import { useLiveQuery } from 'dexie-react-hooks'
import { content } from '../content'
import { db } from '../db/db'
import {
  addNotebookPage,
  addTomorrowQuestions,
  dayStatus,
  finishLesson,
  lessonOrder,
  normalizePageId,
  tomorrowFromLesson,
  type LessonFinish,
} from '../db/actions'
import { isScored } from '../content/schema'
import { LESSON_PASS, MAX_MASTERY } from '../engine/lessons'
import { daysBetween, formatRelativeDays } from '../engine/dates'
import { Player, accuracyOf, calibrationNote, xpOf, type Outcome, type PlayerItem } from '../player/Player'
import { Empty, Inline, PageHeader, Rich } from '../ui/common'
import { Icon } from '../ui/Icon'
import { go, href } from '../router'

export function Mastery({ level }: { level: number }) {
  return (
    <span className="mastery" role="img" aria-label={`Mastery ${level} of ${MAX_MASTERY}`}>
      {Array.from({ length: MAX_MASTERY }, (_, i) => (
        <i key={i} className={i < level ? 'on' : ''} />
      ))}
    </span>
  )
}

export function LessonScreen({ id }: { id: string }) {
  const ref = content.lessons.get(id)
  const state = useLiveQuery(async () => {
    const order = ref ? lessonOrder(ref.module.id) : []
    const i = order.indexOf(id)
    const prev = i > 0 ? await db.lessonProgress.get(order[i - 1]) : undefined
    return {
      progress: await db.lessonProgress.get(id),
      prevPassed: i <= 0 || !!prev?.passed,
      status: await dayStatus(),
      next: i >= 0 && i + 1 < order.length ? order[i + 1] : null,
    }
  }, [id])
  const [phase, setPhase] = useState<'intro' | 'play' | 'end'>('intro')
  const [end, setEnd] = useState<{ outcomes: Outcome[]; finish: LessonFinish; tomorrow: string[] } | null>(null)
  const [run, setRun] = useState(0)
  const items = useMemo<PlayerItem[]>(() => (ref ? ref.lesson.steps.map((step) => ({ step, lessonId: ref.lesson.id, moduleId: ref.module.id })) : []), [ref])

  if (!ref) return <Empty>That lesson doesn’t exist.</Empty>
  if (ref.module.status === 'draft') return <DraftLesson key={id} id={id} />
  if (!state) return null
  const { lesson, module, unit } = ref
  const { progress, prevPassed, status } = state
  const isNew = !progress?.passed
  const scoredCount = lesson.steps.filter(isScored).length

  if (phase === 'play') {
    return (
      <Player
        key={run}
        items={items}
        mode="lesson"
        title={lesson.title}
        onExit={() => setPhase('intro')}
        onDone={async (outcomes) => {
          const acc = accuracyOf(outcomes)
          const finish = await finishLesson(lesson.id, acc)
          let tomorrow: string[] = []
          if (finish.progress.passed && acc >= LESSON_PASS) {
            const qs = tomorrowFromLesson(lesson.id)
            await addTomorrowQuestions(qs)
            tomorrow = qs.map((q) => q.question)
          }
          setEnd({ outcomes, finish, tomorrow })
          setPhase('end')
          window.scrollTo({ top: 0 })
        }}
      />
    )
  }

  if (phase === 'end' && end) {
    return (
      <LessonEnd
        end={end}
        notebookTask={lesson.notebookTask}
        moduleId={module.id}
        next={state.next}
        onRetry={() => {
          setRun(run + 1)
          setPhase('play')
        }}
      />
    )
  }

  const gateClosed = isNew && !status.unlocked
  const locked = isNew && !prevPassed
  return (
    <div>
      <PageHeader title={lesson.title} sub={`${module.title} · ${unit.title}`} back="path" />
      <div className="card stack">
        {lesson.summary && <Rich text={lesson.summary} />}
        <div className="row wrap small muted" style={{ gap: 12 }}>
          <span>
            <Icon name="clock" size={16} /> about {lesson.minutes} min
          </span>
          <span>{lesson.steps.length} steps</span>
          <span>{scoredCount} scored</span>
          <span>pass at {Math.round(LESSON_PASS * 100)}%</span>
        </div>
        {progress && (
          <div className="row between small">
            <span>
              Best {Math.round(progress.bestAccuracy * 100)}% · {progress.attempts} attempt{progress.attempts === 1 ? '' : 's'}
            </span>
            <Mastery level={progress.mastery} />
          </div>
        )}
        {progress?.passed && progress.nextDue !== null && (
          <div className="small">
            Next re-check: <strong>{formatRelativeDays(daysBetween(Date.now(), progress.nextDue))}</strong>
            {progress.nextDue > Date.now() && <span className="muted"> (doing it before then is practice and won’t raise mastery)</span>}
          </div>
        )}
        {lesson.notebookTask && (
          <div className="notice">
            <strong>Notebook page {lesson.notebookTask.page}:</strong> <Inline text={lesson.notebookTask.prompt} />
          </div>
        )}
      </div>

      {locked ? (
        <div className="notice warn" style={{ marginTop: 16 }}>
          <Icon name="lock" size={18} /> Pass the lesson before this one first.
        </div>
      ) : gateClosed ? (
        <div className="notice warn" style={{ marginTop: 16 }}>
          <strong>Review first.</strong> New lessons open once today’s review is clear or you’ve done 25 minutes of it (
          {Math.floor(status.reviewMinutesToday)} so far).
          <div style={{ marginTop: 10 }}>
            <a className="btn primary" href={href('review')}>
              Go to Review
            </a>
          </div>
        </div>
      ) : (
        <div className="player-actions">
          {isNew && status.newLimitReached && (
            <div className="notice small">Today’s new-card limit is reached. This lesson’s cards will start tomorrow.</div>
          )}
          <button className="btn primary block" onClick={() => setPhase('play')} autoFocus>
            {progress?.passed ? (progress.nextDue !== null && progress.nextDue <= Date.now() ? 'Start re-check' : 'Practise again') : 'Start lesson'}
          </button>
        </div>
      )}
    </div>
  )
}

/** A lesson from a module still being written: try it, with nothing saved. */
function DraftLesson({ id }: { id: string }) {
  const { lesson, module, unit } = content.lessons.get(id)!
  const items = useMemo<PlayerItem[]>(() => lesson.steps.map((step) => ({ step, lessonId: lesson.id, moduleId: module.id })), [lesson, module])
  const [phase, setPhase] = useState<'intro' | 'play' | 'end'>('intro')
  const [acc, setAcc] = useState(0)
  const order = lessonOrder(module.id)
  const next = order[order.indexOf(id) + 1]
  if (phase === 'play')
    return (
      <Player
        items={items}
        mode="lesson"
        preview
        title={lesson.title}
        onExit={() => setPhase('intro')}
        onDone={(outcomes) => {
          setAcc(accuracyOf(outcomes))
          setPhase('end')
          window.scrollTo({ top: 0 })
        }}
      />
    )
  return (
    <div>
      <PageHeader title={lesson.title} sub={`${module.title} · ${unit.title}`} back={`draft/${module.id}`} />
      <div className="card stack">
        {phase === 'end' ? (
          <div className="end-hero">
            <div className="big">{Math.round(acc * 100)}%</div>
            <div className="muted">Preview finished</div>
          </div>
        ) : (
          lesson.summary && <Rich text={lesson.summary} />
        )}
        <div className="row wrap small muted" style={{ gap: 12 }}>
          <span>
            <Icon name="clock" size={16} /> about {lesson.minutes} min
          </span>
          <span>{lesson.steps.length} steps</span>
          <span>{lesson.cards.length} cards</span>
        </div>
        <div className="notice warn">
          <strong>Draft.</strong> Nothing here is saved: no XP, streak or cards.
        </div>
      </div>
      <div className="player-actions">
        {phase === 'end' && next ? (
          <button className="btn primary block" onClick={() => go('lesson', next)}>
            Next lesson
          </button>
        ) : (
          <button className="btn primary block" onClick={() => setPhase('play')} autoFocus>
            {phase === 'end' ? 'Try it again' : 'Preview lesson'}
          </button>
        )}
        <a className="btn block" href={href('draft', module.id)}>
          Back to the draft
        </a>
      </div>
    </div>
  )
}

function LessonEnd({
  end,
  notebookTask,
  moduleId,
  next,
  onRetry,
}: {
  end: { outcomes: Outcome[]; finish: LessonFinish; tomorrow: string[] }
  notebookTask?: { page: string; prompt: string }
  moduleId: string
  next: string | null
  onRetry: () => void
}) {
  const { outcomes, finish, tomorrow } = end
  const acc = accuracyOf(outcomes)
  const passed = acc >= LESSON_PASS
  const note = calibrationNote(outcomes)
  const errors = outcomes.filter((o) => o.errorId).length
  const [pageSaved, setPageSaved] = useState(false)
  const p = finish.progress
  return (
    <div className="stack-lg">
      <Cheer c={passed ? { confetti: true } : null} />
      <div className="end-hero">
        {passed && (
          <span className="kind-badge end-badge" style={{ ['--k' as string]: 'var(--gold)' }}>
            <Icon name="trophy" size={34} />
          </span>
        )}
        <div className="big">{Math.round(acc * 100)}%</div>
        <div className="muted">{passed ? (finish.firstPass ? 'Lesson passed' : 'Passed') : `Below ${Math.round(LESSON_PASS * 100)}%: not passed yet`}</div>
      </div>
      <div className="card stats">
        <div className="stat">
          <b>
            <XpEarned xp={xpOf(outcomes)} />
          </b>
          <span>XP</span>
        </div>
        <div className="stat">
          <b>{finish.cardsAdded}</b>
          <span>cards added</span>
        </div>
        <div className="stat">
          <b>
            <Mastery level={p.mastery} />
          </b>
          <span>mastery {p.mastery}/5</span>
        </div>
        <div className="stat">
          <b>{p.nextDue !== null ? formatRelativeDays(daysBetween(Date.now(), p.nextDue)) : '—'}</b>
          <span>next re-check</span>
        </div>
      </div>
      <GoalBar />
      {note && <div className="notice">{note}</div>}
      {errors > 0 && (
        <div className="notice warn">
          {errors} mistake{errors > 1 ? 's' : ''} went to the Error Log. They come back for a re-try in Review.
        </div>
      )}
      {!passed && <div className="notice bad">No cards are added until you pass. Try it again later today or tomorrow.</div>}
      {tomorrow.length > 0 && (
        <div className="card">
          <h3>Tomorrow’s questions</h3>
          <p className="small muted">You’ll answer these from memory in tomorrow’s Review.</p>
          <ol className="small" style={{ paddingLeft: '1.2em', margin: 0 }}>
            {tomorrow.map((q) => (
              <li key={q}>
                <Inline text={q} />
              </li>
            ))}
          </ol>
        </div>
      )}
      {notebookTask && passed && (
        <div className="card">
          <h3>Paper task · page {notebookTask.page}</h3>
          <Rich className="small" text={notebookTask.prompt} />
          <button
            className="btn small"
            disabled={pageSaved}
            onClick={async () => {
              const ref = content.lessons.get(outcomes[0]?.item.lessonId ?? '')
              // A task can name more than one page ("A-0, B-0").
              for (const page of notebookTask.page.split(/[,;]\s*/))
                if (normalizePageId(page)) await addNotebookPage(page, moduleId, ref?.lesson.title ?? notebookTask.prompt)
              setPageSaved(true)
            }}
          >
            {pageSaved ? 'Added to page index' : `I’ve written page ${notebookTask.page}`}
          </button>
        </div>
      )}
      <div className="player-actions">
        {passed && next ? (
          <button className="btn primary block" onClick={() => go('lesson', next)}>
            Next lesson
          </button>
        ) : !passed ? (
          <button className="btn primary block" onClick={onRetry}>
            Try again
          </button>
        ) : null}
        <a className="btn block" href={href('path')}>
          Back to the path
        </a>
      </div>
    </div>
  )
}
