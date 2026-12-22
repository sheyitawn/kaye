import { useLiveQuery } from 'dexie-react-hooks'
import { activeDays } from '../db/actions'
import { currentStreak } from '../db/goals'
import { streakWeek } from '../engine/streak'
import { href } from '../router'
import { Icon } from './Icon'

type Week = ReturnType<typeof streakWeek>

/** Monday to Sunday: a tick for days you studied, a snowflake for ones a freeze saved. */
export function WeekStrip({ week }: { week: Week }) {
  return (
    <div className="week-strip" aria-label="This week">
      {week.map((d) => (
        <div key={d.date} className={`week-day ${d.state}`} title={`${d.date}: ${d.state}`}>
          <span>{d.label}</span>
          <i>{d.state === 'done' ? <Icon name="check" size={18} /> : d.state === 'frozen' ? <Icon name="snowflake" size={18} /> : null}</i>
        </div>
      ))}
    </div>
  )
}

/** The top of Today: your streak and this week. */
export function WeekCard() {
  const data = useLiveQuery(async () => {
    const [active, streak] = await Promise.all([activeDays(), currentStreak()])
    return { streak, week: streakWeek(active, streak.frozen) }
  }, [])
  if (!data) return null
  const { streak, week } = data
  const n = streak.current
  return (
    <a className="card week-card" href={href('streak')}>
      <div className={`week-streak ${streak.todayDone ? '' : 'off'}`}>
        <Icon name="flame" size={30} />
        <span>
          <b>{n > 0 ? `${n}-day streak` : 'Start a streak'}</b>
          <small>{streak.todayDone ? 'Safe today' : n > 0 ? 'Study today to keep it' : 'Study today'}</small>
        </span>
      </div>
      <WeekStrip week={week} />
    </a>
  )
}
