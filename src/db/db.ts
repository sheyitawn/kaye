import Dexie, { type Table } from 'dexie'
import type { ChestExtra, ChestTier } from '../engine/goals'
import dexieCloud from 'dexie-cloud-addon'
import { idAt } from './ids'
import type { FsrsCard } from '../engine/fsrs'
import type { LessonProgress } from '../engine/lessons'
import type { ErrorEntry } from '../engine/errors'
import type { MapRebuild } from '../engine/completion'
import type { CarriedItem, Energy, ListenMinutes, PlanKind, TimeChoice } from '../engine/queue'

export type BookStatus = 'to-buy' | 'owned' | 'uploaded' | 'reading' | 'done'
export type ThemeChoice = 'system' | 'light' | 'dark'

export interface Settings {
  id: 'main'
  desiredRetention: number
  /** Base new cards per day, 10–20. */
  newPerDay: number
  blockMinutes: number
  breakMinutes: number
  mode: 'sprint' | 'work'
  /** 0 = Sunday. */
  examDay: number
  deepModule: string
  broadModule: string
  /** Return-to-work date: Today switches from sprint to work mode after it. */
  sprintEnd: string
  theme: ThemeChoice
  bookStatus: Record<string, BookStatus>
  createdAt: number
  /** When you finished or skipped the first-run intro. */
  onboardedAt?: number
  /** Chimes for correct answers and finished lessons; on unless set to false. */
  sound?: boolean
  /** Small vibrations with each sound cue (Android); on unless set to false. */
  haptics?: boolean
  /** The streak flame's colour, from a chest; the usual one when unset. */
  flame?: string
  /** Daily XP goal (30, 60, 100 or 150); 60 when unset. */
  dailyGoal?: number
  /** Show modules still being written, to try them out. */
  showDrafts?: boolean
  /** Hide the phone's status and navigation bars; on by default for the installed app on Android. */
  fullscreen?: boolean
  /** Evening streak reminder (Android, installed app); off unless turned on. */
  reminders?: boolean
  /** Hour of the day (0–23) after which a reminder may come; 19 when unset. */
  reminderHour?: number
}

export interface CardRow {
  /** Content card ID (m0-c-slug) or a user card (u-...). */
  id: string
  moduleId: string
  lessonId?: string
  fsrs: FsrsCard
  /** dueAt as epoch ms, for indexing. */
  due: number
  /** FSRS state: 0 new, 1 learning, 2 review, 3 relearning. */
  state: number
  addedAt: number
  /** Cards you write yourself (from reading, teach-backs, the Error Log). */
  custom?: { front: string; back: string; source?: string }
}

export interface ReviewLogRow {
  id?: string
  cardId: string
  moduleId: string
  time: number
  rating: number
  stateBefore: number
  elapsedDays: number
  scheduledDays: number
  predictedRecall: number | null
}

export interface StepResultRow {
  id?: string
  stepId: string
  lessonId: string
  moduleId: string
  time: number
  /** Auto-checked steps only; recall and notebook steps are self-marked. */
  scored: boolean
  correct: boolean
  score: number
  confidence: number | null
  mode: 'lesson' | 'quick' | 'exam' | 'retry'
  illusion: boolean
}

export interface ReadingRow {
  id: string
  moduleId: string
  status: 'todo' | 'reading' | 'done'
  recallDone: boolean
  recallScore: number | null
  cardsMade: number
  minutes: number
  cueCopied: boolean
  doneAt: number | null
}

export type BlockType = 'review' | 'learn' | 'practice' | 'quick' | 'read' | 'exam' | 'recall' | 'teachback'

export interface BlockRow {
  id?: string
  date: string
  time: number
  moduleId: string | null
  type: BlockType
  minutes: number
}

export interface NotebookPageRow {
  /** A-12, B-47 */
  id: string
  moduleId: string
  topic: string
  date: string
}

