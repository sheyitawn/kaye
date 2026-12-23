import { useEffect, useState } from 'react'
import { GoalBar, XpEarned } from '../ui/Quests'
import { Speakable } from '../ui/Speak'
import { Cheer } from '../ui/celebrate'
import { content, type Step } from '../content'
import { recordExam } from '../db/actions'
import { clearExamDraft, readExamDraft, writeExamDraft } from '../db/examDraft'
import { monthlyExamItems, moduleExamItems, quickSession, teachBackLesson, weeklyExamItems } from '../db/sessions'
import { correctAnswerText } from '../engine/answer'
import { quickCount } from '../engine/quickMix'
import { Player, accuracyOf, calibrationNote, xpOf, type Outcome, type PlayerItem } from '../player/Player'
import { Checklist, Empty, Inline, PageHeader, Rich } from '../ui/common'
import { back, go, href } from '../router'

// ---------- Quick session ----------

export function QuickScreen({ minutes, moduleId }: { minutes: number; moduleId?: string }) {
  const [items, setItems] = useState<PlayerItem[] | null>(null)
  const [outcomes, setOutcomes] = useState<Outcome[] | null>(null)
  const [round, setRound] = useState(0)
  useEffect(() => {
    setItems(null)
    setOutcomes(null)
    void quickSession(minutes, moduleId).then(setItems)
  }, [minutes, moduleId, round])

  if (!items) return null
  if (!items.length)
    return (
      <div>
        <PageHeader title="Quick session" back="today" />
        <Empty>
          Quick sessions mix questions from lessons you’ve passed. Pass your first lesson, then come back.
          <div style={{ marginTop: 16 }}>
            <a className="btn primary" href={href('path')}>
              Go to the path
            </a>
          </div>
        </Empty>
      </div>
    )
  if (outcomes) {
    const acc = accuracyOf(outcomes)
    const note = calibrationNote(outcomes)
    const errors = outcomes.filter((o) => o.errorId).length
    return (
      <div className="stack-lg">
        <Cheer c={acc >= 0.8 ? { confetti: true } : null} />
        <div className="end-hero">
          <div className="big">{Math.round(acc * 100)}%</div>
          <div className="muted">Quick session done · {outcomes.length} items</div>
        </div>
        <div className="card stats">
          <div className="stat">
            <b>
              <XpEarned xp={xpOf(outcomes)} />
            </b>
            <span>XP</span>
          </div>
          <div className="stat">
            <b>{outcomes.filter((o) => o.correct).length}</b>
            <span>right</span>
          </div>
          <div className="stat">
            <b>{errors}</b>
            <span>to Error Log</span>
          </div>
        </div>
        <GoalBar />
        {note && <div className="notice">{note}</div>}
        <div className="player-actions">
          <button className="btn primary block" onClick={() => setRound(round + 1)}>
            Another round
          </button>
          <a className="btn block" href={href('today')}>
            Done
          </a>
        </div>
      </div>
    )
  }
  return (
    <Player
      key={round}
      items={items}
      mode="quick"
      title={`Quick session, ${quickCount(minutes)} items`}
      onExit={() => back('today')}
      onDone={setOutcomes}
    />
  )
}

// ---------- Exams ----------

type ExamKind = 'module' | 'weekly' | 'monthly'

const EXAM_INFO: Record<ExamKind, { title: string; minutes: number; text: string }> = {
  module: {
    title: 'Module exam',
    minutes: 45,
    text: 'Closed-book. Questions drawn from the whole module. No feedback until the end. Pass mark is part of finishing the module.',
  },
  weekly: {
    title: 'Weekly exam',
    minutes: 90,
    text: 'Ten interleaved items from everything you’ve passed, one teach-back, then a short plan for next week. No feedback until the end.',
  },
  monthly: {
    title: 'Monthly exam',
    minutes: 120,
    text: 'Closed-book across every module you’ve studied. No feedback until the end.',
  },
}

