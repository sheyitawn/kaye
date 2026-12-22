import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { lintEpisode, readEpisodes, wordCount, WORDS_PER_MINUTE, type Episode } from '../src/content/episodes'
import { chapterOf, clock, episodeLength, fillQueue, lineAt, lineStarts, pickVoices, speechPieces } from '../src/engine/listen'
import { db, KaDB, useDatabase } from '../src/db/db'
import { listenedOn, listens, logListen, setStuck } from '../src/db/listen'
import { dayKey } from '../src/engine/dates'
import { exportBackup, importBackup } from '../src/db/backup'

const files = import.meta.glob('../content/episodes/*.json', { eager: true, import: 'default' }) as Record<string, unknown>
const units = import.meta.glob('../content/modules/*/u*.json', { eager: true, import: 'default' }) as Record<string, { unit: { id: string } }>

/** Only the names: recordings are never loaded here. */
const recordings = Object.keys(import.meta.glob('../public/audio/*.mp3', { query: '?url' }))

const ep = (id: string, minutes: number): Episode => ({
  id: `m1-ep-${id}`, moduleId: 'm1', type: 'primer', title: id, minutes, status: 'draft', preQuestion: 'Q?',
  chapters: [{ title: 'One', startLine: 0 }, { title: 'Two', startLine: 2 }],
  transcript: ['a b c d e', 'f g h i j', 'k l m n o'].map((text, i) => ({ speaker: i % 2 ? 'EXPERT' : 'HOST', text })),
  takeaways: ['1', '2', '3'], sources: [{ title: 'S' }], reviewNotes: [],
})