export interface ModuleMapRow {
  /** Module ID. */
  id: string
  writtenAt: number
  page?: string
  score: number
  rebuilds: MapRebuild[]
}

export interface TomorrowQRow {
  id?: string
  question: string
  keyPoints: string[]
  /** YYYY-MM-DD */
  due: string
  createdAt: number
  sourceId?: string
  /** 0 or 1 so it can be indexed. */
  done: 0 | 1
  score?: number
  /** When you answered it (rows from before this was kept lack it). */
  answeredAt?: number
}

/** The chest for finishing a day's three quests: earned first, then what it held once opened. */
export interface ChestRow {
  /** YYYY-MM-DD */
  date: string
  /** 0 while it's earned but still waiting to be opened. */
  openedAt: number
  xp: number
  /** It held a streak freeze. */
  freeze: boolean
  /** How good it was, and what it held besides XP (missing on chests from before these existed). */
  tier?: ChestTier
  extra?: ChestExtra | null
  /** The flame colour it held. */
  flame?: string
  /** The day it gave a freeze when first opened, before chests had their own screen (see isOpened). */
  earlierFreeze?: string
}

export interface ExamRow {
  id?: string
  kind: 'module' | 'weekly' | 'monthly' | 'teachback'
  moduleId: string | null
  time: number
  date: string
  correct: number
  total: number
  score: number
  passed: boolean
  note?: string
}

export type DayRating = 'good' | 'ok' | 'hard'

/** One plan item as it stood, kept so unfinished Blocks can roll to the next day. */
export interface PlanSnapshotItem {
  kind: PlanKind
  block: number
  minutes: number
  moduleId?: string
  label: string
  skipped?: boolean
  done?: boolean
}

/** A day's check-in, your changes to its plan, and how it went. */
export interface DayRow {
  /** YYYY-MM-DD */
  date: string
  checkedInAt: number
  choice: TimeChoice
  /** Planned listening; what you actually played is in listenLog. */
  listenMinutes: ListenMinutes
  energy: Energy
  /** Unfinished items rolled over from the last planned day. */
  carried: CarriedItem[]
  skipped: string[]
  swapped: Record<string, PlanKind>
  shortened: Record<string, number>
  /** Plan items you marked done by hand (older rows may lack it). */
  done?: string[]
  /** Review minutes due at check-in, so the plan keeps its shape as review gets done. */
  reviewMinutes?: number
  /** "I only have 20 minutes now" is on. */
  short: boolean
  plan?: PlanSnapshotItem[]
  /** Blocks started on the timer. */
  blocksStarted: number
  closedAt?: number
  rating?: DayRating
}

/** One episode listened to. */
export interface ListenRow {
  id: string
  episodeId: string
  moduleId: string
  date: string
  time: number
  minutes: number
  /** Your answer to "what stuck?"; missing until you give one. */
  stuck?: 'lots' | 'some' | 'nothing'
}

export class KaDB extends Dexie {
  settings!: Table<Settings, string>
  cardState!: Table<CardRow, string>
  reviewLog!: Table<ReviewLogRow, string>
  lessonProgress!: Table<LessonProgress, string>
  stepResults!: Table<StepResultRow, string>
  errorLog!: Table<ErrorEntry, string>
  readingProgress!: Table<ReadingRow, string>
  blocks!: Table<BlockRow, string>
  notebookPages!: Table<NotebookPageRow, string>
  moduleMaps!: Table<ModuleMapRow, string>
  tomorrowQs!: Table<TomorrowQRow, string>
  exams!: Table<ExamRow, string>
  days!: Table<DayRow, string>
  chests!: Table<ChestRow, string>
  listenLog!: Table<ListenRow, string>

