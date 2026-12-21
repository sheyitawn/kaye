import { describe, expect, it } from 'vitest'
import { streakInfo, streakWeek } from '../src/engine/streak'
import { addDayKey } from '../src/engine/dates'

/** n days in a row ending on `last`. */
const run = (last: string, n: number) => Array.from({ length: n }, (_, i) => addDayKey(last, -i))

describe('streaks with freezes', () => {
  it('counts days in a row; today only counts once you study, and never breaks it', () => {
    const active = new Set(run('2027-01-04', 3))
    expect(streakInfo(active, '2027-01-04')).toMatchObject({ current: 3, todayDone: true })
    expect(streakInfo(active, '2027-01-05')).toMatchObject({ current: 3, todayDone: false })
  })

  it('a missed day with no freeze ends the streak', () => {
    const active = new Set(run('2027-01-04', 3))
    expect(streakInfo(active, '2027-01-06').current).toBe(0)
    expect(streakInfo(active, '2027-01-06').best).toBe(3)
  })

  it('earns a freeze every 7 days in a row, up to 2', () => {
    expect(streakInfo(new Set(run('2027-01-07', 6)), '2027-01-07')).toMatchObject({ freezes: 0, toNextFreeze: 1 })
    expect(streakInfo(new Set(run('2027-01-07', 7)), '2027-01-07')).toMatchObject({ freezes: 1, toNextFreeze: 7 })
    expect(streakInfo(new Set(run('2027-01-31', 30)), '2027-01-31')).toMatchObject({ freezes: 2, toNextFreeze: 0 })
  })

  it('a freeze covers a missed day and the streak goes on', () => {
    const active = new Set([...run('2027-01-07', 7), ...run('2027-01-10', 2)])
    const s = streakInfo(active, '2027-01-10')
    expect(s.frozen).toEqual(new Set(['2027-01-08']))
    expect(s).toMatchObject({ current: 9, freezes: 0 })
  })

  it('two missed days need two freezes', () => {
    const fourteen = run('2027-01-14', 14)
    expect(streakInfo(new Set([...fourteen, '2027-01-17']), '2027-01-17')).toMatchObject({ current: 15, freezes: 0 })
    expect(streakInfo(new Set([...fourteen, '2027-01-18']), '2027-01-18').current).toBe(1)
  })

  it('lays out the week, Monday first', () => {
    const active = new Set(['2027-01-04', '2027-01-05'])
    const week = streakWeek(active, new Set(['2027-01-06']), '2027-01-08')
    expect(week.map((d) => d.state)).toEqual(['done', 'done', 'frozen', 'missed', 'today', 'future', 'future'])
    expect(week[0].date).toBe('2027-01-04')
  })
})
