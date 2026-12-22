import { z } from 'zod'
import catalogJson from '../../content/catalog.json'
import {
  Catalog,
  Module,
  ModulePart,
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

/**
 * Big modules are kept in pieces, content/modules/<id>/: module.json (everything but the units) and one
 * file per unit. Each is a separate download, so opening the app doesn't wait for all of them.
 */
const partFiles = import.meta.glob('../../content/modules/*/*.json', { import: 'default' }) as Record<string, () => Promise<unknown>>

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
  const parsedCatalog = Catalog.safeParse(rawCatalog)
  const catalog: Catalog = parsedCatalog.success ? parsedCatalog.data : { planStart: '2027-01-04', modules: [] }
  const index: ContentIndex = { catalog, modules: new Map(), errors: [], lessons: new Map(), steps: new Map(), cards: new Map(), chunks: new Map() }
  if (!parsedCatalog.success) index.errors.push({ file: 'content/catalog.json', messages: formatZod(parsedCatalog.error) })
  for (const [path, raw] of Object.entries(rawModules)) addModule(index, path.replace(/^.*content\//, 'content/'), raw)
  return index
}

/** Checks one module and adds it to the index, or records why it was refused. */
export function addModule(index: ContentIndex, file: string, raw: unknown): boolean {
  const refuse = (messages: string[]) => {
    index.errors.push({ file, messages })
    return false
  }
  const parsed = Module.safeParse(raw)
  if (!parsed.success) return refuse(formatZod(parsed.error))
  const module = parsed.data
  const lint = lintModule(module)
  if (lint.length) return refuse(lint)
  index.modules.set(module.id, module)
  let n = 0
  for (const unit of module.units) {
    for (const lesson of unit.lessons) {
      index.lessons.set(lesson.id, { lesson, unit, module, index: n++ })
      for (const step of lesson.steps) index.steps.set(step.id, { step, lesson, unit, module })
      for (const card of lesson.cards) index.cards.set(card.id, { card, lesson, module })
    }
  }
  for (const r of module.reading) {
    const book = module.books.find((b) => b.id === r.bookId)!
    for (const chapter of r.chapters) for (const chunk of chapter.chunks) index.chunks.set(chunk.id, { chunk, chapter, book, module })
  }
  return true
}

/** Puts a module's pieces together, units in number order. Throws with a readable message if a piece is wrong. */
export function joinModule(files: Record<string, unknown>): unknown {
  const names = Object.keys(files).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  const head = names.find((n) => n.endsWith('/module.json'))
  if (!head) throw new Error('module.json is missing')
  const parts = names
    .filter((n) => n !== head)
    .map((n) => {
      const p = ModulePart.safeParse(files[n])
      if (!p.success) throw new Error(`${n.replace(/^.*\//, '')}: ${formatZod(p.error).slice(0, 5).join('; ')}`)
      return p.data
    })
  // A chapter read across two units keeps one entry, with the chunks of both.
  const reading: Module['reading'] = []
  for (const r of parts.flatMap((p) => p.reading)) {
    const book = reading.find((x) => x.bookId === r.bookId)
    if (!book) {
      reading.push({ ...r, chapters: [...r.chapters] })
      continue
    }
    for (const c of r.chapters) {
      const at = book.chapters.findIndex((x) => x.id === c.id)
      if (at < 0) book.chapters.push(c)
      else book.chapters[at] = { ...book.chapters[at], chunks: [...book.chapters[at].chunks, ...c.chunks] }
    }
  }
  return { ...(files[head] as object), units: parts.map((p) => p.unit), reading, problems: parts.flatMap((p) => p.problems) }
}

export const content: ContentIndex = buildIndex(catalogJson, moduleFiles)

const fetched = new Set<string>()

/** Fetches the modules kept in pieces: live ones always, drafts only when asked for. True if any were added. */
export async function loadModules(drafts: boolean): Promise<boolean> {
  const ids = new Set(Object.keys(partFiles).map((p) => p.split('/').at(-2)!))
  const wanted = content.catalog.modules.filter((m) => ids.has(m.id) && !fetched.has(m.id) && (drafts || m.status === 'live'))
  const added = await Promise.all(
    wanted.map(async ({ id }) => {
      const file = `content/modules/${id}`
      fetched.add(id)
      content.errors = content.errors.filter((e) => e.file !== file)
      try {
        const paths = Object.keys(partFiles).filter((p) => p.split('/').at(-2) === id)
        const raws = await Promise.all(paths.map((p) => partFiles[p]()))
        return addModule(content, file, joinModule(Object.fromEntries(paths.map((p, i) => [p, raws[i]]))))
      } catch (e) {
        // Not downloaded yet and no connection: the next start tries again.
        fetched.delete(id)
        content.errors.push({ file, messages: [e instanceof Error ? e.message : String(e)] })
        return false
      }
    }),
  )
  return added.some(Boolean)
}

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
