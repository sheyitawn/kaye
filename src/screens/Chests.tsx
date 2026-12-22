import { useLiveQuery } from 'dexie-react-hooks'
import { chestShelf } from '../db/goals'
import { parseDay } from '../engine/dates'
import { ChestWaiting, DaySpot, dayLetter } from '../ui/Chests'
import { Icon } from '../ui/Icon'
import { PageHeader } from '../ui/common'
import { QuestsCard } from '../ui/Quests'

const WEEKS = 5

/** Every chest you've earned: ones to open, what they held, and the last five weeks. */
export function ChestsScreen() {
  const shelf = useLiveQuery(() => chestShelf(WEEKS), [])
  if (!shelf) return null
  return (
    <div>
      <PageHeader title="Chests" back="today" />
      {shelf.waiting.length > 0 && <ChestWaiting day={shelf.waiting[0]} more={shelf.waiting.length - 1} />}
      <div className="card chest-hero">
        <span className={`chest-ico ${shelf.opened ? 'on' : ''}`}>
          <Icon name="chest" size={56} />
        </span>
        <div className="chest-totals">
          <div className="stat">
            <b>{shelf.opened}</b>
            <span>opened</span>
          </div>
          <div className="stat">
            <b>{shelf.xp}</b>
            <span>bonus XP</span>
          </div>
          <div className="stat">
            <b>{shelf.freezes}</b>
            <span>freezes</span>
          </div>
        </div>
      </div>

      <div className="section-title">Last {WEEKS} weeks</div>
      <div className="card">
        <div className="day-row letters" aria-hidden>
          {shelf.weeks[0].map((d) => (
            <span key={d.date}>{dayLetter(d.date)}</span>
          ))}
        </div>
        {shelf.weeks.map((week) => (
          <div className="day-row" key={week[0].date}>
            {week.map((d) => (
              <DaySpot key={d.date} day={d}>
                {parseDay(d.date).getDate()}
              </DaySpot>
            ))}
          </div>
        ))}
        <p className="small muted chest-key">
          <span>
            <Icon name="chest" size={16} /> chest
          </span>
          <span>
            <Icon name="check" size={16} /> studied
          </span>
          <span>
            <Icon name="snowflake" size={16} /> freeze used
          </span>
        </p>
      </div>

      <QuestsCard />
    </div>
  )
}
