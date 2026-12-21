/** How much time you have today. */
export type TimeChoice =
  | { kind: '30m' }
  | { kind: '1h' }
  | { kind: '2h' }
  | { kind: 'half' }
  | { kind: 'full' }
  | { kind: 'blocks'; blocks: number }

export const TIME_PRESETS: { choice: TimeChoice; label: string; detail: string }[] = [
  { choice: { kind: '30m' }, label: '30 min', detail: 'Review + Quick' },
  { choice: { kind: '1h' }, label: '1 hour', detail: '1 Block' },
  { choice: { kind: '2h' }, label: '2 hours', detail: '2 Blocks' },
  { choice: { kind: 'half' }, label: 'Half day', detail: '4 Blocks' },
  { choice: { kind: 'full' }, label: 'Full day', detail: '7 Blocks' },
]

export type Energy = 'fresh' | 'normal' | 'tired'
export const LISTEN_OPTIONS = [0, 15, 30, 60] as const
export type ListenMinutes = (typeof LISTEN_OPTIONS)[number]

export type PlanKind =
  | 'review'
  | 'learn'
  | 'read'
  | 'practice'
  | 'quick'
  | 'exam-weekly'
  | 'exam-monthly'
  | 'evening-recall'
  | 'close'

export interface PlanItem {
  /** Stable within a day (kind + occurrence), so swaps and skips survive a re-plan. */
  key: string
  /** 1-based Block this item sits in. */
  block: number
  kind: PlanKind
  minutes: number
  moduleId?: string
  label: string
  /** One line on why it's in the plan. */
  reason: string
  note?: string
  /** Learn item held back because today's new-card limit is reached. */
  held?: boolean
  /** The day this item rolled over from, when it was left unfinished. */
  carriedFrom?: string
  skipped?: boolean
  /** The kind before you swapped it. */
  swappedFrom?: PlanKind
  /** Minutes before you shortened it. */
  fullMinutes?: number
  /** Finished: marked by hand, or worked out from the timer, review and exams. */
  done?: boolean
}

/** An unfinished item rolled over from an earlier day. */
export interface CarriedItem {
  kind: PlanKind
  moduleId?: string
  label: string
  minutes: number
  /** YYYY-MM-DD it was planned for. */
  from: string
}

export interface PlanInput {
  choice: TimeChoice
  date: Date
  /** 0 = Sunday. */
  examDay: number
  deepModule?: string
  broadModule?: string
  /** Estimated minutes of due review (cards, Error Log re-tries, tomorrow questions). */
  reviewMinutesNeeded: number
  blockMinutes?: number
  newLimitReached?: boolean
  energy?: Energy
  /** False until some lesson is passed: there is nothing to practise yet. */
  canPractise?: boolean
  carried?: CarriedItem[]
}

export interface PlanAdjustments {
  skipped?: string[]
  swapped?: Record<string, PlanKind>
  shortened?: Record<string, number>
  done?: string[]
}

export const WEEKLY_EXAM_MINUTES = 90
export const MONTHLY_EXAM_MINUTES = 120
export const EVENING_RECALL_MINUTES = 10
export const CLOSE_MINUTES = 5
/** Minimum time on review before new lessons unlock anyway. */
export const REVIEW_GATE_MINUTES = 25
/** Kinds a Block can be swapped between. */
export const SWAPPABLE: PlanKind[] = ['learn', 'read', 'practice', 'quick']
/** Review can be shortened to these lengths, never removed. */
export const REVIEW_SHORTER = [25, 15, 10]

export const KIND_LABEL: Record<PlanKind, string> = {
  review: 'Review',
  learn: 'Learn',
  read: 'Read',
  practice: 'Practice',
  quick: 'Quick session',
  'exam-weekly': 'Weekly exam',
  'exam-monthly': 'Monthly exam',
  'evening-recall': 'Evening recall, then stop',
  close: 'Close the day',
}

