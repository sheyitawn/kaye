import { useLiveQuery } from 'dexie-react-hooks'
import { catalogEntries, content, isLive, liveModules, type CatalogEntry, type Module } from '../content'
import { getSettings } from '../db/actions'
import { moduleStatus, type ModuleStatus } from '../db/status'
import { lessonState, type LessonState } from '../engine/lessons'
import { Empty, KindPill, PageHeader, ProgressBar, ReadKey, ReadTag } from '../ui/common'
import { Icon } from '../ui/Icon'
import { href } from '../router'
import { Mastery } from './Lesson'
import { ModuleEpisodes } from './Listen'

const range = (a: number, b: number) => (a === b ? `${a}` : `${a}–${b}`)
const KIND_NAME = { foundation: 'Foundation', deep: 'Deep', broad: 'Broad' } as const
/** " · 1 of 16 units ready", while a module is still being written. */
const unitsReady = (m?: Module) => (m?.coming.length ? ` · ${m.units.length} of ${m.units.length + m.coming.length} units ready` : '')
const kindClass = (k: CatalogEntry['kind']) => (k === 'foundation' ? '' : k)

export function PathScreen({ moduleId }: { moduleId?: string }) {
  const settings = useLiveQuery(getSettings, [])
  const live = liveModules()
  const current = moduleId ?? (settings && live.some((m) => m.id === settings.deepModule) ? settings.deepModule : live[0]?.id)
  const module = current ? content.modules.get(current) : undefined
  const status = useLiveQuery(async () => (module ? moduleStatus(module) : null), [module?.id])

  if (!settings) return null
  return (
    <div>
      {live.length > 1 && (
        <div className="tabs" role="group" aria-label="Module">
          {live.map((m) => (
            <a key={m.id} className="btn small" aria-current={m.id === current ? 'page' : undefined} href={href('path', m.id)}>
              {m.title}
            </a>
          ))}
        </div>
      )}
      {module && status ? (
        <ModulePath module={module} status={status} />
      ) : (
        <Empty>
          No live modules yet. <a href={href('modules')}>See all modules</a>
        </Empty>
      )}
    </div>
  )
}

const NODE_ICON: Record<LessonState, string> = { locked: 'lock', open: 'star', done: 'check', due: 'review' }

