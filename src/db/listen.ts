import { db, type ListenRow } from './db'
import { newId } from './ids'
import { dayKey } from '../engine/dates'
import type { Episode } from '../content/episodes'

/** Notes that an episode was heard. Listening is kept apart from study: no XP, Blocks or streak. */
export async function logListen(ep: Pick<Episode, 'id' | 'moduleId'>, minutes: number, now = Date.now()): Promise<string> {
  const id = newId(now)
  await db.listenLog.put({ id, episodeId: ep.id, moduleId: ep.moduleId, date: dayKey(now), time: now, minutes: Math.round(minutes) })
  return id
}

export async function setStuck(id: string, stuck: NonNullable<ListenRow['stuck']>) {
  await db.listenLog.update(id, { stuck })
}

export async function listenedOn(date: string): Promise<number> {
  const rows = await db.listenLog.where('date').equals(date).toArray()
  return rows.reduce((n, r) => n + r.minutes, 0)
}

/** Newest first. */
export async function listens(): Promise<ListenRow[]> {
  return db.listenLog.orderBy('time').reverse().toArray()
}
