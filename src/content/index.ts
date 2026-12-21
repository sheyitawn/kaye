import { z } from 'zod'
import catalogJson from '../../content/catalog.json'
import {
  Catalog,
  Module,
  lintModule,
  isScored,
  type CatalogEntry,
  type Lesson,
  type Step,
  type Card,
  type Chunk,
  type Chapter,
  type Book,
  type Unit,
} from './schema'

export * from './schema'

/** Every module file in /content/modules is picked up at build time: a new module is a new file. */
const moduleFiles = import.meta.glob('../../content/modules/*.json', { eager: true, import: 'default' }) as Record<
  string,
  unknown
>

export interface ContentError {
  file: string
  messages: string[]
}

export interface StepRef {
  step: Step
  lesson: Lesson
  unit: Unit
  module: Module
}

export interface ChunkRef {
  chunk: Chunk
  chapter: Chapter
  book: Book
  module: Module
}

export interface ContentIndex {
  catalog: Catalog
  modules: Map<string, Module>
  errors: ContentError[]
  lessons: Map<string, { lesson: Lesson; unit: Unit; module: Module; index: number }>
  steps: Map<string, StepRef>
  cards: Map<string, { card: Card; lesson: Lesson; module: Module }>
  chunks: Map<string, ChunkRef>
}

function formatZod(err: z.ZodError): string[] {
  return err.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
}

export function buildIndex(rawCatalog: unknown, rawModules: Record<string, unknown>): ContentIndex {
  const errors: ContentError[] = []
  const parsedCatalog = Catalog.safeParse(rawCatalog)
  const catalog: Catalog = parsedCatalog.success ? parsedCatalog.data : { planStart: '2027-01-04', modules: [] }
  if (!parsedCatalog.success) errors.push({ file: 'content/catalog.json', messages: formatZod(parsedCatalog.error) })

  const modules = new Map<string, Module>()
  for (const [path, raw] of Object.entries(rawModules)) {
    const file = path.replace(/^.*content\//, 'content/')
    const parsed = Module.safeParse(raw)
    if (!parsed.success) {
      errors.push({ file, messages: formatZod(parsed.error) })
      continue
    }
    const lint = lintModule(parsed.data)
    if (lint.length) {
      errors.push({ file, messages: lint })
      continue
    }
    modules.set(parsed.data.id, parsed.data)
  }

  const lessons: ContentIndex['lessons'] = new Map()
  const steps: ContentIndex['steps'] = new Map()
  const cards: ContentIndex['cards'] = new Map()
  const chunks: ContentIndex['chunks'] = new Map()
  for (const module of modules.values()) {
    let index = 0
    for (const unit of module.units) {
      for (const lesson of unit.lessons) {
        lessons.set(lesson.id, { lesson, unit, module, index: index++ })
        for (const step of lesson.steps) steps.set(step.id, { step, lesson, unit, module })
        for (const card of lesson.cards) cards.set(card.id, { card, lesson, module })
      }
    }
    for (const r of module.reading) {
      const book = module.books.find((b) => b.id === r.bookId)!
      for (const chapter of r.chapters) for (const chunk of chapter.chunks) chunks.set(chunk.id, { chunk, chapter, book, module })
    }
  }
  return { catalog, modules, errors, lessons, steps, cards, chunks }
}

export const content: ContentIndex = buildIndex(catalogJson, moduleFiles)

export function catalogEntries(): CatalogEntry[] {
  return [...content.catalog.modules].sort((a, b) => a.order - b.order)
}

/** A catalog entry counts as live only if its module file loaded and validated. */
export function isLive(id: string): boolean {
  return content.modules.get(id)?.status === 'live'
}

export function liveModules(): Module[] {
  return catalogEntries()
    .map((e) => content.modules.get(e.id))
    .filter((m): m is Module => !!m && m.status === 'live')
}

export function moduleLessons(m: Module): Lesson[] {
  return m.units.flatMap((u) => u.lessons)
}

export function moduleChunks(m: Module): ChunkRef[] {
  return [...content.chunks.values()].filter((c) => c.module.id === m.id)
}

export function scoredSteps(lesson: Lesson): Step[] {
  return lesson.steps.filter(isScored)
}

export function examPool(m: Module): string[] {
  if (m.exam.pool.length) return m.exam.pool
  return moduleLessons(m).flatMap((l) => scoredSteps(l).map((s) => s.id))
}
