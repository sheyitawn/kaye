import { z } from 'zod'
import { Id } from './schema'

export const EPISODE_TYPES = ['primer', 'why', 'origin', 'debate', 'case', 'recap'] as const
export type EpisodeType = (typeof EPISODE_TYPES)[number]
export const EPISODE_LABEL: Record<EpisodeType, string> = {
  primer: 'Primer',
  why: 'Why it matters',
  origin: 'Origin story',
  debate: 'Debate',
  case: 'Case study',
  recap: 'Recap',
}

/** One turn in the conversation. `time` is where it starts in the recording, in seconds. */
export const Line = z.object({ speaker: z.enum(['HOST', 'EXPERT']), text: z.string().min(1), time: z.number().min(0).optional() })
export type Line = z.infer<typeof Line>

export const Episode = z.object({
  id: Id,
  moduleId: Id,
  /** The unit it goes with, if it covers one. */
  unitId: Id.optional(),
  type: z.enum(EPISODE_TYPES),
  title: z.string(),
  minutes: z.number().int().min(1).max(60),
  status: z.enum(['draft', 'live']),
  /** Something to think about before pressing play. */
  preQuestion: z.string(),
  chapters: z.array(z.object({ title: z.string(), startLine: z.number().int().min(0) })).min(1),
  transcript: z.array(Line).min(2),
  takeaways: z.array(z.string()).length(3),
  showNotes: z.string().optional(),
  sources: z.array(z.object({ title: z.string(), url: z.url().optional() })).min(1),
  /** The recording, relative to the app. Without one, the device's own voices read the transcript. */
  audioUrl: z.string().optional(),
  /** How long the recording is. */
  seconds: z.number().positive().optional(),
  /** Notes for whoever checks the draft. Not shown in the app. */
  reviewNotes: z.array(z.string()).default([]),
})
export type Episode = z.infer<typeof Episode>

/** Spoken English, roughly. */
export const WORDS_PER_MINUTE = 150
export const wordCount = (s: string) => s.match(/[\p{L}\p{N}’'-]+/gu)?.length ?? 0

/** What zod can't check by itself. */
export function lintEpisode(e: Episode): string[] {
  const out: string[] = []
  if (!e.id.startsWith(`${e.moduleId}-ep-`)) out.push(`Episode ${e.id} should start with ${e.moduleId}-ep-`)
  if (e.unitId && !e.unitId.startsWith(`${e.moduleId}-`)) out.push(`Episode ${e.id}: unit ${e.unitId} is in another module`)
  if (e.chapters[0].startLine !== 0) out.push(`Episode ${e.id}: the first chapter must start at line 0`)
  e.chapters.forEach((c, i) => {
    if (c.startLine >= e.transcript.length || (i && c.startLine <= e.chapters[i - 1].startLine)) out.push(`Episode ${e.id}: chapter "${c.title}" starts in the wrong place`)
  })
  const timed = e.transcript.filter((l) => l.time !== undefined).length
  if (e.audioUrl && timed !== e.transcript.length) out.push(`Episode ${e.id} has a recording, so every line needs a time`)
  if (e.audioUrl && !(e.seconds && e.seconds > (e.transcript.at(-1)!.time ?? 0))) out.push(`Episode ${e.id} has a recording, so it needs its length in seconds`)
  if (e.transcript.some((l, i) => i > 0 && l.time !== undefined && l.time < (e.transcript[i - 1].time ?? 0))) out.push(`Episode ${e.id}: line times go backwards`)
  return out
}

/** Checks one episode file. A bad episode is left out and named; the others still load. */
export function readEpisodes(raw: unknown, file = 'episodes'): { episodes: Episode[]; errors: string[] } {
  if (!Array.isArray(raw)) return { episodes: [], errors: [`${file} should be a list of episodes`] }
  const episodes: Episode[] = []
  const errors: string[] = []
  raw.forEach((r, i) => {
    const p = Episode.safeParse(r)
    const problems = p.success ? lintEpisode(p.data) : p.error.issues.map((x) => `Episode ${(r as { id?: string })?.id ?? i + 1}: ${x.path.join('.')}: ${x.message}`)
    if (p.success && episodes.some((e) => e.id === p.data.id)) problems.push(`Duplicate episode ${p.data.id}`)
    if (problems.length) errors.push(...problems)
    else if (p.success) episodes.push(p.data)
  })
  return { episodes, errors }
}

/** Transcripts are long, so they stay out of the main download and load when Listen is first needed. */
const files = import.meta.glob('../../content/episodes/*.json', { import: 'default' }) as Record<string, () => Promise<unknown>>
let loading: Promise<{ episodes: Episode[]; errors: string[] }> | undefined

export function loadEpisodes(): Promise<{ episodes: Episode[]; errors: string[] }> {
  loading ??= Promise.all(Object.entries(files).map(async ([path, get]) => readEpisodes(await get(), path.replace(/^.*\//, '')))).then((all) => ({
    episodes: all.flatMap((a) => a.episodes),
    errors: all.flatMap((a) => a.errors),
  }))
  // Offline before the first visit: try again next time.
  loading.catch(() => (loading = undefined))
  return loading
}