const R = {
  review: (needed: number) => (needed > 0 ? `Review always comes first: about ${needed} min is due.` : 'Review always comes first, even on a light day.'),
  backlog: 'A big backlog takes more than one Block.',
  learn: 'The next lesson on your path.',
  learnBroad: 'Your broad module gets about a quarter of the day.',
  learnShortDay: 'Nothing is due, so there’s time for something new.',
  practice: 'A Practice Block after every two Learn Blocks.',
  practiceLast: 'Mixed practice to end the deep work.',
  practice2h: 'Mixed problems: interleaving once the basics are in.',
  quick: 'Mixed questions from lessons you’ve finished.',
  read: 'The next reading chunk.',
  weekly: 'It’s your weekly exam day.',
  monthly: 'First of the month: the cumulative exam.',
  recall: 'Recall the day from memory, then stop: sleep does the rest.',
  close: 'A short summary and three questions that open tomorrow’s review.',
  tired: 'You’re tired: practice instead of new material.',
  tiredNoPractice: 'You’re tired, but nothing is finished yet to practise: take it slowly.',
  fresh: 'You’re fresh: the hardest material goes first.',
  swapped: 'You swapped this in.',
}

export function choiceBlocks(choice: TimeChoice): number {
  switch (choice.kind) {
    case '30m':
      return 0.5
    case '1h':
      return 1
    case '2h':
      return 2
    case 'half':
      return 4
    case 'full':
      return 7
    case 'blocks':
      return Math.max(1, Math.min(10, Math.round(choice.blocks)))
  }
}

export function choiceLabel(choice: TimeChoice): string {
  return choice.kind === 'blocks' ? `${choice.blocks} Block${choice.blocks === 1 ? '' : 's'}` : TIME_PRESETS.find((p) => p.choice.kind === choice.kind)!.label
}

/** Rough minutes of review work: ~12 s a card, ~3 min an Error Log re-try, ~1.5 min a tomorrow question. */
export function estimateReviewMinutes(dueCards: number, dueErrors: number, dueTomorrow: number): number {
  return Math.ceil(dueCards * 0.2 + dueErrors * 3 + dueTomorrow * 1.5)
}

/** New lessons stay locked until due reviews are cleared or 25 minutes of review are done today. */
export function newLessonsUnlocked(dueReviewItems: number, reviewMinutesToday: number): boolean {
  return dueReviewItems === 0 || reviewMinutesToday >= REVIEW_GATE_MINUTES
}

type Draft = Omit<PlanItem, 'key'>

/** Gives each item a key from its kind and how many of that kind came before it. */
function withKeys(items: Draft[]): PlanItem[] {
  const seen = new Map<string, number>()
  return items.map((it) => {
    const n = (seen.get(it.kind) ?? 0) + 1
    seen.set(it.kind, n)
    return { ...it, key: `${it.kind}-${n}` }
  })
}

/**
 * The day before any check-in answers: Block 1 is always Review (a big backlog takes more
 * Blocks); the rest go ~70–75% to the deep module and the rest to the broad module; on longer
 * days a Practice Block follows every two Learn Blocks; full days end with a 10-minute evening
 * recall. Weekly exam day adds the 90-minute interleaved exam, the 1st of the month the 2-hour
 * exam. Every plan ends with Close the day.
 */
