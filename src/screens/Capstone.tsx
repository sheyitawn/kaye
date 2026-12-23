import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { content, type Module } from '../content'
import { db } from '../db/db'
import { addCustomCard, logMinutes, rebuildModuleMap, recordExam, writeModuleMap } from '../db/actions'
import { Checklist, Empty, PageHeader, Rich, formatDate } from '../ui/common'
import { go, href } from '../router'

/**
 * Module Map: one page from memory of the whole module, checked against its key points.
 * The same screen runs the rebuilds at +1 week, +1 month, +3 months and +6 months.
 */
export function ModuleMapScreen({ moduleId, rebuild }: { moduleId: string; rebuild?: number }) {
  const module = content.modules.get(moduleId)
  const map = useLiveQuery(async () => ({ row: await db.moduleMaps.get(moduleId) }), [moduleId])
  const [stage, setStage] = useState<'write' | 'check' | 'done'>('write')
  const [ticked, setTicked] = useState<boolean[]>([])
  const [started] = useState(Date.now())
  const cap = module?.capstone.find((c) => c.id.endsWith('-map'))
  const [page, setPage] = useState(cap?.page ?? '')
  if (!module) return <Empty>That module doesn’t exist.</Empty>
  if (module.coming.length > 0) return <Empty>The Module Map covers the whole module, so it opens when every unit is out.</Empty>
  if (!map) return null
  const points = module.moduleMap.keyPoints
  const score = ticked.length ? ticked.filter(Boolean).length / ticked.length : 0
  const isRebuild = rebuild !== undefined && !!map.row
  const rb = isRebuild ? map.row!.rebuilds[rebuild!] : undefined

  const finish = async () => {
    if (isRebuild) await rebuildModuleMap(moduleId, rebuild!, score)
    else await writeModuleMap(moduleId, score, page.trim() || undefined)
    await logMinutes(isRebuild ? 'review' : 'recall', moduleId, Math.min(60, (Date.now() - started) / 60_000))
    setStage('done')
  }

  return (
    <div>
      <PageHeader title={isRebuild ? `Rebuild the map (${rb?.label})` : 'Module Map'} sub={module.title} back="path" />
      {map.row && !isRebuild && stage === 'write' && (
        <div className="notice small" style={{ marginBottom: 12 }}>
          First written {formatDate(map.row.writtenAt)} ({Math.round(map.row.score * 100)}%). Rebuilds:{' '}
          {map.row.rebuilds.map((r) => `${r.label} ${r.doneAt ? '✓' : formatDate(r.due)}`).join(' · ')}
        </div>
      )}
      {stage === 'write' && (
        <div className="stack">
          <div className="card">
            <p style={{ marginTop: 0 }}>{module.moduleMap.prompt ?? 'On one page, from memory: the main ideas of this module and how they connect.'}</p>
            <p className="small muted">Close the book. Boxes and arrows are fine. Aim for 10–15 minutes.</p>
            {!isRebuild && (
              <label className="field">
                Notebook page
                <input type="text" value={page} onChange={(e) => setPage(e.target.value)} placeholder="A-7" />
              </label>
            )}
          </div>
          <div className="player-actions">
            <button className="btn primary block" onClick={() => setStage('check')}>
              I’ve written it: check it
            </button>
          </div>
        </div>
      )}
      {stage === 'check' && (
        <div className="stack">
          <p>
            <strong>Tick each idea your page includes.</strong>
          </p>
          <Checklist points={points} onChange={setTicked} />
          <p className="small muted">Add anything you missed to the page in a different colour.</p>
          <div className="player-actions">
            <button className="btn primary block" onClick={() => void finish()}>
              Save ({Math.round(score * 100)}%)
            </button>
          </div>
        </div>
      )}
      {stage === 'done' && (
        <div className="stack">
          <div className="end-hero">
            <div className="big">{Math.round(score * 100)}%</div>
            <div className="muted">{isRebuild ? 'Rebuild saved' : 'Module Map saved'}</div>
          </div>
          {!isRebuild && <div className="notice">Rebuild it from memory in a week, a month, three months and six months. Review will remind you.</div>}
          <div className="player-actions">
            <button className="btn primary block" onClick={() => go(isRebuild ? 'review' : 'path')}>
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** A capstone: a project to work through and check, or a topic to teach back. */
export function CapstoneScreen({ capId }: { capId: string }) {
  const module = [...content.modules.values()].find((m) => m.capstone.some((c) => c.id === capId))
  return module?.capstone.find((c) => c.id === capId)?.keyPoints ? <ProjectScreen capId={capId} module={module} /> : <TeachBackScreen capId={capId} />
}

/** Project capstone: do it on paper and in code, then hold it against the worked answer. */
function ProjectScreen({ capId, module }: { capId: string; module: Module }) {
  const cap = module.capstone.find((c) => c.id === capId)!
  const points = cap.keyPoints ?? []
  const [stage, setStage] = useState<'work' | 'check' | 'done'>('work')
  const [ticked, setTicked] = useState<boolean[]>([])
  const [started] = useState(Date.now())
  const best = useLiveQuery(async () => (await db.exams.where('moduleId').equals(module.id).filter((e) => e.note === capId).toArray()).reduce<number | null>((b, e) => Math.max(b ?? 0, e.score), null), [capId])
  const right = ticked.filter(Boolean).length
  const score = points.length ? right / points.length : 0

  const finish = async () => {
    await recordExam({ kind: 'project', moduleId: module.id, correct: right, total: points.length, score, passed: score >= 0.8, note: capId })
    await logMinutes('practice', module.id, Math.min(180, (Date.now() - started) / 60_000))
    setStage('done')
    window.scrollTo({ top: 0 })
  }

  return (
    <div>
      <PageHeader title={cap.title} sub={`${module.title}${cap.page ? ` · page ${cap.page}` : ''}`} back="path" />
      {stage === 'work' && (
        <div className="stack">
          {best !== null && best !== undefined && <div className="notice small">Done before: {Math.round(best * 100)}%.</div>}
          <div className="card">
            <Rich text={cap.prompt} />
            <p className="small muted">Take your time. You can close this page and come back when you’re done.</p>
          </div>
          <div className="player-actions">
            <button className="btn primary block" onClick={() => { setStage('check'); window.scrollTo({ top: 0 }) }}>
              I’ve done it: check it
            </button>
          </div>
        </div>
      )}
      {stage === 'check' && (
        <div className="stack">
          {cap.solution && (
            <div className="card">
              <Rich text={cap.solution} />
            </div>
          )}
          <p>
            <strong>Tick what your work has.</strong>
          </p>
          <Checklist points={points} onChange={setTicked} />
          <div className="player-actions">
            <button className="btn primary block" onClick={() => void finish()}>
              Save ({Math.round(score * 100)}%)
            </button>
          </div>
        </div>
      )}
      {stage === 'done' && (
        <div className="stack">
          <div className="end-hero">
            <div className="big">{Math.round(score * 100)}%</div>
            <div className="muted">Project saved</div>
          </div>
          <div className="player-actions">
            <button className="btn primary block" onClick={() => go('path')}>
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Teach-back capstone: explain one topic simply, mark the gaps, turn each gap into a card. */
function TeachBackScreen({ capId }: { capId: string }) {
  const module = [...content.modules.values()].find((m) => m.capstone.some((c) => c.id === capId))
  const cap = module?.capstone.find((c) => c.id === capId)
  const [started] = useState(Date.now())
  const [gaps, setGaps] = useState<{ front: string; back: string }[]>([])
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [done, setDone] = useState(false)
  const history = useLiveQuery(() => db.exams.where('kind').equals('teachback').filter((e) => e.note === capId).toArray(), [capId])
  if (!module || !cap) return <Empty>That capstone doesn’t exist.</Empty>

  const finish = async () => {
    for (const g of gaps) await addCustomCard({ moduleId: module.id, front: g.front, back: g.back, source: `Teach-back ${cap.page ?? ''}`.trim() })
    await recordExam({ kind: 'teachback', moduleId: module.id, correct: 0, total: gaps.length, score: 1, passed: true, note: capId })
    await logMinutes('teachback', module.id, Math.min(60, (Date.now() - started) / 60_000))
    setDone(true)
  }

  if (done)
    return (
      <div className="stack-lg">
        <div className="end-hero">
          <div className="big">{gaps.length}</div>
          <div className="muted">gap{gaps.length === 1 ? '' : 's'} turned into cards</div>
        </div>
        <div className="player-actions">
          <a className="btn primary block" href={href('path')}>
            Done
          </a>
        </div>
      </div>
    )

  return (
    <div>
      <PageHeader title={cap.title} sub={`${module.title}${cap.page ? ` · page ${cap.page}` : ''}`} back="path" />
      {history && history.length > 0 && <div className="notice good small">Done {history.length} time{history.length > 1 ? 's' : ''} before.</div>}
      <div className="card" style={{ marginTop: 12 }}>
        <Rich text={cap.prompt} />
      </div>
      <div className="section-title">Gaps you found</div>
      <div className="card stack">
        {gaps.length === 0 && <p className="small muted">Each stall or hand-wave is a gap. Write it as a question and the answer you looked up.</p>}
        {gaps.map((g, i) => (
          <div key={i} className="row" style={{ alignItems: 'flex-start' }}>
            <div className="grow small">
              <strong>{g.front}</strong>
              <div className="muted">{g.back}</div>
            </div>
            <button className="btn small ghost" onClick={() => setGaps(gaps.filter((_, j) => j !== i))} aria-label={`Remove gap ${g.front}`}>
              Remove
            </button>
          </div>
        ))}
        <label className="field">
          Question (card front)
          <input type="text" value={front} onChange={(e) => setFront(e.target.value)} placeholder="Why does spacing beat massing?" />
        </label>
        <label className="field">
          Answer (card back)
          <textarea style={{ minHeight: 80 }} value={back} onChange={(e) => setBack(e.target.value)} />
        </label>
        <button
          className="btn"
          disabled={!front.trim() || !back.trim()}
          onClick={() => {
            setGaps([...gaps, { front: front.trim(), back: back.trim() }])
            setFront('')
            setBack('')
          }}
        >
          Add gap
        </button>
      </div>
      <div className="player-actions">
        <button className="btn primary block" onClick={() => void finish()}>
          Finish teach-back{gaps.length ? ` and add ${gaps.length} card${gaps.length > 1 ? 's' : ''}` : ''}
        </button>
      </div>
    </div>
  )
}
