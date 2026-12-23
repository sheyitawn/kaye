import { db, type ModuleMapRow, type ReadingRow } from './db'
import { bestModuleExam } from './actions'
import { moduleChunks, moduleLessons, type Module } from '../content'
import { moduleCompletion } from '../engine/completion'
import type { LessonProgress } from '../engine/lessons'

export interface ModuleStatus {
  progress: Map<string, LessonProgress>
  reading: Map<string, ReadingRow>
  examBest: number | null
  map: ModuleMapRow | undefined
  /** Capstones done so far, with the best score of each. */
  capstones: Map<string, number>
  completion: ReturnType<typeof moduleCompletion>
  lessonsPassed: number
  lessonsTotal: number
  chunksDone: number
  chunksTotal: number
}

export async function moduleStatus(m: Module): Promise<ModuleStatus> {
  const lessons = moduleLessons(m)
  const chunks = moduleChunks(m)
  const [progress, reading, examBest, map, exams] = await Promise.all([
    db.lessonProgress.where('moduleId').equals(m.id).toArray(),
    db.readingProgress.where('moduleId').equals(m.id).toArray(),
    bestModuleExam(m.id),
    db.moduleMaps.get(m.id),
    db.exams.where('moduleId').equals(m.id).toArray(),
  ])
  const capstones = new Map<string, number>()
  for (const e of exams) if (m.capstone.some((c) => c.id === e.note)) capstones.set(e.note!, Math.max(capstones.get(e.note!) ?? 0, e.score))
  const ids = new Set(lessons.map((l) => l.id))
  const lessonsPassed = progress.filter((p) => p.passed && ids.has(p.id)).length
  const chunkIds = new Set(chunks.map((c) => c.chunk.id))
  const chunksDone = reading.filter((r) => r.status === 'done' && chunkIds.has(r.id)).length
  return {
    progress: new Map(progress.map((p) => [p.id, p])),
    reading: new Map(reading.map((r) => [r.id, r])),
    examBest,
    map,
    capstones,
    lessonsPassed,
    lessonsTotal: lessons.length,
    chunksDone,
    chunksTotal: chunks.length,
    completion: moduleCompletion({
      unitsComing: m.coming.length,
      lessonsPassed,
      lessonsTotal: lessons.length,
      chunksDone,
      chunksTotal: chunks.length,
      examBest,
      passMark: m.exam.passMark,
      mapWritten: !!map,
    }),
  }
}
