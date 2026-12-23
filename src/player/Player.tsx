import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Speakable } from '../ui/Speak'
import { play } from '../ui/sound'
import { isScored, type Step } from '../content/schema'
import { checkAnswer, correctAnswerText, type CheckResult, type Response } from '../engine/answer'
import { ERROR_TYPES, ERROR_TYPE_LABELS, type ErrorType } from '../engine/errors'
import { logError, makeActivityTimer, recordStep, setErrorType } from '../db/actions'
import type { BlockType, StepResultRow } from '../db/db'
import { Checklist, Inline, ProgressBar, Rich, SelfMark } from '../ui/common'
import { Icon } from '../ui/Icon'
import { Diagram } from '../widgets/LazyDiagram'
import { ChoiceInput, ClozeInput, LabelInput, MatchInput, MultiInput, OrderInput, SortInput, TypedInput } from '../steps/Steps'

export type PlayerMode = StepResultRow['mode']

export interface PlayerItem {
  step: Step
  lessonId: string
  moduleId: string
  /** Error Log entry this item re-tries (retry mode). */
  errorId?: string
}

export interface Outcome {
  item: PlayerItem
  /** Auto-checked: counts towards accuracy. */
  scored: boolean
  correct: boolean
  score: number
  confidence: number | null
  illusion: boolean
  errorId?: string
  /** Recall and notebook steps the learner marked. */
  selfMarked: boolean
}

const KIND_LABEL: Record<Step['type'], string> = {
  pretest: 'Pretest · guess first',
  concept: 'Learn',
  mcq: 'Question',
  multi: 'Question',
  cloze: 'Fill the blanks',
  typed: 'Answer in your words',
  order: 'Put in order',
  match: 'Match',
  sort: 'Sort',
  recall: 'Recall · from memory',
  notebook: 'Notebook',
  predict: 'Predict',
  label: 'Label',
}

const TIMER_TYPE: Record<PlayerMode, BlockType> = { lesson: 'learn', quick: 'quick', exam: 'exam', retry: 'review' }

