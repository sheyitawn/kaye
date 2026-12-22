import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { content, liveModules } from '../content'
import { db } from '../db/db'
import { addNotebookPage, getSettings, logError, updateError } from '../db/actions'
import { ERROR_TYPES, ERROR_TYPE_LABELS, NEVER, type ErrorEntry, type ErrorType } from '../engine/errors'
import { daysBetween, formatRelativeDays } from '../engine/dates'
import { Inline, Empty, PageHeader, formatDate } from '../ui/common'
import { href } from '../router'

type Tab = 'pages' | 'errors' | 'maps' | 'tomorrow'
const TABS: { id: Tab; label: string }[] = [
  { id: 'pages', label: 'Page index' },
  { id: 'errors', label: 'Error Log' },
  { id: 'maps', label: 'Module Maps' },
  { id: 'tomorrow', label: 'Tomorrow' },
]

export function NotebookScreen({ tab = 'pages' }: { tab?: string }) {
  const current = (TABS.some((t) => t.id === tab) ? tab : 'pages') as Tab
  return (
    <div>
      <PageHeader title="Notebook" sub="Your paper notebooks A and B, indexed, plus the Error Log." />
      <div className="tabs" role="group" aria-label="Notebook sections">
        {TABS.map((t) => (
          <button key={t.id} aria-pressed={current === t.id} onClick={() => (window.location.hash = href('notebook', t.id).slice(1))}>
            {t.label}
          </button>
        ))}
      </div>
      {current === 'pages' && <PagesTab />}
      {current === 'errors' && <ErrorsTab />}
      {current === 'maps' && <MapsTab />}
      {current === 'tomorrow' && <TomorrowTab />}
    </div>
  )
}

function moduleTitle(id: string | null | undefined) {
  if (!id) return ''
  return content.modules.get(id)?.title ?? content.catalog.modules.find((m) => m.id === id)?.title ?? id
}

function ModuleSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {liveModules().map((m) => (
        <option key={m.id} value={m.id}>
          {m.title}
        </option>
      ))}
    </select>
  )
}