function basePlan(input: PlanInput): PlanItem[] {
  const blockMinutes = input.blockMinutes ?? 50
  const deep = input.deepModule
  const broad = input.broadModule && input.broadModule !== deep ? input.broadModule : undefined
  const weekly = input.date.getDay() === input.examDay
  const monthly = input.date.getDate() === 1
  const held = !!input.newLimitReached
  const needed = input.reviewMinutesNeeded
  const learn = (block: number, moduleId: string | undefined, minutes: number, reason: string, label = 'Learn'): Draft => ({
    block,
    kind: 'learn',
    minutes,
    moduleId,
    label,
    reason,
    ...(held ? { held, note: "Today's new-card limit is reached: practise or review instead." } : {}),
  })
  const close = (block: number): Draft => ({ block, kind: 'close', minutes: CLOSE_MINUTES, label: KIND_LABEL.close, reason: R.close })
  const items: Draft[] = []

  if (input.choice.kind === '30m') {
    if (needed > 0) {
      const r = Math.min(20, Math.max(10, needed))
      items.push({ block: 1, kind: 'review', minutes: r, label: 'Review', reason: R.review(needed) })
      items.push({ block: 1, kind: 'quick', minutes: 30 - CLOSE_MINUTES - r, label: 'Quick session', reason: R.quick })
    } else {
      items.push({ block: 1, kind: 'quick', minutes: 10, label: 'Quick session', reason: R.quick })
      items.push(learn(1, deep, 30 - CLOSE_MINUTES - 10, R.learnShortDay))
    }
    items.push(close(1))
    return withKeys(items)
  }

  if (input.choice.kind === '1h') {
    if (needed > 0) {
      const r = Math.min(25, Math.max(10, needed))
      items.push({ block: 1, kind: 'review', minutes: r, label: 'Review', reason: R.review(needed) })
      items.push(learn(1, deep, blockMinutes - r, R.learn))
    } else {
      items.push(learn(1, deep, 35, R.learnShortDay))
      items.push({ block: 1, kind: 'quick', minutes: Math.max(5, blockMinutes - 35), label: 'Quick session', reason: R.quick })
    }
    items.push(close(1))
    return withKeys(items)
  }

  if (input.choice.kind === '2h') {
    items.push({ block: 1, kind: 'review', minutes: 25, label: 'Review', reason: R.review(needed) })
    items.push({ block: 1, kind: 'practice', minutes: 25, moduleId: deep, label: 'Practice', reason: R.practice2h })
    if (weekly) {
      items.push({ block: 2, kind: 'exam-weekly', minutes: WEEKLY_EXAM_MINUTES, label: 'Weekly exam', reason: R.weekly, note: 'Replaces Learn today.' })
    } else if (monthly) {
      items.push({ block: 2, kind: 'exam-monthly', minutes: MONTHLY_EXAM_MINUTES, label: 'Monthly exam', reason: R.monthly, note: 'Replaces Learn today.' })
    } else {
      items.push(learn(2, deep, 55, R.learn))
    }
    items.push(close(2))
    return withKeys(items)
  }

  const n = choiceBlocks(input.choice)
  let block = 1
  const reviewBlocks = Math.min(Math.max(1, Math.ceil(needed / blockMinutes)), Math.max(1, n - 2))
  for (let i = 0; i < reviewBlocks; i++)
    items.push({ block: block++, kind: 'review', minutes: blockMinutes, label: i === 0 ? 'Review' : 'Review (backlog)', reason: i === 0 ? R.review(needed) : R.backlog })

  let remaining = n - reviewBlocks
  // Exams take Blocks from the end of the deep run.
  const exams: Draft[] = []
  if (monthly) exams.push({ block: 0, kind: 'exam-monthly', minutes: MONTHLY_EXAM_MINUTES, label: 'Monthly exam', reason: R.monthly, note: 'Closed-book, every finished module.' })
  if (weekly) exams.push({ block: 0, kind: 'exam-weekly', minutes: WEEKLY_EXAM_MINUTES, label: 'Weekly exam', reason: R.weekly, note: '10 interleaved problems, one teach-back, plan next week.' })
  const examBlocks = Math.min(remaining, exams.length * 2)
  remaining -= examBlocks

  const broadBlocks = broad && remaining >= 3 ? Math.max(1, Math.floor(remaining * 0.27)) : 0
  const deepBlocks = remaining - broadBlocks
  for (let i = 0; i < deepBlocks; i++) {
    const isLast = i === deepBlocks - 1
    if ((i + 1) % 3 === 0) {
      items.push({ block: block++, kind: 'practice', minutes: blockMinutes, moduleId: deep, label: 'Practice', reason: R.practice })
    } else if (isLast && deepBlocks >= 4) {
      items.push({ block: block++, kind: 'practice', minutes: blockMinutes, moduleId: deep, label: 'Practice (interleaved)', reason: R.practiceLast })
    } else {
      items.push(learn(block++, deep, blockMinutes, R.learn))
    }
  }
  for (let i = 0; i < broadBlocks; i++) items.push(learn(block++, broad, blockMinutes, R.learnBroad, 'Learn (broad)'))

  for (const e of exams) {
    if (examBlocks > 0) {
      items.push({ ...e, block })
      block += 2
    } else {
      items.push({ ...e, block: block++, note: `${e.note} Needs more time than today's plan has.` })
    }
  }

  const last = Math.max(1, block - 1)
  if (n >= 6) items.push({ block: last, kind: 'evening-recall', minutes: EVENING_RECALL_MINUTES, label: KIND_LABEL['evening-recall'], reason: R.recall })
  items.push(close(last))
  return withKeys(items)
}

