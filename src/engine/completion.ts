import { addDays, addMonths, startOfDay } from './dates'

export const MAP_REBUILDS = [
  { label: '+1 week', at: (t: number) => addDays(t, 7) },
  { label: '+1 month', at: (t: number) => addMonths(t, 1) },
  { label: '+3 months', at: (t: number) => addMonths(t, 3) },
  { label: '+6 months', at: (t: number) => addMonths(t, 6) },
]

export interface MapRebuild {
  label: string
  due: number
  doneAt: number | null
  score: number | null
}

export function mapRebuildSchedule(writtenAt: number): MapRebuild[] {
  return MAP_REBUILDS.map((r) => ({ label: r.label, due: startOfDay(r.at(writtenAt)), doneAt: null, score: null }))
}

export interface CompletionInput {
  /** Units still being written. */
  unitsComing: number
  lessonsPassed: number
  lessonsTotal: number
  chunksDone: number
  chunksTotal: number
  examBest: number | null
  passMark: number
  mapWritten: boolean
}

/** Complete = every unit out + all lessons passed + reading chunks done + module exam ≥ pass mark + Module Map written. */
export function moduleCompletion(s: CompletionInput): { complete: boolean; missing: string[]; parts: { label: string; done: boolean; detail: string }[] } {
  const parts = [
    ...(s.unitsComing > 0 ? [{ label: 'Every unit out', done: false, detail: `${s.unitsComing} coming` }] : []),
    { label: 'Lessons passed', done: s.lessonsPassed >= s.lessonsTotal, detail: `${s.lessonsPassed}/${s.lessonsTotal}` },
    { label: 'Reading chunks done', done: s.chunksDone >= s.chunksTotal, detail: `${s.chunksDone}/${s.chunksTotal}` },
    {
      label: `Module exam ≥ ${Math.round(s.passMark * 100)}%`,
      done: s.examBest !== null && s.examBest >= s.passMark,
      detail: s.examBest === null ? 'not taken' : `best ${Math.round(s.examBest * 100)}%`,
    },
    { label: 'Module Map written', done: s.mapWritten, detail: s.mapWritten ? 'written' : 'not yet' },
  ]
  const missing = parts.filter((p) => !p.done).map((p) => p.label)
  return { complete: missing.length === 0, missing, parts }
}
