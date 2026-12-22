import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, KaDB, useDatabase } from '../src/db/db'
import { idAt, newId } from '../src/db/ids'
import { logMinutes, recordStep } from '../src/db/actions'
import { importBackup, parseBackup } from '../src/db/backup'

const T0 = new Date(2027, 0, 4, 9).getTime()

/** The Phase 1 schema (v1 + v2), with auto-numbered log tables. */
function oldSchema(name: string) {
  const old = new Dexie(name)
  old.version(1).stores({
    settings: 'id',
    cardState: 'id, due, moduleId, state, addedAt',
    reviewLog: '++id, cardId, moduleId, time',
    lessonProgress: 'id, moduleId, nextDue',
    stepResults: '++id, stepId, lessonId, moduleId, time',
    errorLog: '++id, moduleId, refId, nextRetry, resolved',
    readingProgress: 'id, moduleId',
    blocks: '++id, date, moduleId, type',
    notebookPages: 'id, moduleId',
    moduleMaps: 'id',
    tomorrowQs: '++id, due, done',
    exams: '++id, kind, moduleId, time',
  })
  old.version(2).stores({ days: 'date' })
  return old
}

describe('IDs for sync', () => {
  it('sort in the order rows were made, even within one millisecond', () => {
    const ids = [newId(T0), newId(T0), newId(T0), newId(T0 + 1), newId(T0 - 5)]
    expect([...ids].sort()).toEqual(ids)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('carry the time they were made', () => {
    expect(idAt(T0).slice(0, 12)).toBe(T0.toString(16).padStart(12, '0'))
    expect(idAt(T0, 2) > idAt(T0, 1)).toBe(true)
  })
})

describe('upgrading a Phase 1 database', () => {
  let name: string
  let n = 0
  beforeEach(() => {
    name = `ka-upgrade-${n++}`
  })

  it('keeps every row and gives the log tables string IDs in the same order', async () => {
    const old = oldSchema(name)
    await old.open()
    await old.table('settings').put({ id: 'main', deepModule: 'm0' })
    await old.table('blocks').bulkAdd([
      { date: '2027-01-04', time: T0, moduleId: null, type: 'review', minutes: 12 },
      { date: '2027-01-04', time: T0, moduleId: 'm0', type: 'learn', minutes: 50 },
      { date: '2027-01-05', time: T0 + 86_400_000, moduleId: 'm0', type: 'learn', minutes: 30 },
    ])
    await old.table('errorLog').add({ moduleId: 'm0', source: 'step', refId: 's1', createdAt: T0, nextRetry: T0, resolved: 0, attempts: [] })
    await old.table('tomorrowQs').add({ question: 'Q?', keyPoints: [], due: '2027-01-05', createdAt: T0, done: 0 })
    await old.table('days').put({ date: '2027-01-04', blocksStarted: 2 })
    old.close()

    const next = new KaDB(name)
    useDatabase(next)
    await next.open()
    expect(next.verno).toBe(5)
    expect(next.tables.map((t) => t.name).filter((t) => t.startsWith('tmp_'))).toEqual([])

    const blocks = await db.blocks.toArray()
    expect(blocks.map((b) => typeof b.id)).toEqual(['string', 'string', 'string'])
    expect(blocks.map((b) => b.minutes)).toEqual([12, 50, 30])
    expect(await db.blocks.where('date').equals('2027-01-04').count()).toBe(2)
    expect((await db.errorLog.where('refId').equals('s1').first())?.moduleId).toBe('m0')
    expect(await db.tomorrowQs.where('due').equals('2027-01-05').count()).toBe(1)
    expect((await db.settings.get('main'))?.deepModule).toBe('m0')
    expect((await db.days.get('2027-01-04'))?.blocksStarted).toBe(2)

    // Old and new rows sort together by when they were made.
    await logMinutes('read', 'm0', 5, T0 + 3_600_000)
    const after = await db.blocks.toArray()
    expect(after.map((b) => b.type)).toEqual(['review', 'learn', 'read', 'learn'])
    next.close()
  })

  it('a fresh install starts at the new schema', async () => {
    const fresh = new KaDB(name)
    useDatabase(fresh)
    await fresh.open()
    const r = await recordStep({ stepId: 'x', lessonId: 'l', moduleId: 'm0', scored: true, correct: false, score: 0, confidence: null, mode: 'lesson' })
    expect(typeof r.id).toBe('string')
    expect(typeof r.errorId).toBe('string')
    fresh.close()
  })
})

describe('backups from before sync', () => {
  it('import with numbered IDs turned into string IDs', async () => {
    useDatabase(new KaDB(`ka-oldbackup`))
    await db.open()
    const file = JSON.stringify({
      format: 'ka-backup',
      version: 1,
      exportedAt: new Date(T0).toISOString(),
      tables: {
        blocks: [
          { id: 1, date: '2027-01-04', time: T0, moduleId: null, type: 'review', minutes: 10 },
          { id: 2, date: '2027-01-04', time: T0, moduleId: null, type: 'review', minutes: 20 },
        ],
        exams: [{ id: 7, kind: 'weekly', moduleId: null, time: T0, date: '2027-01-04', correct: 8, total: 10, score: 0.8, passed: true, owner: 'someone', realmId: 'someone' }],
      },
    })
    await importBackup(parseBackup(file))
    const blocks = await db.blocks.toArray()
    expect(blocks.map((b) => b.minutes)).toEqual([10, 20])
    expect(blocks.every((b) => typeof b.id === 'string')).toBe(true)
    const exam = (await db.exams.toArray())[0] as unknown as Record<string, unknown>
    expect(typeof exam.id).toBe('string')
    expect(exam.owner).toBeUndefined()
    expect(exam.realmId).toBeUndefined()
  })
})