const isBody = (it: PlanItem) => it.kind === 'learn' || it.kind === 'practice' || it.kind === 'read' || it.kind === 'quick'
const isExam = (k: PlanKind) => k === 'exam-weekly' || k === 'exam-monthly'

function weekdayName(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long' })
}

/**
 * Unfinished items from an earlier day go first after Review. Each takes the place of a
 * matching item (same kind and module) so the day keeps its shape; anything today has no
 * match for is added and the last Blocks of the day make room for it. Short days (under
 * 2 hours) have no room, so nothing is carried into them; on a 2-hour day only matches and
 * exams carry.
 */
function addCarried(items: PlanItem[], carried: CarriedItem[], choice: TimeChoice): PlanItem[] {
  if (!carried.length || choice.kind === '30m' || choice.kind === '1h') return items
  const out = items.map((it) => ({ ...it }))
  const reasonFor = (c: CarriedItem) => `Unfinished on ${weekdayName(c.from)}: rolled to today.`
  const matches = (it: PlanItem, c: CarriedItem) => !it.carriedFrom && it.kind === c.kind && (it.moduleId ?? '') === (c.moduleId ?? '')

  if (choice.kind === '2h') {
    for (const c of carried) {
      const match = out.find((it) => matches(it, c))
      if (match) Object.assign(match, { carriedFrom: c.from, reason: reasonFor(c) })
      else if (isExam(c.kind) && !out.some((it) => isExam(it.kind))) {
        const learnItem = out.find((it) => it.kind === 'learn' && !it.carriedFrom)
        if (learnItem) Object.assign(learnItem, { kind: c.kind, label: c.label, minutes: c.minutes, moduleId: undefined, held: undefined, note: undefined, carriedFrom: c.from, reason: reasonFor(c) })
      }
    }
    return out
  }

  const moved: PlanItem[] = []
  let extra = 0
  for (const c of carried) {
    const match = out.find((it) => matches(it, c))
    if (match) {
      out.splice(out.indexOf(match), 1)
      moved.push({ ...match, carriedFrom: c.from, reason: reasonFor(c) })
      continue
    }
    if (isExam(c.kind) && out.some((it) => it.kind === c.kind)) continue
    // Make room: drop body Blocks from the end of the day.
    const size = isExam(c.kind) ? 2 : 1
    let dropped = 0
    for (let i = out.length - 1; i >= 0 && dropped < size; i--) {
      if (isBody(out[i])) {
        out.splice(i, 1)
        dropped++
      }
    }
    if (dropped === 0) continue
    moved.push({ key: `carried-${++extra}`, block: 0, kind: c.kind, minutes: c.minutes, moduleId: c.moduleId, label: c.label, reason: reasonFor(c), carriedFrom: c.from })
  }
  const reviews = out.filter((it) => it.kind === 'review')
  return renumber([...reviews, ...moved, ...out.filter((it) => it.kind !== 'review')])
}

