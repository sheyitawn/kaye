import { useLiveQuery } from 'dexie-react-hooks'
import { chestFreezeDays } from '../db/goals'
import { activeDays } from '../db/actions'
import { FREEZE_EVERY, MAX_FREEZES, streakInfo, streakWeek } from '../engine/streak'
import { Icon } from '../ui/Icon'
import { PageHeader } from '../ui/common'
import { href } from '../router'

export function StreakScreen() {
  const data = useLiveQuery(async () => {
    const [active, bonus] = await Promise.all([activeDays(), chestFreezeDays()])
    const info = streakInfo(active, undefined, bonus)
    return { info, week: streakWeek(active, info.frozen) }
  }, [])
  if (!data) return null
  const { info, week } = data
  const on = info.current > 0

  return (
    <div>
      <PageHeader title="Streak" back="today" />
      <div className="card stack-lg">
        <div className="streak-hero">
          <div className={`flame-big ${info.todayDone ? '' : 'off'}`}>
            <Icon name="flame" size={88} />
          </div>
          <div className={`streak-num ${on ? '' : 'off'}`}>{info.current}</div>
          <div className="muted" style={{ fontWeight: 800 }}>
            {info.todayDone ? 'day streak · safe today' : on ? 'day streak · study today to extend it' : 'Study today to start a streak'}
          </div>
        </div>

        <div className="week-strip" aria-label="This week">
          {week.map((d) => (
            <div key={d.date} className={`week-day ${d.state}`} title={`${d.date}: ${d.state}`}>
              <span>{d.label}</span>
              <i>{d.state === 'done' ? <Icon name="check" size={18} /> : d.state === 'frozen' ? <Icon name="snowflake" size={18} /> : null}</i>
            </div>
          ))}
        </div>
      </div>

      <div className="section-title">Streak freezes</div>
      <div className="card">
        <div className="row" style={{ gap: 16 }}>
          <div className="freeze-slots">
            {Array.from({ length: MAX_FREEZES }, (_, i) => (
              <span key={i} className={`freeze-slot ${i < info.freezes ? 'on' : ''}`} aria-label={i < info.freezes ? 'Freeze ready' : 'Empty slot'}>
                <Icon name="snowflake" size={26} />
              </span>
            ))}
          </div>
          <div className="grow small" style={{ fontWeight: 700 }}>
            {info.freezes >= MAX_FREEZES ? 'Both slots full.' : `${info.toNextFreeze} more day${info.toNextFreeze === 1 ? '' : 's'} in a row for the next one.`}
          </div>
        </div>
        <p className="small muted" style={{ margin: '12px 0 0' }}>
          Miss a day and a freeze keeps your streak. Earn one every {FREEZE_EVERY} days in a row; hold up to {MAX_FREEZES}.
        </p>
      </div>

      <div className="row" style={{ marginTop: 20, gap: 16 }}>
        <div className="card grow center">
          <div className="stat">
            <b>{info.best}</b>
            <span>best streak</span>
          </div>
        </div>
        <div className="card grow center">
          <div className="stat">
            <b>{info.frozen.size}</b>
            <span>days saved</span>
          </div>
        </div>
      </div>

      {!info.todayDone && (
        <a className="btn primary block big" href={href('today')} style={{ marginTop: 20 }}>
          Study now
        </a>
      )}
    </div>
  )
}