function PagesTab() {
  const settings = useLiveQuery(getSettings, [])
  const pages = useLiveQuery(() => db.notebookPages.toArray(), [])
  const [id, setId] = useState('')
  const [topic, setTopic] = useState('')
  const [mod, setMod] = useState('')
  const [err, setErr] = useState('')
  if (!pages || !settings) return null
  const sorted = [...pages].sort((a, b) => a.id[0].localeCompare(b.id[0]) || Number(a.id.slice(2)) - Number(b.id.slice(2)))
  return (
    <div className="stack">
      <div className="card stack">
        <div className="row" style={{ gap: 8, alignItems: 'flex-end' }}>
          <label className="field" style={{ width: 96 }}>
            Page
            <input type="text" value={id} placeholder="A-12" onChange={(e) => setId(e.target.value)} />
          </label>
          <label className="field grow">
            Topic
            <input type="text" value={topic} onChange={(e) => setTopic(e.target.value)} />
          </label>
        </div>
        <label className="field">
          Module
          <ModuleSelect value={mod || settings.deepModule} onChange={setMod} />
        </label>
        {err && <div className="notice bad small">{err}</div>}
        <button
          className="btn"
          disabled={!id.trim() || !topic.trim()}
          onClick={async () => {
            try {
              await addNotebookPage(id, mod || settings.deepModule, topic)
              setId('')
              setTopic('')
              setErr('')
            } catch (e) {
              setErr((e as Error).message)
            }
          }}
        >
          Add page
        </button>
      </div>
      {sorted.length === 0 ? (
        <Empty>No pages yet. Each lesson with a paper task offers to add its page here.</Empty>
      ) : (
        <div className="card">
          <ul className="list">
            {sorted.map((p) => (
              <li key={p.id} className="row">
                <span className="pill primary" style={{ minWidth: 56, justifyContent: 'center' }}>
                  {p.id}
                </span>
                <div className="grow">
                  <div>{p.topic}</div>
                  <div className="tiny muted">
                    {moduleTitle(p.moduleId)} · {formatDate(p.date)}
                  </div>
                </div>
                <button
                  className="btn small ghost"
                  aria-label={`Remove page ${p.id}`}
                  onClick={() => {
                    if (window.confirm(`Remove ${p.id} from the index? (The paper page stays.)`)) void db.notebookPages.delete(p.id)
                  }}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function entryTitle(e: ErrorEntry): string {
  if (e.prompt) return e.prompt
  if (e.refId) {
    const s = content.steps.get(e.refId)
    if (s) return 'prompt' in s.step ? s.step.prompt : s.step.type === 'cloze' ? s.step.text : s.lesson.title
    const card = content.cards.get(e.refId)
    if (card) return card.card.front
  }
  return e.note || 'Mistake'
}

function ErrorsTab() {
  const [filter, setFilter] = useState<'open' | 'resolved' | 'all'>('open')
  const [adding, setAdding] = useState(false)
  const entries = useLiveQuery(() => db.errorLog.toArray(), [])
  if (!entries) return null
  const shown = entries
    .filter((e) => (filter === 'all' ? true : filter === 'open' ? !e.resolved : !!e.resolved))
    .sort((a, b) => (filter === 'open' ? a.nextRetry - b.nextRetry : b.createdAt - a.createdAt))
  const counts = ERROR_TYPES.map((t) => ({ t, n: entries.filter((e) => e.errorType === t).length }))
  return (
    <div className="stack">
      <div className="row wrap" style={{ gap: 6 }}>
        <div className="segmented grow" role="group" aria-label="Filter">
          {(['open', 'resolved', 'all'] as const).map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <button className="btn" onClick={() => setAdding(!adding)} aria-expanded={adding}>
          + Entry
        </button>
      </div>
      {entries.length > 0 && (
        <div className="row wrap small" style={{ gap: 6 }}>
          {counts.map((c) => (
            <span key={c.t} className="pill">
              {ERROR_TYPE_LABELS[c.t]}: {c.n}
            </span>
          ))}
          <span className="pill accent">Illusions: {entries.filter((e) => e.illusion).length}</span>
        </div>
      )}
      {adding && <ManualEntry onDone={() => setAdding(false)} />}
      {shown.length === 0 ? (
        <Empty>{filter === 'open' ? 'No open mistakes. Wrong answers land here automatically.' : 'Nothing here yet.'}</Empty>
      ) : (
        shown.map((e) => <ErrorCard key={e.id} entry={e} />)
      )}
    </div>
  )
}

function ErrorCard({ entry: e }: { entry: ErrorEntry }) {
  const [note, setNote] = useState(e.note)
  const days = daysBetween(Date.now(), e.nextRetry)
  return (
    <div className="card stack">
      <div className="row wrap" style={{ gap: 6 }}>
        <select
          aria-label="Kind of mistake"
          value={e.errorType}
          onChange={(ev) => void updateError(e.id!, { errorType: ev.target.value as ErrorType })}
          style={{ width: 'auto', minHeight: 36, padding: '4px 8px' }}
        >
          {ERROR_TYPES.map((t) => (
            <option key={t} value={t}>
              {ERROR_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
        {e.illusion && <span className="pill accent">illusion of knowing</span>}
        {e.page && <span className="pill">page {e.page}</span>}
        <span className="pill">{moduleTitle(e.moduleId)}</span>
        <span className={`pill ${e.resolved ? 'good' : days <= 0 ? 'bad' : ''}`}>
          {e.resolved ? 'resolved' : `re-try ${formatRelativeDays(days)}`}
        </span>
      </div>
      <div style={{ fontWeight: 600 }}><Inline text={entryTitle(e)} /></div>
      <label className="field">
        Note: what went wrong, and the fix
        <textarea style={{ minHeight: 64 }} value={note} onChange={(ev) => setNote(ev.target.value)} onBlur={() => note !== e.note && void updateError(e.id!, { note })} />
      </label>
      <div className="row between small muted">
        <span>
          Logged {formatDate(e.createdAt)} · {e.attempts.length} re-tr{e.attempts.length === 1 ? 'y' : 'ies'}
          {e.attempts.length ? ` (${e.attempts.filter((a) => a.correct).length} right)` : ''}
        </span>
        {!e.resolved && (
          <button className="btn small ghost" onClick={() => void updateError(e.id!, { resolved: 1, nextRetry: NEVER })}>
            Mark resolved
          </button>
        )}
      </div>
    </div>
  )
}

function ManualEntry({ onDone }: { onDone: () => void }) {
  const settings = useLiveQuery(getSettings, [])
  const [mod, setMod] = useState('')
  const [type, setType] = useState<ErrorType>('concept')
  const [page, setPage] = useState('')
  const [prompt, setPrompt] = useState('')
  const [note, setNote] = useState('')
  if (!settings) return null
  return (
    <div className="card stack">
      <strong>New Error Log entry</strong>
      <label className="field">
        The problem or question
        <textarea style={{ minHeight: 64 }} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      </label>
      <label className="field">
        What went wrong, and the fix
        <textarea style={{ minHeight: 64 }} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <div className="row" style={{ gap: 8 }}>
        <label className="field grow">
          Kind
          <select value={type} onChange={(e) => setType(e.target.value as ErrorType)}>
            {ERROR_TYPES.map((t) => (
              <option key={t} value={t}>
                {ERROR_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="field" style={{ width: 100 }}>
          Page
          <input type="text" value={page} placeholder="B-3" onChange={(e) => setPage(e.target.value)} />
        </label>
      </div>
      <label className="field">
        Module
        <ModuleSelect value={mod || settings.deepModule} onChange={setMod} />
      </label>
      <button
        className="btn primary"
        disabled={!prompt.trim()}
        onClick={async () => {
          await logError({ moduleId: mod || settings.deepModule, source: 'notebook', errorType: type, page: page.trim() || undefined, prompt: prompt.trim(), note: note.trim() })
          onDone()
        }}
      >
        Save: re-try in 3 days
      </button>
    </div>
  )
}

function MapsTab() {
  const maps = useLiveQuery(() => db.moduleMaps.toArray(), [])
  if (!maps) return null
  if (!maps.length)
    return (
      <Empty>
        No Module Maps yet. Write one when you finish a module’s lessons.
        <div style={{ marginTop: 12 }}>
          <a className="btn" href={href('path')}>
            Go to the path
          </a>
        </div>
      </Empty>
    )
  return (
    <div className="stack">
      {maps.map((m) => (
        <div key={m.id} className="card stack">
          <div className="row between">
            <strong>{moduleTitle(m.id)}</strong>
            <span className="pill primary">{Math.round(m.score * 100)}%</span>
          </div>
          <div className="small muted">
            Written {formatDate(m.writtenAt)}
            {m.page ? ` on ${m.page}` : ''}
          </div>
          <ul className="list">
            {m.rebuilds.map((r, i) => (
              <li key={r.label} className="row small">
                <span className="grow">
                  {r.label} rebuild · {formatDate(r.due)}
                </span>
                {r.doneAt ? (
                  <span className="pill good">{r.score === null ? 'done' : `${Math.round(r.score * 100)}%`}</span>
                ) : r.due <= Date.now() ? (
                  <a className="btn small primary" href={`${href('map', m.id)}?rebuild=${i}`}>
                    Rebuild now
                  </a>
                ) : (
                  <span className="pill">{formatRelativeDays(daysBetween(Date.now(), r.due))}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function TomorrowTab() {
  const qs = useLiveQuery(() => db.tomorrowQs.orderBy('due').reverse().limit(60).toArray(), [])
  if (!qs) return null
  if (!qs.length) return <Empty>No tomorrow questions yet. Each finished lesson sets three.</Empty>
  return (
    <div className="card">
      <div className="row between" style={{ marginBottom: 8 }}>
        <span className="small muted">Most recent first</span>
        <a className="btn small" href={href('tomorrow', 'new')}>
          + Write your own
        </a>
      </div>
      <ul className="list">
        {qs.map((q) => (
          <li key={q.id} className="row small" style={{ alignItems: 'flex-start' }}>
            <span className={`pill ${q.done ? (q.score === 1 ? 'correct' : q.score === 0 ? 'bad' : 'accent') : 'info'}`}>
              {q.done ? (q.score === 1 ? 'got it' : q.score === 0 ? 'missed' : 'partly') : formatDate(q.due)}
            </span>
            <span className="grow">
              <Inline text={q.question} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