/** Re-assigns Block numbers in order: exams take two, closing items share the last Block. */
function renumber(items: PlanItem[]): PlanItem[] {
  let block = 1
  return items.map((it) => {
    if (it.kind === 'evening-recall' || it.kind === 'close') return { ...it, block: Math.max(1, block - 1) }
    const b = block
    block += isExam(it.kind) && it.minutes > 60 ? 2 : 1
    return { ...it, block: b }
  })
}

/**
 * Tired: the hardest new material (deep-module lessons) becomes practice.
 * Fresh: deep-module lessons move to the front, straight after Review.
 */
function applyEnergy(items: PlanItem[], input: PlanInput): PlanItem[] {
  const energy = input.energy ?? 'normal'
  const deep = input.deepModule
  const isDeepLearn = (it: PlanItem) => it.kind === 'learn' && (it.moduleId ?? deep) === deep
  if (energy === 'tired') {
    if (input.canPractise === false) return items.map((it) => (isDeepLearn(it) ? { ...it, reason: R.tiredNoPractice } : it))
    return items.map((it) =>
      isDeepLearn(it) ? { ...it, kind: 'practice', label: 'Practice', moduleId: deep, held: undefined, note: undefined, reason: R.tired } : it,
    )
  }
  if (energy !== 'fresh') return items

  const kind = input.choice.kind
  if (kind === '30m' || kind === '1h') {
    // Within one Block: Review stays first, lessons come next.
    const rank = (it: PlanItem) => (it.kind === 'review' ? 0 : isDeepLearn(it) ? 1 : it.kind === 'close' ? 3 : 2)
    const sorted = [...items].sort((a, b) => rank(a) - rank(b))
    return sorted.map((it, i) => (isDeepLearn(it) && items[i] !== it ? { ...it, reason: R.fresh } : it))
  }
  if (kind === '2h') {
    const learnItem = items.find(isDeepLearn)
    const practice = items.find((it) => it.kind === 'practice' && it.block === 1)
    if (!learnItem || !practice || learnItem.minutes < 50) return items
    // Review 25 + Learn 25, then Learn 30 + Practice 25: same minutes, hardest first.
    const first = learnItem.minutes - 30
    const reason = learnItem.carriedFrom ? learnItem.reason : R.fresh
    return items.flatMap((it): PlanItem[] => {
      if (it === practice) return [{ ...learnItem, block: 1, minutes: first, reason }]
      if (it === learnItem) return [{ ...learnItem, key: `${learnItem.key}-b`, block: 2, minutes: 30, label: 'Learn (continued)', reason }, { ...practice, block: 2 }]
      return [it]
    })
  }
  // Block-based days: stable-sort the body Blocks (deep lessons, practice, broad) and renumber.
  const bodyIdx = items.map((it, i) => (isBody(it) && !it.carriedFrom ? i : -1)).filter((i) => i >= 0)
  const body = bodyIdx.map((i) => items[i])
  const rank = (it: PlanItem) => (isDeepLearn(it) ? 0 : it.kind === 'learn' ? 2 : 1)
  const sorted = [...body].sort((a, b) => rank(a) - rank(b))
  const out = [...items]
  bodyIdx.forEach((idx, j) => {
    const it = sorted[j]
    out[idx] = { ...it, block: items[idx].block, reason: isDeepLearn(it) && it !== body[j] ? R.fresh : it.reason }
  })
  return out
}

/** The recommended plan for the day: base routine, then carried-over items, then energy. */
export function buildDayPlan(input: PlanInput): PlanItem[] {
  return applyEnergy(addCarried(basePlan(input), input.carried ?? [], input.choice), input)
}