describe('episode files', () => {
  for (const [path, raw] of Object.entries(files)) {
    const name = path.replace(/^.*\//, '')
    const { episodes, errors } = readEpisodes(raw, name)
    it(`${name} loads, and every episode is the length it says`, () => {
      expect(errors).toEqual([])
      const known = new Set(Object.values(units).map((u) => u.unit.id))
      for (const e of episodes) {
        expect(e.moduleId).toBe(name.replace('.json', ''))
        if (e.unitId) expect(known.has(e.unitId), e.unitId).toBe(true)
        const spoken = e.transcript.reduce((n, l) => n + wordCount(l.text), 0) / WORDS_PER_MINUTE
        const minutes = e.seconds ? e.seconds / 60 : spoken
        expect(Math.abs(minutes - e.minutes) / e.minutes, e.id).toBeLessThan(0.1)
        if (e.audioUrl) expect(recordings, e.id).toContain(`../public/${e.audioUrl}`)
        expect(e.chapters.length, e.id).toBeLessThanOrEqual(6)
      }
    })
    it(`${name} can be read aloud: no equations, symbols or list marks`, () => {
      for (const e of episodes) for (const l of e.transcript) expect(l.text, l.text).not.toMatch(/[$*_#=<>%\\{}[\]|]|^\s*(-|\d+\.)\s/)
    })
  }
  it('a bad episode is named and left out; the good ones still load', () => {
    const { episodes, errors } = readEpisodes([ep('ok', 5), { ...ep('bad', 5), takeaways: ['one'] }, ep('ok', 5)])
    expect(episodes.map((e) => e.id)).toEqual(['m1-ep-ok'])
    expect(errors.join(' ')).toMatch(/m1-ep-bad/)
    expect(errors.join(' ')).toMatch(/Duplicate/)
    expect(readEpisodes({}).errors).toHaveLength(1)
  })
  it('a recording needs a time on every line', () => {
    expect(lintEpisode({ ...ep('x', 5), audioUrl: 'audio/x.mp3' }).join()).toMatch(/needs a time.*needs its length/)
  })
})

describe('playing', () => {
  it('works out when each line starts, or uses the recording’s times', () => {
    expect(lineStarts(ep('x', 1))).toEqual([0, 2, 4])
    expect(episodeLength(ep('x', 1))).toBe(6)
    expect(episodeLength({ ...ep('x', 1), seconds: 7.5 })).toBe(7.5)
    const timed = ep('x', 1)
    timed.transcript.forEach((l, i) => (l.time = i * 10))
    expect(lineStarts(timed)).toEqual([0, 10, 20])
  })
  it('finds the line and chapter at a time', () => {
    expect([0, 1.9, 2, 5, 99].map((t) => lineAt([0, 2, 4], t))).toEqual([0, 0, 1, 2, 2])
    expect([0, 1, 2].map((l) => chapterOf(ep('x', 1), l))).toEqual([0, 0, 1])
    expect([0, 65, 779.6].map(clock)).toEqual(['0:00', '1:05', '13:00'])
  })
  it('cuts speech into short pieces without losing a word', () => {
    const long = 'Dr. Black, an engineer, tried this. ' + 'and then it went on, and on, without a stop '.repeat(9) + '"Really?" Yes.'
    const pieces = speechPieces(long)
    expect(Math.max(...pieces.map((p) => p.length))).toBeLessThanOrEqual(181)
    expect(pieces.join(' ').replace(/\s+/g, ' ')).toBe(long.replace(/\s+/g, ' ').trim())
    expect(speechPieces('No full stop')).toEqual(['No full stop'])
  })
  it('gives the two speakers different English voices, offline ones first', () => {
    const v = (name: string, lang: string, localService: boolean) => ({ name, lang, localService })
    const got = pickVoices([v('Online', 'en-GB', false), v('Fr', 'fr-FR', true), v('US', 'en-US', true), v('UK', 'en_GB', true)])
    expect([got.HOST?.name, got.EXPERT?.name]).toEqual(['UK', 'US'])
    const one = pickVoices([v('Only', 'en-US', true)])
    expect([one.HOST?.name, one.EXPERT?.name]).toEqual(['Only', 'Only'])
    expect(pickVoices([v('Fr', 'fr-FR', true)]).HOST).toBeUndefined()
  })
})

describe('filling the time', () => {
  const all = [ep('a', 12), ep('b', 8), ep('c', 10), ep('d', 20)]
  const ids = (q: Episode[]) => q.map((e) => e.title)
  it('stays within the time and takes them in order', () => {
    expect(ids(fillQueue(all, 30, new Set()))).toEqual(['a', 'b', 'c'])
    expect(ids(fillQueue(all, 15, new Set()))).toEqual(['a'])
  })
  it('puts ones you have heard last', () => {
    expect(ids(fillQueue(all, 30, new Set(['m1-ep-a', 'm1-ep-b'])))).toEqual(['c', 'd'])
    expect(ids(fillQueue(all, 45, new Set(['m1-ep-a', 'm1-ep-b'])))).toEqual(['c', 'd', 'a'])
  })
  it('offers the shortest when nothing fits, and nothing when there is nothing', () => {
    expect(ids(fillQueue(all, 5, new Set()))).toEqual(['b'])
    expect(fillQueue([], 30, new Set())).toEqual([])
  })
})

describe('listening log', () => {
  beforeEach(() => useDatabase(new KaDB(`listen-${Math.random()}`)))
  it('adds up the day, keeps what stuck, and leaves study alone', async () => {
    const now = Date.now()
    const id = await logListen(ep('a', 12), 12, now)
    await logListen(ep('b', 8), 8, now)
    await setStuck(id, 'some')
    expect(await listenedOn(dayKey(now))).toBe(20)
    expect((await listens()).map((r) => r.stuck)).toEqual([undefined, 'some'])
    expect(await db.blocks.count()).toBe(0)
  })
  it('survives a backup and restore', async () => {
    await logListen(ep('a', 12), 12)
    const b = await exportBackup()
    await db.listenLog.clear()
    await importBackup(b)
    expect(await db.listenLog.count()).toBe(1)
  })
})