function ModulePath({ module, status }: { module: Module; status: ModuleStatus }) {
  const entry = catalogEntries().find((e) => e.id === module.id)
  let prevPassed = true
  let n = 0
  let firstOpen = true
  const offset = (i: number) => `${Math.round(Math.sin(i * 0.95) * 64)}px`
  return (
    <div>
      <section className={`module-banner ${kindClass(module.kind)}`}>
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div className="eyebrow">
            Module {entry ? entry.order : ''} · {KIND_NAME[module.kind]}
          </div>
          <a className="switch" href={href('modules')}>
            <Icon name="grid" size={16} /> All
          </a>
        </div>
        <h2>{module.title}</h2>
        <ProgressBar value={status.lessonsPassed / Math.max(1, status.lessonsTotal)} label="Lessons passed" />
        <div className="small" style={{ marginTop: 6, fontWeight: 800 }}>
          {status.lessonsPassed}/{status.lessonsTotal} lessons
          {unitsReady(module)}
        </div>
        {status.completion.complete && <div className="completion"><span className="pill">Module complete</span></div>}
      </section>

      {module.units.map((u, ui) => (
        <section key={u.id} aria-label={u.title}>
          <div className={`unit-title ${kindClass(module.kind)}`}>
            <small>Unit {ui + 1}</small>
            {u.title}
          </div>
          <ModuleEpisodes moduleId={module.id} unitId={u.id} />
          <div className="path">
            {u.lessons.map((l) => {
              const p = status.progress.get(l.id)
              const st = lessonState(p, prevPassed)
              prevPassed = !!p?.passed
              const i = n++
              const isNext = st === 'open' && firstOpen
              if (isNext) firstOpen = false
              const inner = (
                <>
                  {isNext && <span className="bubble">Start</span>}
                  <span className="node-disc">
                    <Icon name={NODE_ICON[st]} size={30} />
                  </span>
                  <span className="title">{l.title}</span>
                  {p?.passed ? <Mastery level={p.mastery} /> : st !== 'locked' && <span className="tiny muted">{l.minutes} min</span>}
                  {st === 'due' && <span className="pill info">Re-check</span>}
                </>
              )
              const cls = `path-node ${st === 'open' && !isNext ? 'open idle' : st}`
              return st === 'locked' ? (
                <div key={l.id} className={cls} style={{ ['--x' as string]: offset(i) }} aria-label={`${l.title}, locked`}>
                  {inner}
                </div>
              ) : (
                <a key={l.id} className={cls} style={{ ['--x' as string]: offset(i) }} href={href('lesson', l.id)} aria-label={`${l.title}, ${isNext ? 'next' : st}`}>
                  {inner}
                </a>
              )
            })}
          </div>
        </section>
      ))}

      {module.coming.length > 0 && (
        <section aria-label="Coming soon">
          <div className="unit-title finish">
            <small>Units {range(module.units.length + 1, module.units.length + module.coming.length)}</small>
            Coming soon
          </div>
          <ol className="card coming" start={module.units.length + 1}>
            {module.coming.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </section>
      )}

      <div className="unit-title finish">
        <small>Finish the module</small>
        Reading, exam and Module Map
      </div>
      <div className="finish-list" style={{ marginTop: 14 }}>
        <FinishLink to={href('read', module.id)} icon="read" title="Reading" sub={`${status.chunksDone}/${status.chunksTotal} chunks`} done={status.chunksTotal > 0 && status.chunksDone >= status.chunksTotal} />
        {module.coming.length > 0 ? (
          <>
            <FinishLocked title="Module exam" />
            <FinishLocked title="Module Map" />
          </>
        ) : (
          <>
            <FinishLink
              to={href('exam', 'module', module.id)}
              icon="exam"
              title="Module exam"
              sub={`Pass at ${Math.round(module.exam.passMark * 100)}% · ${status.examBest === null ? 'not taken' : `best ${Math.round(status.examBest * 100)}%`}`}
              done={status.examBest !== null && status.examBest >= module.exam.passMark}
            />
            <FinishLink to={href('map', module.id)} icon="map" title="Module Map" sub={status.map ? `Written · ${Math.round(status.map.score * 100)}%` : 'One page, from memory'} done={!!status.map} />
          </>
        )}
        {module.capstone
          .filter((c) => !c.id.endsWith('-exam') && !c.id.endsWith('-map'))
          .map((c) => (
            <FinishLink
              key={c.id}
              to={href('teach', c.id)}
              icon={c.keyPoints ? 'notebook' : 'talk'}
              title={c.title}
              sub={status.capstones.has(c.id) ? `Done${c.keyPoints ? ` · ${Math.round(status.capstones.get(c.id)! * 100)}%` : ''}` : c.page ? `Page ${c.page}` : 'Capstone'}
              done={status.capstones.has(c.id)}
            />
          ))}
      </div>
    </div>
  )
}

/** The exam and the map cover the whole module, so they wait for its last unit. */
function FinishLocked({ title }: { title: string }) {
  return (
    <div className="card finish-locked">
      <span className="kind-badge" style={{ width: 44, height: 44, borderRadius: 14, ['--k' as string]: 'var(--ink-3)' }}>
        <Icon name="lock" size={22} />
      </span>
      <div className="grow">
        <strong>{title}</strong>
        <div className="small muted">Opens when every unit is out</div>
      </div>
    </div>
  )
}

function FinishLink({ to, icon, title, sub, done }: { to: string; icon: string; title: string; sub: string; done?: boolean }) {
  return (
    <a className="card" href={to}>
      <span className="kind-badge" style={{ width: 44, height: 44, borderRadius: 14, ['--k' as string]: done ? 'var(--gold)' : 'var(--ink-3)' }}>
        <Icon name={done ? 'check' : icon} size={22} />
      </span>
      <div className="grow">
        <strong>{title}</strong>
        <div className="small muted">{sub}</div>
      </div>
      <Icon name="chevron" size={20} />
    </a>
  )
}

/** Every module in the plan, in order: what's live, what's next, what's coming. */
export function ModulesScreen() {
  const settings = useLiveQuery(getSettings, [])
  const progress = useLiveQuery(async () => {
    const out = new Map<string, { passed: number; total: number; complete: boolean }>()
    for (const m of liveModules()) {
      const s = await moduleStatus(m)
      out.set(m.id, { passed: s.lessonsPassed, total: s.lessonsTotal, complete: s.completion.complete })
    }
    return out
  }, [])
  if (!settings || !progress) return null
  const entries = catalogEntries()
  const liveCount = entries.filter((e) => progress.has(e.id)).length

  return (
    <div>
      <PageHeader title="Modules" sub={`${entries.length} modules · ${liveCount} ready`} back="path" />
      <div className="legend">
        <KindPill kind="foundation" />
        <KindPill kind="deep" />
        <KindPill kind="broad" />
      </div>
      <div className="stack">
        {entries.map((e) => {
          const p = progress.get(e.id)
          const now = settings.deepModule === e.id ? 'Deep now' : settings.broadModule === e.id ? 'Broad now' : null
          return (
            <a key={e.id} className={`card module-tile ${now ? 'now' : ''}`} href={p ? href('path', e.id) : href('module', e.id)}>
              <span className={`tile-badge ${p ? kindClass(e.kind) : 'soon'}`}>{p?.complete ? <Icon name="check" size={24} /> : e.order}</span>
              <div className="grow">
                <div className="row wrap" style={{ gap: 6 }}>
                  <span className="title">{e.title}</span>
                  {now && <span className="pill primary">{now}</span>}
                </div>
                <div className="meta">
                  {KIND_NAME[e.kind]} · {range(e.hours.core, e.hours.full)} h{e.weeks ? ` · week${e.weeks[0] === e.weeks[1] ? '' : 's'} ${range(e.weeks[0], e.weeks[1])}` : ''}
                  {unitsReady(content.modules.get(e.id))}
                </div>
                {p ? <ProgressBar value={p.passed / Math.max(1, p.total)} label={`${e.title} lessons passed`} /> : null}
              </div>
              {p ? <Icon name="chevron" size={20} /> : <span className="pill">Coming soon</span>}
            </a>
          )
        })}
      </div>
    </div>
  )
}

/** Detail page for a catalog module: description, books and hours (coming-soon modules too). */
export function ModuleScreen({ id }: { id: string }) {
  const entry = catalogEntries().find((e) => e.id === id)
  const settings = useLiveQuery(getSettings, [])
  if (!entry) return <Empty>That module doesn’t exist.</Empty>
  const live = isLive(id)
  return (
    <div>
      <PageHeader title={entry.title} back="modules" sub={<KindPill kind={entry.kind} />} />
      <div className="card stack">
        <p style={{ margin: 0 }}>{entry.description}</p>
        <div className="stats">
          <div className="stat">
            <b>{entry.hours.core}</b>
            <span>{entry.hours.full === entry.hours.core ? 'hours' : 'core hours'}</span>
          </div>
          {entry.hours.full !== entry.hours.core && (
            <div className="stat">
              <b>{entry.hours.full}</b>
              <span>full hours</span>
            </div>
          )}
          {entry.weeks && (
            <div className="stat">
              <b>
                {entry.weeks[0]}–{entry.weeks[1]}
              </b>
              <span>weeks of 2027</span>
            </div>
          )}
        </div>
        {entry.project && (
          <div className="notice">
            <strong>Project:</strong> {entry.project}
          </div>
        )}
        {!live && <div className="notice warn">Coming soon.</div>}
        {live && (
          <a className="btn primary" href={href('path', id)}>
            Open the path
          </a>
        )}
      </div>
      <ModuleEpisodes moduleId={id} />
      <div className="section-title">Books</div>
      <div className="card">
        <ul className="list">
          {entry.books.map((b) => (
            <li key={b.title} className="row" style={{ alignItems: 'flex-start' }}>
              <div className="grow">
                <strong>{b.title}</strong>
                {b.authors && <div className="small muted">{b.authors}</div>}
              </div>
              {b.core && <span className="pill primary">core</span>}
              <ReadTag read={b.read} />
            </li>
          ))}
        </ul>
        <ReadKey style={{ marginTop: 8 }} />
      </div>
      {settings && (settings.deepModule === id || settings.broadModule === id) && (
        <p className="small muted" style={{ marginTop: 12 }}>
          This is your current {settings.deepModule === id ? 'deep' : 'broad'} module.
        </p>
      )}
    </div>
  )
}