export function Player({
  items,
  mode,
  title,
  onExit,
  onDone,
  resume,
  onProgress,
}: {
  items: PlayerItem[]
  mode: PlayerMode
  title: string
  onExit: () => void
  onDone: (outcomes: Outcome[]) => void
  /** Answers given before a break: carry on after them. Only for lists where every item is answered. */
  resume?: Outcome[]
  onProgress?: (outcomes: Outcome[]) => void
}) {
  const [idx, setIdx] = useState(resume?.length ?? 0)
  const [response, setResponse] = useState<Response | null>(null)
  const [result, setResult] = useState<CheckResult | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [confidence, setConfidence] = useState<number | null>(null)
  const [outcomes, setOutcomes] = useState<Outcome[]>(resume ?? [])
  const [ticked, setTicked] = useState<boolean[]>([])
  const [errorType, setErrType] = useState<ErrorType>('concept')
  const [busy, setBusy] = useState(false)
  /** Auto-checked answers right in a row, this session. */
  const [run, setRun] = useState(0)
  /** Outcome of the step on screen once checked (kept in state: items may be re-created by the parent). */
  const [currentOutcome, setCurrent] = useState<Outcome | null>(null)
  const timer = useRef(makeActivityTimer(TIMER_TYPE[mode], items[0]?.moduleId ?? null))
  const mainRef = useRef<HTMLDivElement>(null)

  const item = items[idx]
  const step = item?.step
  const scored = step ? isScored(step) : false
  const exam = mode === 'exam'

  const onResponse = useCallback((r: Response | null) => setResponse(r), [])

  // Log active time while the player is open.
  useEffect(() => {
    const t = timer.current
    return () => void t.leave()
  }, [])

  const advance = useCallback(
    async (outcome: Outcome | null) => {
      const all = outcome && !currentOutcome ? [...outcomes, outcome] : outcomes
      void timer.current(item.moduleId)
      if (idx + 1 >= items.length) {
        onDone(all)
        return
      }
      setOutcomes(all)
      onProgress?.(all)
      setIdx(idx + 1)
      setResponse(null)
      setResult(null)
      setRevealed(false)
      setConfidence(null)
      setTicked([])
      setErrType('concept')
      setCurrent(null)
      mainRef.current?.focus()
      window.scrollTo({ top: 0 })
    },
    [currentOutcome, outcomes, item, idx, items.length, onDone, onProgress],
  )

  const record = async (r: CheckResult, isScoredStep: boolean, selfMarked = false): Promise<Outcome> => {
    const shared = { item, scored: isScoredStep, correct: r.correct, score: r.score, confidence: isScoredStep ? confidence : null, selfMarked }
    const saved = await recordStep({
      stepId: step.id,
      lessonId: item.lessonId,
      moduleId: item.moduleId,
      scored: isScoredStep,
      correct: r.correct,
      score: r.score,
      confidence: isScoredStep ? confidence : null,
      mode,
    })
    return { ...shared, illusion: saved.illusion, errorId: saved.errorId }
  }

  /** Check the answer (or, in an exam, submit it and move on). */
  const check = async () => {
    if (!response || busy) return
    setBusy(true)
    try {
      const r = checkAnswer(step, response)
      const o = await record(r, scored)
      if (exam) {
        await advance(o)
        return
      }
      setResult(r)
      setRevealed(true)
      const tone = feedbackTone(step, r)
      if (tone === 'good') {
        play('correct', { level: run + 1 })
        setRun(run + 1)
      } else if (tone === 'bad') {
        play('wrong')
        setRun(0)
      }
      setCurrent(o)
      setOutcomes((prev) => [...prev, o])
    } finally {
      setBusy(false)
    }
  }

  const selfMark = async (score: number) => {
    if (busy) return
    setBusy(true)
    try {
      const o = await record({ correct: score >= 1, score }, false, true)
      if (step.type === 'notebook' && score < 1 && mode !== 'retry' && mode !== 'exam') {
        o.errorId = await logError({ moduleId: item.moduleId, source: 'notebook', refId: step.id, page: step.page, prompt: step.prompt })
      }
      await advance(o)
    } finally {
      setBusy(false)
    }
  }

  const primary = (): { label: string; disabled: boolean; run: () => void } => {
    if (!step) return { label: 'Done', disabled: true, run: () => {} }
    if (step.type === 'concept') return { label: 'Continue', disabled: busy, run: () => void advance(null) }
    if (step.type === 'recall') {
      if (!revealed) return { label: 'Show key points', disabled: false, run: () => setRevealed(true) }
      const share = ticked.length ? ticked.filter(Boolean).length / ticked.length : 0
      return { label: 'Continue', disabled: busy, run: () => void selfMark(share) }
    }
    if (step.type === 'notebook') {
      if (!revealed) return { label: 'Show model answer', disabled: false, run: () => setRevealed(true) }
      return { label: '', disabled: true, run: () => {} }
    }
    if (!revealed) return { label: exam ? (idx + 1 === items.length ? 'Submit exam' : 'Next') : 'Check', disabled: !response || busy, run: () => void check() }
    return { label: idx + 1 === items.length ? 'Finish' : 'Continue', disabled: busy, run: () => void advance(null) }
  }
  const action = primary()

  // Enter runs the main action (Shift+Enter for new lines in text boxes).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return
      const el = e.target as HTMLElement
      // Enter on an answer control (an option, a confidence number, a sort chip) checks the answer;
      // other buttons keep their own Enter.
      if (el.tagName === 'BUTTON' && !el.closest('.options, .confidence, .chips')) return
      if (el.tagName === 'SELECT' || el.tagName === 'A') return
      if (el.tagName === 'TEXTAREA' && step?.type !== 'typed') return
      if (action.disabled || !action.label) return
      e.preventDefault()
      action.run()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const progress = useMemo(() => (items.length ? (idx + (revealed ? 1 : 0)) / items.length : 0), [idx, revealed, items.length])
  if (!step) return null

  const showFeedback = !exam && revealed && step.type !== 'recall' && step.type !== 'notebook' && !!result
  const tone = revealed && result ? feedbackTone(step, result) : null

  const pickErrorType = (t: ErrorType) => {
    setErrType(t)
    if (currentOutcome?.errorId) void setErrorType(currentOutcome.errorId, t)
  }

  return (
    <div>
      <div className="player-head">
        <button
          className="icon-btn"
          aria-label="Leave"
          onClick={() => {
            if (idx === 0 && !revealed) return onExit()
            if (window.confirm(onProgress ? 'Leave now? You can carry on from here within a day.' : 'Leave now? Answers so far are saved, but this session will not count as finished.')) onExit()
          }}
        >
          <Icon name="close" />
        </button>
        <ProgressBar value={progress} label={`${title}: step ${idx + 1} of ${items.length}`} />
        <span className="small muted" aria-hidden>
          {idx + 1}/{items.length}
        </span>
      </div>

      <div ref={mainRef} tabIndex={-1} style={{ outline: 'none' }} aria-live="polite" className="step-enter" key={`step-${idx}`}>
        <div className="step-kind">{exam ? `Exam · question ${idx + 1}` : step.type === 'typed' && step.number ? 'Work it out' : KIND_LABEL[step.type]}</div>
        <div className={revealed && tone === 'bad' ? 'shake' : undefined}>
          <StepBody key={`${step.id}-${idx}`} step={step} revealed={revealed} result={result} onResponse={onResponse} onTicked={setTicked} />
        </div>
      </div>

      <div className={`player-actions${showFeedback && tone ? ` sheet ${tone}` : ''}`}>
        {showFeedback && <Feedback step={step} result={result} outcome={currentOutcome} mode={mode} errorType={errorType} onErrorType={pickErrorType} run={run} />}
        {scored && !revealed && (
          <div className="confidence" role="group" aria-label="How sure are you? Optional">
            <span className="label">How sure? (optional)</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} aria-pressed={confidence === n} onClick={() => setConfidence(confidence === n ? null : n)} aria-label={`Confidence ${n} of 5`}>
                {n}
              </button>
            ))}
          </div>
        )}
        {step.type === 'notebook' && revealed ? (
          <SelfMark onMark={(v) => void selfMark(v)} disabled={busy} />
        ) : (
          <button className="btn primary block" disabled={action.disabled} onClick={action.run} data-sound={action.label === 'Check' ? 'none' : undefined}>
            {action.label}
          </button>
        )}
      </div>
    </div>
  )
}