  constructor(name = 'ka', opts: { cloud?: string } = {}) {
    super(name, opts.cloud ? { addons: [dexieCloud] } : undefined)
    this.version(1).stores({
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
    this.version(2).stores({ days: 'date' })
    // Sync needs keys that are unique across devices, so the auto-numbered log tables move to
    // string IDs (ids.ts). IndexedDB can't change a table's key, so each table is copied out
    // to a temporary one (v3) and back under its own name (v4), in one upgrade.
    const tmp = (t: LogTable) => `tmp_${t}`
    this.version(3)
      .stores({
        ...Object.fromEntries(LOG_TABLES.map((t) => [t, null])),
        ...Object.fromEntries(LOG_TABLES.map((t) => [tmp(t), LOG_SCHEMA[t]])),
      })
      .upgrade(async (tx) => {
        for (const t of LOG_TABLES) {
          const rows = (await tx.table(t).toArray()) as Record<string, unknown>[]
          await tx.table(tmp(t)).bulkAdd(rows.map((r) => withStringId(t, r)))
        }
      })
    this.version(4)
      .stores({
        ...LOG_SCHEMA,
        ...Object.fromEntries(LOG_TABLES.map((t) => [tmp(t), null])),
      })
      .upgrade(async (tx) => {
        for (const t of LOG_TABLES) await tx.table(t).bulkAdd(await tx.table(tmp(t)).toArray())
      })
    // Daily chests (one per day, keyed by date) for finishing the day's quests.
    this.version(5).stores({ chests: 'date' })
    this.version(6).stores({ listenLog: 'id, episodeId, date, time' })
    if (opts.cloud) {
      this.cloud.configure({
        databaseUrl: opts.cloud,
        // Works signed out; signing in turns sync on.
        requireAuth: false,
        // Keep the plain database name, so progress made before sync is the progress that syncs.
        nameSuffix: false,
        customLoginGui: true,
        socialAuth: false,
        unsyncedTables: LOG_TABLES.map(tmp),
      })
    }
  }
}

/** Tables whose keys were auto-numbered before sync (Phase 1 schema v1). */
export const LOG_TABLES = ['reviewLog', 'stepResults', 'errorLog', 'blocks', 'tomorrowQs', 'exams'] as const
export type LogTable = (typeof LOG_TABLES)[number]

const LOG_SCHEMA: Record<LogTable, string> = {
  reviewLog: 'id, cardId, moduleId, time',
  stepResults: 'id, stepId, lessonId, moduleId, time',
  errorLog: 'id, moduleId, refId, nextRetry, resolved',
  blocks: 'id, date, moduleId, type',
  tomorrowQs: 'id, due, done',
  exams: 'id, kind, moduleId, time',
}

/** When each log row was made, for its time-ordered ID. */
const MADE_AT: Record<LogTable, string> = {
  reviewLog: 'time',
  stepResults: 'time',
  errorLog: 'createdAt',
  blocks: 'time',
  tomorrowQs: 'createdAt',
  exams: 'time',
}

/** Gives an old auto-numbered row a string ID; rows that have one already keep it. */
export function withStringId(table: LogTable, row: Record<string, unknown>): Record<string, unknown> {
  if (typeof row.id === 'string') return row
  const at = Number(row[MADE_AT[table]]) || 0
  return { ...row, id: idAt(at, typeof row.id === 'number' ? row.id : 0) }
}

export const TABLES = [
  'settings',
  'cardState',
  'reviewLog',
  'lessonProgress',
  'stepResults',
  'errorLog',
  'readingProgress',
  'blocks',
  'notebookPages',
  'moduleMaps',
  'tomorrowQs',
  'exams',
  'days',
  'chests',
  'listenLog',
] as const
export type TableName = (typeof TABLES)[number]

/** Dexie Cloud database URL; unset (as in tests) means no sync. */
export const CLOUD_URL: string | undefined = import.meta.env.VITE_DEXIE_CLOUD_URL || undefined

export let db = new KaDB('ka', { cloud: CLOUD_URL })

/** Tests swap in a fresh database. */
export function useDatabase(next: KaDB) {
  db = next
}