export function ExamScreen({ kind, moduleId }: { kind: ExamKind; moduleId?: string }) {
  const module = moduleId ? content.modules.get(moduleId) : undefined
  const [items, setItems] = useState<PlayerItem[] | null>(null)
  const [phase, setPhase] = useState<'intro' | 'play' | 'teach' | 'plan' | 'end'>('intro')
  const [outcomes, setOutcomes] = useState<Outcome[]>([])
  /** Weekly exams are short and mix in paper problems, so only the long ones can be picked up again. */
  const keeps = kind !== 'weekly'
  const [draft, setDraft] = useState(() => (keeps ? readExamDraft(kind, moduleId) : null))
  const [teach, setTeach] = useState<{ title: string; keyPoints: string[]; moduleId: string } | null>(null)
  const [teachScore, setTeachScore] = useState(0)
  const [plan, setPlan] = useState('')
  const info = EXAM_INFO[kind]
  /** A module exam takes as long as its questions: 45 minutes for 20. */
  const minutes = kind === 'module' && module ? Math.round((module.exam.draw * 2.25) / 5) * 5 : info.minutes

  useEffect(() => {
    if (kind === 'module') setItems(module ? moduleExamItems(module) : [])
    else if (kind === 'weekly') {
      void weeklyExamItems().then(setItems)
      void teachBackLesson().then(setTeach)
    } else void monthlyExamItems().then(setItems)
  }, [kind, module])

  if (kind === 'module' && !module) return <Empty>That module doesn’t exist.</Empty>
  if (kind === 'module' && module!.coming.length > 0) return <Empty>The exam covers the whole module, so it opens when every unit is out.</Empty>
  if (!items) return null

  const save = async (all: Outcome[], note?: string) => {
    const scored = all.filter((o) => o.scored || o.selfMarked)
    const total = scored.length
    const score = total ? scored.reduce((s, o) => s + o.score, 0) / total : 0
    const passMark = module?.exam.passMark ?? 0.8
    await recordExam({
      kind,
      moduleId: module?.id ?? null,
      correct: scored.filter((o) => o.correct).length,
      total,
      score,
      passed: score >= passMark,
      note,
    })
    if (kind === 'weekly' && teach) {
      await recordExam({ kind: 'teachback', moduleId: teach.moduleId, correct: Math.round(teachScore * teach.keyPoints.length), total: teach.keyPoints.length, score: teachScore, passed: teachScore >= 0.7, note: teach.title })
    }
  }

  if (phase === 'intro') {
    return (
      <div>
        <PageHeader title={module ? `${info.title}: ${module.title}` : info.title} back="today" />
        <div className="card stack">
          <p>{info.text}</p>
          {kind === 'module' && module?.exam.note && <p>{module.exam.note}</p>}
          <div className="small muted">
            {items.length} items{module ? ` · pass mark ${Math.round(module.exam.passMark * 100)}%` : ''} · plan for about {minutes} minutes
          </div>
          {items.length === 0 && <div className="notice warn">Nothing to examine yet. Pass some lessons first.</div>}
          {draft && (
            <div className="notice">
              You stopped at question {draft.outcomes.length + 1} of {draft.items.length}. Your answers are still here.
            </div>
          )}
        </div>
        {items.length > 0 && (
          <div className="player-actions">
            {draft ? (
              <div className="stack">
                <button
                  className="btn primary block"
                  onClick={() => {
                    setItems(draft.items)
                    setPhase('play')
                  }}
                >
                  Carry on
                </button>
                <button
                  className="btn ghost block"
                  onClick={() => {
                    clearExamDraft(kind, moduleId)
                    setDraft(null)
                  }}
                >
                  Start a new exam
                </button>
              </div>
            ) : (
              <button className="btn primary block" onClick={() => setPhase('play')}>
                Start exam
              </button>
            )}
          </div>
        )}
      </div>
    )
  }

  if (phase === 'play') {
    return (
      <Player
        items={items}
        mode="exam"
        title={info.title}
        resume={draft?.outcomes}
        onProgress={keeps ? (all) => writeExamDraft(kind, moduleId, items, all) : undefined}
        onExit={() => back('today')}
        onDone={async (all) => {
          setOutcomes(all)
          clearExamDraft(kind, moduleId)
          if (kind === 'weekly' && teach) setPhase('teach')
          else if (kind === 'weekly') setPhase('plan')
          else {
            await save(all)
            setPhase('end')
          }
          window.scrollTo({ top: 0 })
        }}
      />
    )
  }

  if (phase === 'teach' && teach) {
    return (
      <div className="stack-lg">
        <div>
          <div className="step-kind">Teach-back</div>
          <h2>Teach “{teach.title}”</h2>
          <p>Explain it out loud, or in writing, as if to a friend who hasn’t studied it. About three minutes. Then tick what you covered.</p>
          <Speakable>
            <textarea aria-label="Your explanation" placeholder="Optional: write it here, or tap Speak and explain it out loud…" />
          </Speakable>
        </div>
        <Checklist points={teach.keyPoints} onChange={(t) => setTeachScore(t.filter(Boolean).length / t.length)} />
        <div className="player-actions">
          <button className="btn primary block" onClick={() => setPhase('plan')}>
            Continue
          </button>
        </div>
      </div>
    )
  }

  if (phase === 'plan') {
    return (
      <div className="stack-lg">
        <div>
          <div className="step-kind">Plan next week</div>
          <h2>What will next week cover?</h2>
          <p className="small muted">Look at the mistakes from this exam. Which lessons need a re-do, and what’s new?</p>
          <textarea aria-label="Plan for next week" value={plan} onChange={(e) => setPlan(e.target.value)} />
        </div>
        <div className="player-actions">
          <button
            className="btn primary block"
            onClick={async () => {
              await save(outcomes, plan.trim() || undefined)
              setPhase('end')
            }}
          >
            Finish exam
          </button>
        </div>
      </div>
    )
  }

  const scored = outcomes.filter((o) => o.scored || o.selfMarked)
  const score = scored.length ? scored.reduce((s, o) => s + o.score, 0) / scored.length : 0
  const passMark = module?.exam.passMark
  return (
    <div className="stack-lg">
      <Cheer c={passMark === undefined || score >= passMark ? { confetti: true } : null} />
      <div className="end-hero">
        <div className="big">{Math.round(score * 100)}%</div>
        <div className="muted">
          {info.title}
          {passMark !== undefined && (score >= passMark ? ' passed' : ` · pass mark ${Math.round(passMark * 100)}%`)}
        </div>
      </div>
      {outcomes.some((o) => o.errorId) && <div className="notice warn">Wrong answers went to the Error Log for re-tries.</div>}
      <div>
        <div className="section-title">Your answers</div>
        <ol className="list">
          {outcomes.map((o, i) => (
            <ExamReviewRow key={i} n={i + 1} step={o.item.step} outcome={o} />
          ))}
        </ol>
      </div>
      <div className="player-actions">
        <button className="btn primary block" onClick={() => go('today')}>
          Done
        </button>
      </div>
    </div>
  )
}

function promptOf(step: Step): string {
  switch (step.type) {
    case 'concept':
      return step.title ?? ''
    case 'cloze':
      return step.text
    default:
      return step.prompt
  }
}

function ExamReviewRow({ n, step, outcome }: { n: number; step: Step; outcome: Outcome }) {
  const [open, setOpen] = useState(!outcome.correct)
  return (
    <li>
      <button className="row btn ghost block" style={{ justifyContent: 'flex-start', textAlign: 'left', height: 'auto', padding: '8px 4px' }} onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className={`pill ${outcome.correct ? 'correct' : outcome.score > 0 ? 'accent' : 'bad'}`}>{outcome.correct ? '✓' : outcome.score > 0 ? '½' : '✗'}</span>
        <span className="grow small">
          {n}. <Inline text={promptOf(step)} />
        </span>
      </button>
      {open && (
        <div className="small" style={{ padding: '4px 4px 8px 44px' }}>
          {step.type === 'notebook' ? (
            <Rich text={step.modelAnswer} />
          ) : (
            <>
              <Rich className="answer" text={correctAnswerText(step)} />
              {'explanation' in step && step.explanation && <Rich text={step.explanation} className="muted" />}
            </>
          )}
        </div>
      )}
    </li>
  )
}

