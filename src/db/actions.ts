import { CLOUD_URL, db, type Settings, type CardRow, type BlockType, type StepResultRow, type ExamRow, type ReadingRow } from './db'
import { newId } from './ids'
import { content, liveModules, moduleLessons } from '../content'
import type { Card } from '../content/schema'
import { addDayKey, dayKey, startOfDay, endOfDay } from '../engine/dates'
import { newFsrsCard, reviewFsrsCard, type Grade, STATE_NEW } from '../engine/fsrs'
import { applyLessonResult, type LessonProgress } from '../engine/lessons'
import { applyRetry, newErrorEntry, type ErrorEntry, type ErrorType, type ErrorSource } from '../engine/errors'
import { isIllusion, newCardPolicy, rollingAccuracy, type NewCardPolicy } from '../engine/difficulty'
import { mapRebuildSchedule } from '../engine/completion'
import { estimateReviewMinutes, newLessonsUnlocked } from '../engine/queue'

export const DEFAULT_SETTINGS: Settings = {
  id: 'main',
  desiredRetention: 0.9,
  newPerDay: 15,
  blockMinutes: 50,
  breakMinutes: 10,
  mode: 'sprint',
  examDay: 0,
  deepModule: 'm0',
  broadModule: 'm0',
  sprintEnd: '2027-05-02',
  theme: 'system',
  bookStatus: {},
  createdAt: Date.now(),
}

/** Read-only, so it can run inside live queries; missing fields fall back to the defaults. */
export async function getSettings(): Promise<Settings> {
  const s = await db.settings.get('main')
  return s ? { ...DEFAULT_SETTINGS, ...s } : { ...DEFAULT_SETTINGS }
}

/**
 * Saves the default settings on first run (records when you started). Not while signed in to
 * sync: the account's settings may not have arrived yet, and defaults would overwrite them.
 */
export async function ensureSettings() {
  if (await db.settings.get('main')) return
  if (CLOUD_URL && db.cloud.currentUserId && db.cloud.currentUserId !== 'unauthorized') return
  await db.settings.put({ ...DEFAULT_SETTINGS, createdAt: Date.now() })
}

/** Changes only the given fields, so with sync on, two devices' changes merge instead of overwriting. */
export async function updateSettings(patch: Partial<Settings>) {
  const { id: _id, ...fields } = patch
  if (await db.settings.update('main', fields)) return
  await db.settings.put({ ...DEFAULT_SETTINGS, createdAt: Date.now(), ...fields, id: 'main' })
}

// ---------- time ----------

/** Logs study minutes (fractions allowed) against a module and session type. */
export async function logMinutes(type: BlockType, moduleId: string | null, minutes: number, now = Date.now()) {
  if (!(minutes > 0)) return
  await db.blocks.add({ id: newId(now), date: dayKey(now), time: now, moduleId, type, minutes })
}

export async function minutesToday(type?: BlockType, now = Date.now()): Promise<number> {
  const rows = await db.blocks.where('date').equals(dayKey(now)).toArray()
  return rows.filter((r) => !type || r.type === type).reduce((s, r) => s + r.minutes, 0)
}

/** A day needs this many Block minutes to count for the streak on minutes alone. */
export const ACTIVE_DAY_MINUTES = 1

/**
 * Counts active time: each answer adds the gap since the last one, capped so a phone left on the
 * table doesn't count as study. leave() adds the time since the last answer, but only if you
 * answered something: opening a screen and backing out logs nothing.
 */
export function makeActivityTimer(type: BlockType, moduleId: string | null, capMinutes = 3) {
  let last = Date.now()
  let answered = false
  const take = (now: number) => {
    const mins = Math.min(capMinutes, (now - last) / 60_000)
    last = now
    return mins
  }
  const answer = async (mod: string | null = moduleId) => {
    const now = Date.now()
    answered = true
    await logMinutes(type, mod, take(now), now)
  }
  const leave = async (mod: string | null = moduleId) => {
    if (!answered) return
    const now = Date.now()
    await logMinutes(type, mod, take(now), now)
  }
  return Object.assign(answer, { leave })
}

// ---------- cards ----------

export function cardContent(row: CardRow): Pick<Card, 'front' | 'back' | 'source'> | null {
  if (row.custom) return row.custom
  const c = content.cards.get(row.id)
  return c ? { front: c.card.front, back: c.card.back, source: c.card.source } : null
}

