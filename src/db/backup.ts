import { db, TABLES, type TableName } from './db'
import { rehydrate, type FsrsCard } from '../engine/fsrs'

export const BACKUP_FORMAT = 'ka-backup'
export const BACKUP_VERSION = 1

export interface Backup {
  format: typeof BACKUP_FORMAT
  version: number
  exportedAt: string
  tables: Partial<Record<TableName, unknown[]>>
}

/** Every table as one JSON object. Dates inside FSRS cards become ISO strings. */
export async function exportBackup(): Promise<Backup> {
  const tables: Backup['tables'] = {}
  for (const name of TABLES) tables[name] = await db.table(name).toArray()
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), tables }
}

export function backupFileName(now = new Date()): string {
  const d = now.toISOString().slice(0, 10)
  return `ka-backup-${d}.json`
}

export function parseBackup(text: string): Backup {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  const b = data as Backup
  if (!b || b.format !== BACKUP_FORMAT || typeof b.tables !== 'object')
    throw new Error('That file is not a Kàyé backup.')
  if (b.version > BACKUP_VERSION) throw new Error('This backup comes from a newer version of Kàyé.')
  return b
}

/** Replaces all progress with the backup's contents, in one transaction. */
export async function importBackup(b: Backup): Promise<Record<string, number>> {
  const counts: Record<string, number> = {}
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const name of TABLES) {
      const rows = (b.tables[name] ?? []) as Record<string, unknown>[]
      const table = db.table(name)
      await table.clear()
      const fixed =
        name === 'cardState' ? rows.map((r) => ({ ...r, fsrs: rehydrate(r.fsrs as FsrsCard) })) : rows
      if (fixed.length) await table.bulkPut(fixed)
      counts[name] = fixed.length
    }
  })
  return counts
}

export async function resetAll() {
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const name of TABLES) await db.table(name).clear()
  })
}
