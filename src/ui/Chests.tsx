import { useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { chestShelf, currentStreak, openChest, type ChestDay } from '../db/goals'
import { dayKey, parseDay } from '../engine/dates'
import { href } from '../router'
import { celebrate } from './celebrate'
import { Icon } from './Icon'
import { play } from './sound'

export const dayName = (date: string): string => parseDay(date).toLocaleDateString(undefined, { weekday: 'long' })

/** Opens a chest with its animation, sound and prize. */
export function useOpenChest() {
  const [opening, setOpening] = useState<string | null>(null)
  const open = async (day: string) => {
    if (opening) return
    setOpening(day)
    play('chest')
    const row = await openChest(day)
    setTimeout(() => {
      setOpening(null)
      if (!row) return
      const from = day === dayKey() ? 'Bonus XP from the chest.' : `Added to ${dayName(day)}.`
      celebrate({
        confetti: true,
        title: `+${row.xp} XP`,
        sub: row.freeze ? 'And a streak freeze!' : from,
        icon: row.freeze ? 'snowflake' : 'chest',
        color: row.freeze ? 'var(--blue)' : 'var(--gold)',
      })
    }, 650)
  }
  return { opening, open }
}

/** A chest you've earned and not opened, wherever you are in the week. */
export function ChestWaiting({ day, more = 0 }: { day: string; more?: number }) {
  const { opening, open } = useOpenChest()
  return (
    <section className="card chest-waiting" aria-label="Chest ready">
      <span className={`chest-ico ${opening ? 'opening' : ''}`}>
        <Icon name="chest" size={34} />
      </span>
      <div className="grow">
        <b>{day === dayKey() ? 'Your chest is ready' : `${dayName(day)}’s chest is waiting`}</b>
        {more > 0 && <div className="small muted">{more} more after this one</div>}
      </div>
      <button className="btn primary" onClick={() => void open(day)} disabled={!!opening} data-sound="none">
        Open
      </button>
    </section>
  )
}

const DAY_ICON: Partial<Record<ChestDay['state'], string>> = { done: 'check', frozen: 'snowflake' }

function describe(d: ChestDay): string {
  const what =
    d.chest === 'opened'
      ? `chest opened, ${d.xp} XP${d.freeze ? ' and a streak freeze' : ''}`
      : d.chest === 'waiting'
        ? 'chest waiting'
        : d.state === 'done'
          ? 'studied'
          : d.state === 'frozen'
            ? 'saved by a freeze'
            : d.state === 'today'
              ? 'not studied yet'
              : d.state === 'future'
                ? 'to come'
                : 'missed'
  return `${parseDay(d.date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}: ${what}`
}

/** One day: a chest if you got it, else a tick, a snowflake or an empty spot. */
export function DaySpot({ day, children }: { day: ChestDay; children?: ReactNode }) {
  const icon = day.chest ? 'chest' : DAY_ICON[day.state]
  const today = day.date === dayKey()
  return (
    <div className={`day-spot ${day.chest ?? day.state} ${today ? 'is-today' : ''}`} role="img" aria-label={describe(day)} title={describe(day)}>
      <span>{children}</span>
      <i>{icon && <Icon name={icon} size={20} />}</i>
    </div>
  )
}

const LETTER = (date: string) => parseDay(date).toLocaleDateString('en-GB', { weekday: 'narrow' })

/** The top of Today: your streak, this week's days and chests, and any chest waiting. */
export function WeekCard() {
  const data = useLiveQuery(async () => {
    const [shelf, streak] = await Promise.all([chestShelf(1), currentStreak()])
    return { shelf, streak }
  }, [])
  if (!data) return null
  const { shelf, streak } = data
  const n = streak.current
  return (
    <>
      <section className="card week-card" aria-label="This week">
        <div className="week-card-head">
          <a className={`week-streak ${streak.todayDone ? '' : 'off'}`} href={href('streak')}>
            <Icon name="flame" size={30} />
            <span>
              <b>{n > 0 ? `${n}-day streak` : 'Start a streak'}</b>
              <small>{streak.todayDone ? 'Safe today' : n > 0 ? 'Study today to keep it' : 'Study today'}</small>
            </span>
          </a>
          <a className="chest-link" href={href('chests')} aria-label={`Chests: ${shelf.opened} opened`}>
            <Icon name="chest" size={20} />
            {shelf.opened}
            <Icon name="chevron" size={16} />
          </a>
        </div>
        <div className="day-row">
          {shelf.weeks[0].map((d) => (
            <DaySpot key={d.date} day={d}>
              {LETTER(d.date)}
            </DaySpot>
          ))}
        </div>
      </section>
      {shelf.waiting.length > 0 && <ChestWaiting day={shelf.waiting[0]} more={shelf.waiting.length - 1} />}
    </>
  )
}

export { LETTER as dayLetter }