/** Your swaps, skips and shortened reviews. Review can be shortened, never skipped. */
export function adjustPlan(items: PlanItem[], adj: PlanAdjustments): PlanItem[] {
  const skipped = new Set(adj.skipped ?? [])
  const done = new Set(adj.done ?? [])
  return items.map((it) => {
    let out = it
    const swap = adj.swapped?.[it.key]
    if (swap && swap !== it.kind && SWAPPABLE.includes(it.kind) && SWAPPABLE.includes(swap))
      out = { ...out, kind: swap, label: KIND_LABEL[swap], swappedFrom: it.kind, reason: R.swapped, held: undefined, note: undefined }
    const short = adj.shortened?.[it.key]
    if (it.kind === 'review' && short && short < it.minutes) out = { ...out, minutes: short, fullMinutes: it.minutes }
    if (it.kind !== 'review' && skipped.has(it.key)) out = { ...out, skipped: true }
    if (done.has(it.key)) out = { ...out, done: true }
    return out
  })
}

/** Shorter lengths a review item can take. */
export function shorterReviewOptions(minutes: number): number[] {
  return REVIEW_SHORTER.filter((m) => m < minutes)
}

/** "I only have 20 minutes now": review shortened (never removed), then something light. */
export function buildShortPlan(input: Pick<PlanInput, 'reviewMinutesNeeded' | 'deepModule' | 'energy' | 'canPractise'>, minutes = 20): PlanItem[] {
  const deep = input.deepModule
  const practise = input.canPractise !== false
  const items: Draft[] = []
  if (input.reviewMinutesNeeded > 0) {
    const r = Math.min(10, minutes)
    items.push({ block: 1, kind: 'review', minutes: r, label: 'Review', reason: 'Review comes first, shortened to fit.' })
    if (practise) items.push({ block: 1, kind: 'quick', minutes: minutes - r, label: 'Quick session', reason: R.quick })
    else items.push({ block: 1, kind: 'learn', minutes: minutes - r, moduleId: deep, label: 'Learn', reason: 'One short lesson on your path.' })
  } else if (input.energy === 'tired' && practise) {
    items.push({ block: 1, kind: 'quick', minutes, label: 'Quick session', reason: R.tired })
  } else if (practise) {
    items.push({ block: 1, kind: 'learn', minutes: 10, moduleId: deep, label: 'Learn', reason: 'One short lesson on your path.' })
    items.push({ block: 1, kind: 'quick', minutes: minutes - 10, label: 'Quick session', reason: R.quick })
  } else {
    items.push({ block: 1, kind: 'learn', minutes, moduleId: deep, label: 'Learn', reason: 'One short lesson on your path.' })
  }
  return withKeys(items).map((it) => ({ ...it, key: `short-${it.key}` }))
}

/**
 * What a day left unfinished, to roll into the next one. Lessons, reading and practice count
 * as done by Block (from the timer or the minutes you logged); exams count as done when one
 * was recorded that day. Review is rebuilt fresh each day, so it never rolls.
 */
export function unfinishedItems(plan: Pick<PlanItem, 'kind' | 'block' | 'minutes' | 'moduleId' | 'label' | 'skipped' | 'done'>[], blocksDone: number, examsDone: Set<PlanKind>, from: string): CarriedItem[] {
  const out: CarriedItem[] = []
  for (const it of plan) {
    if (it.skipped || it.done) continue
    if (isExam(it.kind)) {
      if (!examsDone.has(it.kind)) out.push({ kind: it.kind, label: KIND_LABEL[it.kind], minutes: it.minutes, from })
    } else if ((it.kind === 'learn' || it.kind === 'read' || it.kind === 'practice') && it.block > blocksDone) {
      out.push({ kind: it.kind, moduleId: it.moduleId, label: it.label.replace(/ \(continued\)$/, ''), minutes: it.minutes, from })
    }
  }
  return out
}

/** Blocks finished on a day: the timer's count, or the minutes logged if you didn't use it. */
export function blocksDoneFrom(timerBlocks: number, minutesLogged: number, blockMinutes: number): number {
  return Math.max(timerBlocks, Math.floor(minutesLogged / (blockMinutes * 0.8)))
}

export function planMinutes(items: PlanItem[]): number {
  return items.filter((i) => !i.skipped).reduce((s, i) => s + i.minutes, 0)
}
