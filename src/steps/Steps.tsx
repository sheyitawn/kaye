import { useEffect, useMemo, useState } from 'react'
import type { Step } from '../content/schema'
import { correctAnswerText, numbersIn, type CheckResult, type Response } from '../engine/answer'
import { Inline, Rich, shuffledIndices } from '../ui/common'
import { plainText } from '../engine/richtext'
import { Diagram } from '../widgets/LazyDiagram'
import type { RegionMark } from '../widgets/CornellPage'
import { regionNames } from '../engine/regions'
import { Icon } from '../ui/Icon'

export interface StepInputProps<T extends Step['type']> {
  step: Extract<Step, { type: T }>
  revealed: boolean
  result: CheckResult | null
  onResponse: (r: Response | null) => void
}

/** Single choice: pretest, mcq and predict. Number keys pick options. */
export function ChoiceInput({ step, revealed, onResponse }: StepInputProps<'mcq' | 'pretest' | 'predict'>) {
  const [picked, setPicked] = useState<number | null>(null)
  useEffect(() => {
    if (revealed) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return
      const n = Number(e.key)
      if (n >= 1 && n <= step.options.length) {
        setPicked(n - 1)
        onResponse({ type: 'choice', value: n - 1 })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [revealed, step.options.length, onResponse])
  return (
    <div className="options" role="radiogroup" aria-label="Options">
      {step.options.map((o, i) => {
        const cls = revealed ? (i === step.answer ? 'correct' : i === picked ? 'wrong' : '') : ''
        return (
          <button
            key={i}
            className={`option ${cls}`}
            role="radio"
            aria-checked={picked === i}
            disabled={revealed}
            onClick={() => {
              setPicked(i)
              onResponse({ type: 'choice', value: i })
            }}
          >
            <span className="key">{i + 1}</span>
            <span className="grow">
              <Inline text={o} />
            </span>
            {revealed && i === step.answer && <Icon name="check" />}
          </button>
        )
      })}
    </div>
  )
}

export function MultiInput({ step, revealed, onResponse }: StepInputProps<'multi'>) {
  const [picked, setPicked] = useState<number[]>([])
  const toggle = (i: number) => {
    const next = picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i]
    setPicked(next)
    onResponse(next.length ? { type: 'multi', values: next } : null)
  }
  return (
    <div className="options" role="group" aria-label="Pick all that apply">
      <div className="small muted">Pick all that apply.</div>
      {step.options.map((o, i) => {
        const should = step.answers.includes(i)
        const did = picked.includes(i)
        const cls = revealed ? (should ? 'correct' : did ? 'wrong' : '') : ''
        return (
          <button key={i} className={`option ${cls}`} role="checkbox" aria-checked={did} disabled={revealed} onClick={() => toggle(i)}>
            <span className="key">{did ? '✓' : ''}</span>
            <span className="grow">
              <Inline text={o} />
            </span>
            {revealed && should && !did && <span className="pill good">missed</span>}
          </button>
        )
      })}
    </div>
  )
}

/** Blanks with a few words to choose from: tap a word, the next blank is up. */
function PickInput({ step, revealed, result, onResponse }: StepInputProps<'cloze'>) {
  const parts = step.text.split('___')
  const orders = useMemo(() => step.blanks.map((b) => shuffledIndices(b.length)), [step.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const [values, setValues] = useState<string[]>(() => step.blanks.map(() => ''))
  const [at, setAt] = useState(0)
  const pick = (word: string) => {
    const next = values.map((x, j) => (j === at ? word : x))
    setValues(next)
    const open = next.findIndex((x, j) => !x && j > at)
    const first = next.findIndex((x) => !x)
    if (open >= 0 || first >= 0) setAt(open >= 0 ? open : first)
    onResponse(next.every(Boolean) ? { type: 'texts', values: next } : null)
  }
  return (
    <div>
      <div className="cloze-text">
        {parts.map((p, i) => (
          <span key={i}>
            <Inline text={p} />
            {i < parts.length - 1 && (
              <>
                <button
                  type="button"
                  className={`gap ${revealed ? (result?.parts?.[i] ? 'correct' : 'wrong') : ''}`}
                  aria-label={`Blank ${i + 1}: ${values[i] ? plainText(values[i]) : 'empty'}`}
                  aria-current={!revealed && i === at}
                  disabled={revealed}
                  onClick={() => setAt(i)}
                >
                  {values[i] ? <Inline text={values[i]} /> : '\u00a0'}
                </button>
                {revealed && !result?.parts?.[i] && (
                  <span className="pill good">
                    <Inline text={step.blanks[i][0]} />
                  </span>
                )}
              </>
            )}
          </span>
        ))}
      </div>
      {!revealed && (
        <div className="chips" role="group" aria-label={`Words for blank ${at + 1}`} style={{ marginTop: 14 }}>
          {orders[at].map((k) => {
            const word = step.blanks[at][k]
            return (
              <button key={word} type="button" className="chip" aria-pressed={values[at] === word} onClick={() => pick(word)}>
                <Inline text={word} />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function ClozeInput(props: StepInputProps<'cloze'>) {
  return props.step.pick ? <PickInput {...props} /> : <WriteInput {...props} />
}

function WriteInput({ step, revealed, result, onResponse }: StepInputProps<'cloze'>) {
  const parts = step.text.split('___')
  const [values, setValues] = useState<string[]>(() => step.blanks.map(() => ''))
  const set = (i: number, v: string) => {
    const next = values.map((x, j) => (j === i ? v : x))
    setValues(next)
    onResponse(next.every((x) => x.trim()) ? { type: 'texts', values: next } : null)
  }
  return (
    <div className="cloze-text">
      {parts.map((p, i) => (
        <span key={i}>
          <Inline text={p} />
          {i < parts.length - 1 && (
            <>
              <input
                type="text"
                aria-label={`Blank ${i + 1}`}
                autoCapitalize="off"
                autoComplete="off"
                spellCheck={false}
                value={values[i]}
                disabled={revealed}
                className={revealed ? (result?.parts?.[i] ? 'correct' : 'wrong') : ''}
                onChange={(e) => set(i, e.target.value)}
                autoFocus={i === 0}
              />
              {revealed && !result?.parts?.[i] && <span className="pill good">{step.blanks[i][0]}</span>}
            </>
          )}
        </span>
      ))}
    </div>
  )
}

export function TypedInput({ step, revealed, result, onResponse }: StepInputProps<'typed'>) {
  const [v, setV] = useState('')
  const model = step.modelAnswer ?? (result?.correct ? undefined : correctAnswerText(step))
  return (
    <div>
      {step.number ? (
        <label className="number-answer">
          <input
            type="text"
            inputMode="decimal"
            aria-label={step.number.unit ? `Your answer in ${step.number.unit}` : 'Your answer, a number'}
            autoComplete="off"
            value={v}
            disabled={revealed}
            className={revealed ? (result?.correct ? 'correct' : 'wrong') : ''}
            placeholder="Number"
            autoFocus
            onChange={(e) => {
              setV(e.target.value)
              onResponse(numbersIn(e.target.value).length ? { type: 'text', value: e.target.value } : null)
            }}
          />
          {step.number.unit && <span>{step.number.unit}</span>}
        </label>
      ) : (
        <textarea
          aria-label="Your answer"
          value={v}
          disabled={revealed}
          rows={3}
          style={{ minHeight: 88 }}
          placeholder="Type your answer…"
          autoFocus
          onChange={(e) => {
            setV(e.target.value)
            onResponse(e.target.value.trim() ? { type: 'text', value: e.target.value } : null)
          }}
        />
      )}
      {revealed && model && (
        <div className={step.number ? '' : 'small'} style={{ marginTop: step.number ? 16 : 8 }}>
          <span className="muted small">{step.number ? 'Worked answer' : 'Model answer: '}</span>
          <Rich text={model} />
        </div>
      )}
    </div>
  )
}

export function OrderInput({ step, revealed, result, onResponse }: StepInputProps<'order'>) {
  const initial = useMemo(() => shuffledIndices(step.items.length), [step.id])
  const [order, setOrder] = useState<number[]>(initial)
  useEffect(() => onResponse({ type: 'order', order: initial }), [initial, onResponse])
  const move = (pos: number, dir: -1 | 1) => {
    const to = pos + dir
    if (to < 0 || to >= order.length) return
    const next = [...order]
    ;[next[pos], next[to]] = [next[to], next[pos]]
    setOrder(next)
    onResponse({ type: 'order', order: next })
  }
  return (
    <div className="stack" role="list" aria-label="Items to order">
      {order.map((itemIdx, pos) => (
        <div
          key={itemIdx}
          role="listitem"
          className={`order-item ${revealed ? (result?.parts?.[pos] ? 'correct' : 'wrong') : ''}`}
        >
          <span className="n">{pos + 1}</span>
          <span className="grow">
            <Inline text={step.items[itemIdx]} />
          </span>
          {!revealed && (
            <>
              <button className="icon-btn" aria-label={`Move "${plainText(step.items[itemIdx])}" up`} disabled={pos === 0} onClick={() => move(pos, -1)}>
                ▲
              </button>
              <button className="icon-btn" aria-label={`Move "${plainText(step.items[itemIdx])}" down`} disabled={pos === order.length - 1} onClick={() => move(pos, 1)}>
                ▼
              </button>
            </>
          )}
        </div>
      ))}
    </div>
  )
}

export function MatchInput({ step, revealed, result, onResponse }: StepInputProps<'match'>) {
  const rightOrder = useMemo(() => shuffledIndices(step.pairs.length), [step.id])
  const [pairs, setPairs] = useState<Record<number, number>>({})
  const set = (left: number, right: number) => {
    const next = { ...pairs }
    // A right-hand answer can be used once: take it from any other row.
    for (const k of Object.keys(next)) if (next[Number(k)] === right) delete next[Number(k)]
    if (right >= 0) next[left] = right
    else delete next[left]
    setPairs(next)
    onResponse(Object.keys(next).length === step.pairs.length ? { type: 'match', pairs: next } : null)
  }
  return (
    <div className="match-grid">
      {step.pairs.map(([left], i) => (
        <div key={i} className={`match-row ${revealed ? (result?.parts?.[i] ? 'correct' : 'wrong') : ''}`}>
          <strong>
            <Inline text={left} />
          </strong>
          <select
            aria-label={`Match for ${plainText(left)}`}
            value={pairs[i] ?? -1}
            disabled={revealed}
            onChange={(e) => set(i, Number(e.target.value))}
          >
            <option value={-1}>Choose…</option>
            {rightOrder.map((r) => (
              <option key={r} value={r}>
                {plainText(step.pairs[r][1])}
              </option>
            ))}
          </select>
          {revealed && !result?.parts?.[i] && <div className="small" style={{ color: 'var(--good)' }}>→ <Inline text={step.pairs[i][1]} /></div>}
        </div>
      ))}
    </div>
  )
}

export function SortInput({ step, revealed, result, onResponse }: StepInputProps<'sort'>) {
  const itemOrder = useMemo(() => shuffledIndices(step.items.length), [step.id])
  const [cats, setCats] = useState<Record<number, number>>({})
  const set = (item: number, cat: number) => {
    const next = { ...cats, [item]: cat }
    setCats(next)
    onResponse(Object.keys(next).length === step.items.length ? { type: 'sort', categories: next } : null)
  }
  return (
    <div className="stack">
      {itemOrder.map((i) => (
        <div key={i} className={`sort-item ${revealed ? (result?.parts?.[i] ? 'correct' : 'wrong') : ''}`}>
          <strong>
            <Inline text={step.items[i].text} />
          </strong>
          <div className="chips" role="radiogroup" aria-label={`Category for ${plainText(step.items[i].text)}`}>
            {step.categories.map((c, ci) => (
              <button
                key={ci}
                className="chip"
                role="radio"
                aria-checked={cats[i] === ci}
                aria-pressed={cats[i] === ci}
                disabled={revealed}
                onClick={() => set(i, ci)}
              >
                <Inline text={c} />
              </button>
            ))}
          </div>
          {revealed && !result?.parts?.[i] && (
            <div className="small" style={{ color: 'var(--good)', marginTop: 4 }}>
              → {step.categories[step.items[i].category]}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export function LabelInput({ step, revealed, result, onResponse }: StepInputProps<'label'>) {
  const [answers, setAnswers] = useState<string[]>([])
  const current = answers.length
  const names = regionNames(step.diagram)
  const regionName = (id: string) => <Inline text={names[id] ?? id} />
  const tap = (id: string) => {
    if (revealed || current >= step.targets.length) return
    const next = [...answers, id]
    setAnswers(next)
    onResponse(next.length === step.targets.length ? { type: 'regions', values: next } : null)
  }
  const marks: Record<string, RegionMark> = {}
  if (revealed) step.targets.forEach((t, i) => (marks[t.region] = result?.parts?.[i] ? 'correct' : 'wrong'))
  else answers.forEach((a) => (marks[a] = 'selected'))
  return (
    <div>
      {!revealed && current < step.targets.length && (
        <div className="notice" aria-live="polite">
          <strong>
            {current + 1}/{step.targets.length}:
          </strong>{' '}
          <Inline text={step.targets[current].ask} />
        </div>
      )}
      <Diagram spec={step.diagram} onRegion={revealed ? undefined : tap} marks={marks} />
      <ol className="small" style={{ paddingLeft: '1.2em' }}>
        {step.targets.map((t, i) => (
          <li key={i} style={{ color: revealed ? (result?.parts?.[i] ? 'var(--good)' : 'var(--bad)') : undefined }}>
            <Inline text={t.ask} /> {answers[i] ? <strong>{regionName(answers[i])}</strong> : <span className="muted">—</span>}
            {revealed && !result?.parts?.[i] && <span> (answer: {regionName(t.region)})</span>}
          </li>
        ))}
      </ol>
      {!revealed && answers.length > 0 && (
        <button
          className="btn small ghost"
          onClick={() => {
            setAnswers([])
            onResponse(null)
          }}
        >
          Start over
        </button>
      )}
    </div>
  )
}