/** Adds a lesson's cards to the deck as new cards (once; existing progress is kept). */
export async function addLessonCards(lessonId: string, now = Date.now()): Promise<number> {
  const ref = content.lessons.get(lessonId)
  if (!ref) return 0
  const s = await getSettings()
  let added = 0
  for (const card of ref.lesson.cards) {
    if (await db.cardState.get(card.id)) continue
    const fsrs = await newFsrsCard(new Date(now), s.desiredRetention)
    await db.cardState.put({ id: card.id, moduleId: ref.module.id, lessonId, fsrs, due: now, state: STATE_NEW, addedAt: now + added })
    added++
  }
  return added
}

export async function addCustomCard(input: { moduleId: string; front: string; back: string; source?: string }, now = Date.now()) {
  const s = await getSettings()
  const fsrs = await newFsrsCard(new Date(now), s.desiredRetention)
  const id = `u-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  await db.cardState.put({
    id,
    moduleId: input.moduleId,
    fsrs,
    due: now,
    state: STATE_NEW,
    addedAt: now,
    custom: { front: input.front.trim(), back: input.back.trim(), source: input.source },
  })
  return id
}

export async function newCardsIntroducedToday(now = Date.now()): Promise<number> {
  const logs = await db.reviewLog.where('time').between(startOfDay(now), endOfDay(now), true, true).toArray()
  return new Set(logs.filter((l) => l.stateBefore === STATE_NEW).map((l) => l.cardId)).size
}

export async function currentPolicy(): Promise<NewCardPolicy & { accuracy: number | null; count: number }> {
  const s = await getSettings()
  const steps = await db.stepResults.orderBy('time').reverse().filter((r) => r.scored).limit(50).toArray()
  const reviews = await db.reviewLog.orderBy('time').reverse().filter((r) => r.stateBefore !== STATE_NEW).limit(50).toArray()
  const answers = [
    ...steps.map((r) => ({ time: r.time, correct: r.correct })),
    ...reviews.map((r) => ({ time: r.time, correct: r.rating > 1 })),
  ]
  const { accuracy, count } = rollingAccuracy(answers)
  return { ...newCardPolicy(s.newPerDay, accuracy, count), accuracy, count }
}

export interface ReviewQueue {
  due: CardRow[]
  fresh: CardRow[]
  newLimit: number
  newToday: number
}

/** Due cards (never capped), then new cards up to today's limit. */
export async function reviewQueue(now = Date.now()): Promise<ReviewQueue> {
  const policy = await currentPolicy()
  const newToday = await newCardsIntroducedToday(now)
  const due = (await db.cardState.where('due').belowOrEqual(now).toArray())
    .filter((c) => c.state !== STATE_NEW)
    .sort((a, b) => a.due - b.due)
  const remaining = Math.max(0, policy.limit - newToday)
  const fresh = remaining
    ? (await db.cardState.where('state').equals(STATE_NEW).sortBy('addedAt')).slice(0, remaining)
    : []
  return { due, fresh, newLimit: policy.limit, newToday }
}

export async function rateCard(cardId: string, grade: Grade, now = Date.now()) {
  const row = await db.cardState.get(cardId)
  if (!row) return
  const s = await getSettings()
  const out = await reviewFsrsCard(row.fsrs, grade, new Date(now), s.desiredRetention)
  await db.transaction('rw', db.cardState, db.reviewLog, async () => {
    await db.cardState.put({ ...row, fsrs: out.card, due: out.due, state: out.state })
    await db.reviewLog.add({ id: newId(now), cardId, moduleId: row.moduleId, time: now, ...out.log })
  })
  return out
}

// ---------- steps, lessons, errors ----------

export async function recordStep(input: Omit<StepResultRow, 'id' | 'time' | 'illusion'> & { time?: number }) {
  const time = input.time ?? Date.now()
  const illusion = input.scored && isIllusion(input.confidence, input.correct)
  const id = await db.stepResults.add({ ...input, id: newId(time), time, illusion })
  let errorId: string | undefined
  if (input.scored && !input.correct && input.mode !== 'retry') {
    errorId = await logError({ moduleId: input.moduleId, source: 'step', refId: input.stepId, illusion, now: time })
  }
  return { id, illusion, errorId }
}

/** Adds an Error Log entry, or restarts the schedule of an open entry for the same item. */
export async function logError(input: {
  moduleId: string
  source: ErrorSource
  refId?: string
  page?: string
  errorType?: ErrorType
  note?: string
  prompt?: string
  illusion?: boolean
  now?: number
}): Promise<string> {
  const now = input.now ?? Date.now()
  if (input.refId) {
    const open = (await db.errorLog.where('refId').equals(input.refId).toArray()).find((e) => !e.resolved)
    if (open?.id) {
      const fresh = newErrorEntry({ ...input, errorType: input.errorType ?? open.errorType, note: input.note ?? open.note, now })
      await db.errorLog.put({ ...fresh, id: open.id, attempts: open.attempts, createdAt: open.createdAt })
      return open.id
    }
  }
  return db.errorLog.add({ ...newErrorEntry({ ...input, now }), id: newId(now) })
}

export async function setErrorType(id: string, errorType: ErrorType) {
  await db.errorLog.update(id, { errorType })
}

export async function updateError(id: string, patch: Partial<ErrorEntry>) {
  await db.errorLog.update(id, patch)
}

export async function retryError(id: string, correct: boolean, now = Date.now()) {
  const e = await db.errorLog.get(id)
  if (!e) return
  await db.errorLog.put(applyRetry(e, correct, now))
}

export async function dueErrors(now = Date.now()): Promise<ErrorEntry[]> {
  return (await db.errorLog.where('nextRetry').belowOrEqual(endOfDay(now)).toArray()).filter((e) => !e.resolved)
}

export interface LessonFinish {
  progress: LessonProgress
  cardsAdded: number
  firstPass: boolean
}

export async function finishLesson(lessonId: string, accuracy: number, now = Date.now()): Promise<LessonFinish> {
  const ref = content.lessons.get(lessonId)!
  const prev = await db.lessonProgress.get(lessonId)
  const progress = applyLessonResult(prev, { id: lessonId, moduleId: ref.module.id, accuracy, now })
  await db.lessonProgress.put(progress)
  const firstPass = !prev?.passed && progress.passed
  const cardsAdded = progress.passed ? await addLessonCards(lessonId, now) : 0
  return { progress, cardsAdded, firstPass }
}

// ---------- tomorrow questions ----------

export async function addTomorrowQuestions(items: { question: string; keyPoints: string[]; sourceId?: string }[], now = Date.now()) {
  const due = addDayKey(dayKey(now), 1)
  const existing = await db.tomorrowQs.where('due').equals(due).toArray()
  const fresh = items.filter((i) => !existing.some((e) => e.question === i.question))
  await db.tomorrowQs.bulkAdd(fresh.map((i) => ({ ...i, id: newId(now), due, createdAt: now, done: 0 as const })))
  return fresh.length
}

export async function dueTomorrowQs(now = Date.now()) {
  return (await db.tomorrowQs.where('due').belowOrEqual(dayKey(now)).toArray()).filter((q) => !q.done)
}

export async function answerTomorrowQ(id: string, score: number, now = Date.now()) {
  await db.tomorrowQs.update(id, { done: 1, score, answeredAt: now })
}

/** Three questions from a lesson's cards (or the given ones) for tomorrow's review. */
export function tomorrowFromLesson(lessonId: string) {
  const ref = content.lessons.get(lessonId)
  if (!ref) return []
  return ref.lesson.cards.slice(0, 3).map((c) => ({ question: c.front, keyPoints: [c.back], sourceId: c.id }))
}

// ---------- the day ----------

export interface DayStatus {
  dueCards: number
  freshCards: number
  dueErrors: number
  dueTomorrow: number
  dueLessons: number
  dueMaps: number
  reviewMinutesToday: number
  reviewMinutesNeeded: number
  unlocked: boolean
  newLimitReached: boolean
  policy: Awaited<ReturnType<typeof currentPolicy>>
}

export async function dayStatus(now = Date.now()): Promise<DayStatus> {
  const [queue, errs, tq, lessons, maps, reviewMinutesToday, policy] = await Promise.all([
    reviewQueue(now),
    dueErrors(now),
    dueTomorrowQs(now),
    db.lessonProgress.where('nextDue').belowOrEqual(endOfDay(now)).toArray(),
    db.moduleMaps.toArray(),
    minutesToday('review', now),
    currentPolicy(),
  ])
  const dueMaps = maps.filter((m) => m.rebuilds.some((r) => !r.doneAt && r.due <= endOfDay(now))).length
  const dueReviewItems = queue.due.length + errs.length + tq.length
  return {
    dueCards: queue.due.length,
    freshCards: queue.fresh.length,
    dueErrors: errs.length,
    dueTomorrow: tq.length,
    dueLessons: lessons.filter((l) => l.passed).length,
    dueMaps,
    reviewMinutesToday,
    reviewMinutesNeeded: estimateReviewMinutes(queue.due.length + queue.fresh.length, errs.length, tq.length),
    unlocked: newLessonsUnlocked(dueReviewItems, reviewMinutesToday),
    newLimitReached: queue.newToday >= queue.newLimit,
    policy,
  }
}

/**
 * Days that count for the streak: you rated a card, answered a step or tomorrow question, sat an
 * exam, or logged at least a minute of study (Block timer, reading, recall).
 */
export async function activeDays(): Promise<Set<string>> {
  const days = new Set<string>()
  const minutes = new Map<string, number>()
  await db.blocks.each((b) => minutes.set(b.date, (minutes.get(b.date) ?? 0) + b.minutes))
  for (const [d, m] of minutes) if (m >= ACTIVE_DAY_MINUTES) days.add(d)
  await db.reviewLog.each((r) => days.add(dayKey(r.time)))
  await db.stepResults.each((r) => days.add(dayKey(r.time)))
  await db.exams.each((r) => days.add(r.date))
  await db.tomorrowQs.where('done').equals(1).each((q) => {
    if (q.answeredAt) days.add(dayKey(q.answeredAt))
  })
  return days
}

// ---------- reading ----------

export async function getReading(chunkId: string): Promise<ReadingRow> {
  const ref = content.chunks.get(chunkId)
  return (
    (await db.readingProgress.get(chunkId)) ?? {
      id: chunkId,
      moduleId: ref?.module.id ?? '',
      status: 'todo',
      recallDone: false,
      recallScore: null,
      cardsMade: 0,
      minutes: 0,
      cueCopied: false,
      doneAt: null,
    }
  )
}

export async function saveReading(row: ReadingRow) {
  await db.readingProgress.put(row)
}

// ---------- module maps, exams, notebook ----------

export async function writeModuleMap(moduleId: string, score: number, page: string | undefined, now = Date.now()) {
  const existing = await db.moduleMaps.get(moduleId)
  if (existing) {
    await db.moduleMaps.put({ ...existing, score: Math.max(existing.score, score), page: page || existing.page })
    return
  }
  await db.moduleMaps.put({ id: moduleId, writtenAt: now, page, score, rebuilds: mapRebuildSchedule(now) })
}

export async function rebuildModuleMap(moduleId: string, index: number, score: number, now = Date.now()) {
  const m = await db.moduleMaps.get(moduleId)
  if (!m) return
  const rebuilds = m.rebuilds.map((r, i) => (i === index ? { ...r, doneAt: now, score } : r))
  await db.moduleMaps.put({ ...m, rebuilds })
}

export async function recordExam(row: Omit<ExamRow, 'id' | 'date' | 'time'>, now = Date.now()) {
  return db.exams.add({ ...row, id: newId(now), time: now, date: dayKey(now) })
}

export async function bestModuleExam(moduleId: string): Promise<number | null> {
  const rows = await db.exams.where('moduleId').equals(moduleId).filter((e) => e.kind === 'module').toArray()
  return rows.length ? Math.max(...rows.map((r) => r.score)) : null
}

export async function addNotebookPage(id: string, moduleId: string, topic: string, now = Date.now()) {
  const clean = normalizePageId(id)
  if (!clean) throw new Error('Page IDs look like A-12, B-47 or M-3.')
  await db.notebookPages.put({ id: clean, moduleId, topic: topic.trim(), date: dayKey(now) })
  return clean
}

export function normalizePageId(raw: string): string | null {
  const m = raw.trim().toUpperCase().match(/^([ABM])\s*-?\s*(\d{1,4})$/)
  return m ? `${m[1]}-${Number(m[2])}` : null
}

/** Modules finished more than a month ago feed ~20% of Quick-session items. */
export async function finishedModules(): Promise<Map<string, number>> {
  const out = new Map<string, number>()
  for (const m of await db.moduleMaps.toArray()) out.set(m.id, m.writtenAt)
  return out
}

export function lessonOrder(moduleId: string): string[] {
  const m = content.modules.get(moduleId)
  return m ? moduleLessons(m).map((l) => l.id) : []
}

export function defaultModules(): { deep: string; broad: string } {
  const live = liveModules()
  return { deep: live[0]?.id ?? 'm0', broad: live[0]?.id ?? 'm0' }
}
