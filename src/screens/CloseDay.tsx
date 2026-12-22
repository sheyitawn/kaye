import { useLiveQuery } from 'dexie-react-hooks'
import { db, type DayRating } from '../db/db'
import { closeDay, daySummary, getDay, RATING_ENERGY, RATING_LABEL } from '../db/days'
import { startOfDay } from '../engine/dates'
import { KIND_LABEL } from '../engine/queue'
import { PageHeader } from '../ui/common'
import { Icon } from '../ui/Icon'
import { celebrate } from '../ui/celebrate'
import { useBlockTimer } from '../ui/timer'
import { go } from '../router'
import { TomorrowQuestionsForm } from './Today'

const RATINGS: DayRating[] = ['good', 'ok', 'hard']
const ENERGY_WORD = { fresh: 'Fresh', normal: 'Normal', tired: 'Tired' } as const
const RATING_ICON: Record<DayRating, string> = { good: 'star', ok: 'check', hard: 'dumbbell' }

/** End of the day: a short summary, three tomorrow questions, and one tap on how it went. */
export function CloseDayScreen() {
  const t = useBlockTimer()
  const data = useLiveQuery(async () => {
    const [day, summary, setToday] = await Promise.all([
      getDay(),
      daySummary(t.block),
      db.tomorrowQs.filter((q) => q.createdAt >= startOfDay()).count(),
    ])
    return { day, summary, setToday }
  }, [t.block])
  if (!data) return null
  const { day, summary } = data
  const hours = summary.minutes >= 60 ? `${Math.round(summary.minutes / 6) / 10} h` : `${Math.round(summary.minutes)} min`
  const unfinished = [...new Set(summary.unfinished.map((u) => u.label || KIND_LABEL[u.kind]))]

  return (
    <div>
      <PageHeader title="Close the day" sub={new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })} back="today" />

      <div className="card stats">
        <div className="stat">
          <b>{summary.blocksDone}</b>
          <span>Blocks done</span>
        </div>
        <div className="stat">
          <b>{hours}</b>
          <span>studied</span>
        </div>
        <div className="stat">
          <b>{summary.accuracy === null ? '—' : `${Math.round(summary.accuracy * 100)}%`}</b>
          <span>accuracy{summary.answers ? ` (${summary.answers})` : ''}</span>
        </div>
        <div className="stat">
          <b>{summary.newCards}</b>
          <span>new cards</span>
        </div>
        {(summary.listenMinutes > 0 || summary.listened > 0) && (
          <div className="stat">
            <b>{summary.listened} min</b>
            <span>listened{summary.listenMinutes ? ` of ${summary.listenMinutes}` : ''}</span>
          </div>
        )}
      </div>
      {unfinished.length > 0 && <p className="small muted">Rolls to tomorrow: {unfinished.join(', ')}.</p>}

      <div className="section-title">Three tomorrow questions</div>
      <div className="card">
        <p className="small muted" style={{ marginTop: 0 }}>
          Answered from memory tomorrow.{data.setToday > 0 ? ` ${data.setToday} already set from today’s lessons.` : ''}
        </p>
        <TomorrowQuestionsForm />
      </div>

      <div className="section-title">How did today go?</div>
      <div className="choice-grid three">
        {RATINGS.map((r) => (
          <button
            key={r}
            className="choice"
            aria-pressed={day?.rating === r}
            onClick={async () => {
              const first = !day?.closedAt
              await closeDay(r)
              if (first) celebrate({ confetti: true, title: 'Day closed', sub: 'Rest now; sleep does the rest.', icon: 'trophy', color: 'var(--gold)', sound: 'close' })
            }}
          >
            <Icon name={RATING_ICON[r]} size={24} />
            <b>{RATING_LABEL[r]}</b>
          </button>
        ))}
      </div>
      {day?.closedAt && day.rating && (
        <div className="notice good" role="status" style={{ marginTop: 12 }}>
          Day closed. Tomorrow starts on {ENERGY_WORD[RATING_ENERGY[day.rating]]}.
          <button className="btn primary block" style={{ marginTop: 10 }} onClick={() => go('today')}>
            Back to Today
          </button>
        </div>
      )}
    </div>
  )
}