function StepBody({
  step,
  revealed,
  result,
  onResponse,
  onTicked,
}: {
  step: Step
  revealed: boolean
  result: CheckResult | null
  onResponse: (r: Response | null) => void
  onTicked: (t: boolean[]) => void
}) {
  const common = { revealed, result, onResponse }
  switch (step.type) {
    case 'concept':
      return (
        <div>
          {step.title && <h2>{step.title}</h2>}
          <Rich text={step.body} />
          {step.diagram && <Diagram spec={step.diagram} interactive />}
          {step.example && (
            <div className="concept-example">
              <Rich text={step.example} />
            </div>
          )}
          {step.source && <div className="source">Source: {step.source}</div>}
        </div>
      )
    case 'pretest':
    case 'mcq':
      return (
        <div>
          <div className="prompt">
            <Rich text={step.prompt} />
          </div>
          {step.type === 'pretest' && !revealed && <p className="small muted">Not scored. Guessing before you learn makes the answer stick better.</p>}
          <ChoiceInput step={step} {...common} />
        </div>
      )
    case 'predict':
      return (
        <div>
          <div className="prompt">
            <Rich text={step.prompt} />
          </div>
          <ChoiceInput step={step} {...common} />
          {revealed && <NowCheck step={step} />}
        </div>
      )
    case 'multi':
      return (
        <div>
          <div className="prompt">
            <Rich text={step.prompt} />
          </div>
          <MultiInput step={step} {...common} />
        </div>
      )
    case 'cloze':
      return <ClozeInput step={step} {...common} />
    case 'typed':
      return (
        <div>
          <div className="prompt">
            <Rich text={step.prompt} />
          </div>
          <TypedInput step={step} {...common} />
        </div>
      )
    case 'order':
      return (
        <div>
          <div className="prompt">
            <Rich text={step.prompt} />
          </div>
          <OrderInput step={step} {...common} />
        </div>
      )
    case 'match':
      return (
        <div>
          <div className="prompt">
            <Rich text={step.prompt} />
          </div>
          <MatchInput step={step} {...common} />
        </div>
      )
    case 'sort':
      return (
        <div>
          <div className="prompt">
            <Rich text={step.prompt} />
          </div>
          <SortInput step={step} {...common} />
        </div>
      )
    case 'label':
      return (
        <div>
          <div className="prompt">
            <Rich text={step.prompt} />
          </div>
          <LabelInput step={step} {...common} />
        </div>
      )
    case 'recall':
      return (
        <div>
          <div className="prompt">
            <Rich text={step.prompt} />
          </div>
          <p className="small muted">
            {step.page ? `Write it on notebook page ${step.page}, or type it here.` : 'Write it on paper, or type it here.'} No peeking: retrieval is the
            point.
          </p>
          <Speakable disabled={revealed}>
            <textarea aria-label="Your recall" placeholder="Everything you remember…" disabled={revealed} />
          </Speakable>
          {revealed && (
            <div style={{ marginTop: 16 }}>
              <p className="small">
                <strong>Tick each key point you got.</strong>
              </p>
              <Checklist points={step.keyPoints} onChange={onTicked} />
            </div>
          )}
        </div>
      )
    case 'notebook':
      return (
        <div>
          <div className="prompt">
            <Rich text={step.prompt} />
          </div>
          <div className="notice">
            <Icon name="notebook" size={18} /> Work it on paper{step.page ? `, page ${step.page}` : ''}. Then compare.
          </div>
          {revealed && (
            <div className="card" style={{ marginTop: 16 }}>
              <h3>Model answer</h3>
              <Rich text={step.modelAnswer} />
              {step.keyPoints && (
                <div style={{ marginTop: 12 }}>
                  <Checklist points={step.keyPoints} onChange={onTicked} />
                </div>
              )}
              <p className="small muted" style={{ marginTop: 12 }}>
                How did yours compare? Anything short of “Got it” goes to the Error Log for a re-try.
              </p>
            </div>
          )}
        </div>
      )
  }
}

