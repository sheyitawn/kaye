import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, KaDB, useDatabase } from '../src/db/db'
import { activeDays, addTomorrowQuestions, answerTomorrowQ, logMinutes, makeActivityTimer, recordExam } from '../src/db/actions'
import { dayKey } from '../src/engine/dates'

let n = 0
beforeEach(async () => {
  useDatabase(new KaDB(`ka-activity-${n++}`))
  await db.open()
})

const MON = new Date(2027, 0, 4, 9).getTime()
const TUE = new Date(2027, 0, 5, 9).getTime()

describe('what counts as a study day', () => {
  it('opening a review screen and leaving logs nothing', async () => {
    const timer = makeActivityTimer('review', null)
    await timer.leave()
    expect(await db.blocks.count()).toBe(0)
    expect(await activeDays()).toEqual(new Set())
  })

  it('answering logs time, and leaving after an answer adds the rest', async () => {
    const timer = makeActivityTimer('review', null)
    await new Promise((r) => setTimeout(r, 5))
    await timer('m0')
    await new Promise((r) => setTimeout(r, 5))
    await timer.leave()
    expect(await db.blocks.count()).toBe(2)
  })

  it('a few seconds on the clock is not a study day', async () => {
    await logMinutes('review', null, 0.1, MON)
    await logMinutes('review', null, 0.05, MON)
    expect(await activeDays()).toEqual(new Set())
    await logMinutes('learn', 'm0', 25, TUE)
    expect(await activeDays()).toEqual(new Set([dayKey(TUE)]))
  })

  it('answering a tomorrow question counts on the day you answer it', async () => {
    await addTomorrowQuestions([{ question: 'Q?', keyPoints: ['a'] }], MON)
    expect(await activeDays()).toEqual(new Set())
    const q = (await db.tomorrowQs.toArray())[0]
    await answerTomorrowQ(q.id!, 1, TUE)
    expect(await activeDays()).toEqual(new Set([dayKey(TUE)]))
  })

  it('an exam counts', async () => {
    await recordExam({ kind: 'weekly', moduleId: null, correct: 5, total: 10, score: 0.5, passed: false }, MON)
    expect(await activeDays()).toEqual(new Set([dayKey(MON)]))
  })
})
