import Dexie, { type Table } from 'dexie'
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
  id?: number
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
  id?: number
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
  id?: number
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
  id?: number
  question: string
  keyPoints: string[]
  /** YYYY-MM-DD */
  due: string
  createdAt: number
  sourceId?: string
  /** 0 or 1 so it can be indexed. */
  done: 0 | 1
  score?: number
}

export interface ExamRow {
  id?: number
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
  /** Planned listening; the Listen feature (Phase 3) will log what you actually played. */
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

export class KaDB extends Dexie {
  settings!: Table<Settings, string>
  cardState!: Table<CardRow, string>
  reviewLog!: Table<ReviewLogRow, number>
  lessonProgress!: Table<LessonProgress, string>
  stepResults!: Table<StepResultRow, number>
  errorLog!: Table<ErrorEntry, number>
  readingProgress!: Table<ReadingRow, string>
  blocks!: Table<BlockRow, number>
  notebookPages!: Table<NotebookPageRow, string>
  moduleMaps!: Table<ModuleMapRow, string>
  tomorrowQs!: Table<TomorrowQRow, number>
  exams!: Table<ExamRow, number>
  days!: Table<DayRow, string>

  constructor(name = 'ka') {
    super(name)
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
  }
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
] as const
export type TableName = (typeof TABLES)[number]

export let db = new KaDB()

/** Tests swap in a fresh database. */
export function useDatabase(next: KaDB) {
  db = next
}
