import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { dailyQuests, earnChest, type DailyQuests } from '../db/goals'
import { addDayKey, dayKey } from '../engine/dates'
import { questDone, questProgress } from '../engine/goals'
import { href } from '../router'
import { celebrate } from './celebrate'
import { ChestWaiting } from './Chests'
import { Icon } from './Icon'
import { play } from './sound'

export function useDailyQuests(): DailyQuests | undefined {
  return useLiveQuery(() => dailyQuests(dayKey()), [])
}

function hoursLeft(): number {
  const end = new Date()
  end.setHours(24, 0, 0, 0)
  return Math.max(1, Math.ceil((end.getTime() - Date.now()) / 3_600_000))
}

/** The daily goal as a small ring in the top bar. */
export function GoalChip() {
  const q = useDailyQuests()
  if (!q) return null
  const share = Math.min(1, q.stats.xp / q.goal)
  const met = share >= 1
  const r = 9
  const c = 2 * Math.PI * r
  return (
    <a className={`stat-chip goal ${met ? 'on' : ''}`} href={href('today')} aria-label={`Daily goal: ${q.stats.xp} of ${q.goal} XP`}>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
        <circle cx="12" cy="12" r={r} className="ring-track" />
        <circle cx="12" cy="12" r={r} className="ring-fill" strokeDasharray={c} strokeDashoffset={c * (1 - share)} transform="rotate(-90 12 12)" />
        {met && <path d="M8 12.3l2.6 2.6L16 9.5" className="ring-tick" />}
      </svg>
      {q.stats.xp}
    </a>
  )
}

/** A slim bar for end screens: today's XP against the goal. */
export function GoalBar() {
  const q = useDailyQuests()
  if (!q) return null
  const share = Math.min(1, q.stats.xp / q.goal)
  const done = q.quests.filter((x) => questDone(x, q.stats)).length
  return (
    <>
    <a className="card goal-bar" href={href('today')}>
      <div className="row-between">
        <b>{share >= 1 ? 'Daily goal met' : 'Daily goal'}</b>
        <span className="small muted">
          {q.stats.xp} / {q.goal} XP · quests {done}/3
        </span>
      </div>
      <div className={`progress ${share >= 1 ? 'gold' : ''}`}>
        <span style={{ width: `${Math.round(share * 100)}%` }} />
      </div>
    </a>
    <ChestWaiting />
    </>
  )
}

/** Today's three quests and the chest for finishing them. */
export function QuestsCard() {
  const q = useDailyQuests()
  if (!q) return null
  const opened = q.chest?.openedAt ? q.chest : null
  const ready = !opened && (q.allDone || !!q.chest)
  return (
    <>
      <div className="section-title-row">
        <div className="section-title">Daily quests</div>
        {q.stats.doubled ? <span className="pill accent">Double XP today</span> : <span className="small muted">{hoursLeft()}h left</span>}
      </div>
      <div className="card quests">
        {q.quests.map((quest) => {
          const n = questProgress(quest, q.stats)
          const done = n >= quest.target
          return (
            <div key={quest.kind} className={`quest ${done ? 'done' : ''}`}>
              <span className="quest-ico">
                <Icon name={done ? 'check' : quest.icon} size={20} />
              </span>
              <div className="quest-body">
                <div className="row-between">
                  <span className="quest-title">{quest.title}</span>
                  <span className="small muted">
                    {n}/{quest.target}
                  </span>
                </div>
                <div className={`progress ${done ? 'gold' : ''}`}>
                  <span style={{ width: `${Math.round((n / quest.target) * 100)}%` }} />
                </div>
              </div>
            </div>
          )
        })}
        <div className={`chest-row ${opened ? 'opened' : ready ? 'ready' : ''}`}>
          <span className="chest-ico">
            <Icon name="chest" size={28} />
          </span>
          {opened ? (
            <span className="small muted">All done. New quests tomorrow.</span>
          ) : ready ? (
            <a className="btn primary grow" href={href('open', q.day)}>
              Open the chest
            </a>
          ) : (
            <span className="small muted">Finish all three for a chest: XP, a flame colour, double XP or, rarely, a streak freeze.</span>
          )}
        </div>
      </div>
    </>
  )
}

/** Cheers, while the app is open, when the daily goal is met, a quest is finished, or the chest unlocks. */
export function GoalWatcher() {
  const q = useDailyQuests()
  const prev = useRef<DailyQuests | undefined>(undefined)
  const pending = useRef<ReturnType<typeof setTimeout>[]>([])
  // Saving one answer updates the day several times in a row: cheers wait out the burst, and
  // only leaving the app cancels them.
  useEffect(() => () => pending.current.forEach(clearTimeout), [])
  // Finishing the quests earns the chest there and then, so it waits for you past midnight.
  const earned = q && q.allDone && !q.chest ? q.day : null
  useEffect(() => {
    if (earned) void earnChest(earned)
  }, [earned])
  // Yesterday's too, in case the app closed first.
  useEffect(() => {
    const yesterday = addDayKey(dayKey(), -1)
    void dailyQuests(yesterday).then((y) => (y.allDone && !y.chest ? earnChest(yesterday) : undefined))
  }, [])
  useEffect(() => {
    const p = prev.current
    prev.current = q
    if (!q || !p || p.day !== q.day) return
    const cheers: Parameters<typeof celebrate>[0][] = []
    if (p.stats.xp < q.goal && q.stats.xp >= q.goal)
      cheers.push({ confetti: true, title: 'Daily goal met!', sub: `${q.stats.xp} XP today.`, icon: 'target', color: 'var(--primary)', sound: 'goal' })
    q.quests.forEach((quest, i) => {
      if (i > 0 && !questDone(quest, p.stats) && questDone(quest, q.stats))
        cheers.push({ title: 'Quest done', sub: quest.title, icon: 'check', color: 'var(--gold)', sound: 'quest' })
    })
    if (!p.allDone && q.allDone && !q.chest?.openedAt) cheers.push({ title: 'Chest unlocked', sub: 'Open it on Today.', icon: 'chest', color: 'var(--gold)', sound: 'quest' })
    // After the answer's own chime, one at a time.
    cheers.forEach((c, i) => pending.current.push(setTimeout(() => celebrate(c), 900 + i * 1500)))
  }, [q])
  return null
}

/** XP earned on an end screen, doubled on a double XP day. */
export function XpEarned({ xp }: { xp: number }) {
  const q = useDailyQuests()
  if (!q) return <>+0</>
  return (
    <>
      <CountUp to={xp * (q.stats.doubled ? 2 : 1)} prefix="+" />
      {q.stats.doubled && <small className="x2">2×</small>}
    </>
  )
}

/** A number that counts up from zero with soft ticks, for XP on end screens. */
export function CountUp({ to, prefix = '' }: { to: number; prefix?: string }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (to <= 0) return setN(to)
    const start = performance.now()
    const dur = Math.min(1200, 400 + to * 12)
    let tick = 0
    let raf = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / dur)
      const v = Math.round(to * (1 - (1 - t) ** 3))
      setN(v)
      const due = Math.floor(t * 10)
      if (due > tick) {
        tick = due
        play('xp', { level: tick })
      }
      if (t < 1) raf = requestAnimationFrame(step)
    }
    const delay = setTimeout(() => (raf = requestAnimationFrame(step)), 350)
    return () => {
      clearTimeout(delay)
      cancelAnimationFrame(raf)
    }
  }, [to])
  return (
    <>
      {prefix}
      {n}
    </>
  )
}
