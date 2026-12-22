import { useLiveQuery } from 'dexie-react-hooks'
import { chestFreezeDays } from '../db/goals'
import { catalogEntries, content } from '../content'
import { db } from '../db/db'
import { activeDays, currentPolicy, getSettings } from '../db/actions'
import { addDayKey, addDays, dayKey, daysBetween, parseDay } from '../engine/dates'
import { heatLevel, measuredRetention } from '../engine/stats'
import { streakInfo } from '../engine/streak'
import { KindPill, PageHeader, Pct } from '../ui/common'

const WEEKS_SHOWN = 26

export function ProgressScreen() {
  const data = useLiveQuery(async () => {
    const [blocks, logs, lessons, cards, days, policy, settings] = await Promise.all([
      db.blocks.toArray(),
      db.reviewLog.toArray(),
      db.lessonProgress.toArray(),
      db.cardState.count(),
      activeDays(),
      currentPolicy(),
      getSettings(),
    ])
    const byModule = new Map<string, number>()
    const byDay = new Map<string, number>()
    for (const b of blocks) {
      if (b.moduleId) byModule.set(b.moduleId, (byModule.get(b.moduleId) ?? 0) + b.minutes)
      byDay.set(b.date, (byDay.get(b.date) ?? 0) + b.minutes)
    }
    const total = blocks.reduce((s, b) => s + b.minutes, 0)
    return {
      byModule,
      byDay,
      total,
      recent: measuredRetention(logs, addDays(Date.now(), -30)),
      allTime: measuredRetention(logs),
      lessonsPassed: lessons.filter((l) => l.passed).length,
      cards,
      streak: streakInfo(days, undefined, await chestFreezeDays()).current,
      policy,
      settings,
    }
  }, [])
  if (!data) return null
  const target = data.settings.desiredRetention
  return (
    <div>
      <PageHeader title="Progress" back="today" />
      <div className="card stats">
        <div className="stat">
          <b>{data.streak}</b>
          <span>day streak</span>
        </div>
        <div className="stat">
          <b>{(data.total / 60).toFixed(1)}</b>
          <span>hours studied</span>
        </div>
        <div className="stat">
          <b>{data.lessonsPassed}</b>
          <span>lessons passed</span>
        </div>
        <div className="stat">
          <b>{data.cards}</b>
          <span>cards in deck</span>
        </div>
      </div>

      <div className="section-title">Retention</div>
      <div className="card stack">
        <div className="row between">
          <div className="stat">
            <b>
              <Pct v={data.recent.retention} />
            </b>
            <span>measured, last 30 days ({data.recent.count} reviews)</span>
          </div>
          <div className="stat" style={{ textAlign: 'right' }}>
            <b>{Math.round(target * 100)}%</b>
            <span>target</span>
          </div>
        </div>
        <RetentionBar value={data.recent.retention} target={target} />
        <p className="small muted" style={{ margin: 0 }}>
          {data.recent.retention === null
            ? 'Shows once cards reach the review stage, a few days after you start.'
            : data.recent.retention < target - 0.03
              ? 'Below target: you’re forgetting more than planned. Keep up with due reviews; rate honestly.'
              : data.recent.retention > target + 0.04
                ? 'Above target: reviews may be more frequent than they need to be.'
                : 'On target.'}{' '}
          All time: <Pct v={data.allTime.retention} />. Rolling answer accuracy: <Pct v={data.policy.accuracy} /> (aim 80–90%).
        </p>
      </div>

      <div className="section-title">Hours by module</div>
      <div className="card stack">
        {catalogEntries()
          .filter((e) => (data.byModule.get(e.id) ?? 0) > 0 || content.modules.get(e.id)?.status === 'live')
          .map((e) => {
            const h = (data.byModule.get(e.id) ?? 0) / 60
            return (
              <div key={e.id}>
                <div className="row between small">
                  <span>
                    <strong>{e.title}</strong>
                  </span>
                  <span>
                    {h.toFixed(1)} / {e.hours.core} h core{e.hours.full !== e.hours.core ? ` (${e.hours.full} full)` : ''}
                  </span>
                </div>
                <div className="progress" role="progressbar" aria-valuenow={Math.round((h / e.hours.core) * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${e.title} hours`}>
                  <span style={{ width: `${Math.min(100, (h / e.hours.core) * 100)}%`, background: h > e.hours.full ? 'var(--accent)' : undefined }} />
                </div>
              </div>
            )
          })}
      </div>

      <div className="section-title">Study calendar</div>
      <div className="card">
        <Heatmap byDay={data.byDay} />
        <div className="row tiny muted" style={{ gap: 6, marginTop: 8 }} aria-hidden>
          Less
          <span className="heat-legend">
            {[0, 1, 2, 3, 4].map((l) => (
              <i key={l} className={`l${l}`} />
            ))}
          </span>
          More
        </div>
      </div>

      <div className="section-title">2027 roadmap</div>
      <div className="card">
        <Roadmap />
      </div>
    </div>
  )
}

function RetentionBar({ value, target }: { value: number | null; target: number }) {
  const lo = 0.6
  const pos = (v: number) => `${Math.max(0, Math.min(100, ((v - lo) / (1 - lo)) * 100))}%`
  return (
    <div style={{ position: 'relative', height: 36 }} aria-hidden>
      <div className="progress" style={{ position: 'absolute', left: 0, right: 0, top: 5, height: 8 }}>
        {value !== null && <span style={{ width: pos(value), background: value < target - 0.03 ? 'var(--bad)' : 'var(--info)' }} />}
      </div>
      <div style={{ position: 'absolute', left: pos(target), top: 0, height: 18, width: 2, background: 'var(--accent)' }} />
      <span className="tiny muted" style={{ position: 'absolute', left: 0, top: 18 }}>
        60%
      </span>
    </div>
  )
}

function Heatmap({ byDay }: { byDay: Map<string, number> }) {
  const today = dayKey()
  const d = parseDay(today)
  const mondayOffset = (d.getDay() + 6) % 7
  const start = addDayKey(today, -mondayOffset - (WEEKS_SHOWN - 1) * 7)
  const cells = []
  for (let i = 0; i < WEEKS_SHOWN * 7; i++) {
    const key = addDayKey(start, i)
    const mins = byDay.get(key) ?? 0
    const future = key > today
    cells.push(
      <i
        key={key}
        className={`${future ? '' : `l${heatLevel(mins)}`} ${key === today ? 'today' : ''}`}
        style={future ? { opacity: 0.3 } : undefined}
        title={`${key}: ${Math.round(mins)} min`}
      />,
    )
  }
  return (
    <div className="heatmap" role="img" aria-label={`Study minutes per day over the last ${WEEKS_SHOWN} weeks`}>
      {cells}
    </div>
  )
}

function Roadmap() {
  const start = content.catalog.planStart
  const todayWeek = Math.floor(daysBetween(parseDay(start), Date.now()) / 7) + 1
  const daysToStart = daysBetween(Date.now(), parseDay(start))
  const pct = (w: number) => `${((w - 1) / 52) * 100}%`
  return (
    <div className="gantt">
      <p className="small muted" style={{ marginTop: 0 }}>
        {daysToStart > 0 ? `Week 1 starts ${parseDay(start).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}, in ${daysToStart} days.` : `Week ${Math.min(52, todayWeek)} of 52.`}
      </p>
      {catalogEntries()
        .filter((e) => e.weeks)
        .map((e) => (
          <div key={e.id} className="gantt-row">
            <span className="row" style={{ gap: 4, minWidth: 0 }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.title}</span>
            </span>
            <div className="gantt-track">
              <div
                className={`gantt-bar ${e.kind}`}
                style={{ left: pct(e.weeks![0]), width: `${((e.weeks![1] - e.weeks![0] + 1) / 52) * 100}%` }}
                title={`${e.title}: weeks ${e.weeks![0]}–${e.weeks![1]}`}
              />
              {todayWeek >= 1 && todayWeek <= 52 && <div className="gantt-today" style={{ left: pct(todayWeek) }} />}
            </div>
          </div>
        ))}
      <div className="row tiny muted" style={{ gap: 8, marginTop: 8 }}>
        <KindPill kind="foundation" /> <KindPill kind="deep" /> <KindPill kind="broad" />
        {todayWeek >= 1 && todayWeek <= 52 && <span>│ today</span>}
      </div>
    </div>
  )
}