/** What to try after a prediction. The answer sheet covers the lower half, so this slides into view. */
function NowCheck({ step }: { step: Extract<Step, { type: 'predict' }> }) {
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const t = setTimeout(() => top.current?.scrollIntoView({ block: 'start', behavior: calm ? 'instant' : 'smooth' }), 500)
    return () => clearTimeout(t)
  }, [])
  return (
    <div ref={top} style={{ scrollMarginTop: 12 }}>
      <div className="notice" style={{ marginTop: 16 }}>
        <strong>Now check: </strong>
        <Inline text={step.check} />
      </div>
      <Diagram spec={step.diagram} interactive />
    </div>
  )
}

function feedbackTone(step: Step, result: CheckResult): 'good' | 'bad' | 'neutral' {
  if (step.type === 'pretest') return 'neutral'
  return result.correct ? 'good' : 'bad'
}

function Feedback({
  step,
  result,
  outcome,
  mode,
  errorType,
  onErrorType,
  run,
}: {
  step: Step
  result: CheckResult | null
  outcome: Outcome | null
  mode: PlayerMode
  errorType: ErrorType
  onErrorType: (t: ErrorType) => void
  run: number
}) {
  if (!result) return null
  const pretest = step.type === 'pretest'
  const explanation = 'explanation' in step ? step.explanation : undefined
  const tone = feedbackTone(step, result)
  const partial = !result.correct && result.score > 0
  return (
    <div className={`feedback ${tone}`} role="status">
      <div className="feedback-head">
        <span className="feedback-icon">
          <Icon name={tone === 'good' ? 'check' : tone === 'bad' ? 'cross' : 'sparkle'} size={24} />
        </span>
        <h3>
          {pretest
            ? result.correct
              ? 'Good guess!'
              : 'Now you know what to look for'
            : result.correct
              ? 'Correct!'
              : partial
                ? `Partly right · ${Math.round(result.score * 100)}%`
                : 'Not quite'}
        </h3>
        {tone === 'good' && run >= 3 && (
          <span className="combo" key={run}>
            <Icon name="bolt" size={16} />
            {run} in a row
          </span>
        )}
      </div>
      {!result.correct && step.type !== 'typed' && step.type !== 'cloze' && (
        <Rich className="answer" text={correctAnswerText(step)} />
      )}
      {explanation && <Rich text={explanation} className="small" />}
      {step.source && <div className="source">Source: {step.source}</div>}
      {outcome?.illusion && (
        <div className="notice warn" style={{ marginTop: 10 }}>
          <strong>Illusion of knowing:</strong> you were sure and it was wrong. It comes back tomorrow, then in 3 and 14 days.
        </div>
      )}
      {!pretest && !result.correct && mode !== 'retry' && outcome?.errorId && (
        <div style={{ marginTop: 12 }}>
          <div className="small" style={{ fontWeight: 600, marginBottom: 6 }}>
            Logged in the Error Log. What kind of mistake?
          </div>
          <div className="chips" role="radiogroup" aria-label="Kind of mistake">
            {ERROR_TYPES.map((t) => (
              <button key={t} className="chip" role="radio" aria-checked={errorType === t} aria-pressed={errorType === t} onClick={() => onErrorType(t)}>
                {ERROR_TYPE_LABELS[t]}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/** Accuracy over auto-checked steps (recall and notebook are self-marked and don't count). */
export function accuracyOf(outcomes: Outcome[]): number {
  const s = outcomes.filter((o) => o.scored)
  return s.length ? s.reduce((a, o) => a + o.score, 0) / s.length : 0
}

/** 10 XP per right answer, partial credit counts, 5 per self-marked recall or notebook step. */
export function xpOf(outcomes: Outcome[]): number {
  return Math.round(outcomes.reduce((a, o) => a + (o.scored ? 10 * o.score : o.selfMarked ? 5 : 0), 0))
}

/** One line on how well confidence matched results. */
export function calibrationNote(outcomes: Outcome[]): string | null {
  const rated = outcomes.filter((o) => o.scored && o.confidence !== null)
  if (rated.length < 3) return null
  const illusions = rated.filter((o) => o.illusion).length
  const unsureRight = rated.filter((o) => o.correct && (o.confidence ?? 0) <= 2).length
  const meanConf = rated.reduce((a, o) => a + (o.confidence! - 1) / 4, 0) / rated.length
  const acc = rated.filter((o) => o.correct).length / rated.length
  if (illusions) return `${illusions} confident answer${illusions > 1 ? 's were' : ' was'} wrong: illusions of knowing. They come back tomorrow.`
  if (unsureRight >= 2) return `You were unsure on ${unsureRight} answers you got right. You know more than you think; they'll come up again to firm up.`
  if (Math.abs(meanConf - acc) <= 0.15) return 'Your confidence matched your results well.'
  return meanConf > acc ? 'Your confidence ran ahead of your results. Slow down on the next ones.' : 'You were more cautious than your results needed.'
}
