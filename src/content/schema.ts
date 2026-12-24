import { z } from 'zod'
import { regionNames } from '../engine/regions'

/** Lower-case IDs with dashes. IDs never change once published: progress is keyed by them. */
export const Id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'IDs use lower-case letters, digits and dashes')

export const WIDGETS = [
  'forgetting-curve',
  'bars',
  'flow',
  'cornell-page',
  'interval-preview',
  'block-day',
  // Phase 2+: content may name them, the player shows a placeholder until they are built.
  'plot',
  'block-diagram',
  'gaussian-update',
  'vessel-frame',
  'drive',
  'hull',
  'stow',
  'wheel',
  'convolve',
  'mixer',
  'portrait',
  'poles',
  'arrows',
  'grid',
  'multiply',
  'space',
  'system',
  'eliminate',
  'minors',
  'four',
  'inout',
  'network',
  'bent',
  'ask',
  'fix',
  'fan',
  'dial',
  'swing',
  'helm',
  'voyage',
  'comb',
  'swarm',
  'vote',
  'tags',
  'spin',
  'overlay',
  'relax',
  'pattern',
  'dock',
  'kicks',
  'loads',
  'crosses',
  'stand',
  'ghost',
  'parts',
  'lane',
  'wobble',
  'causes',
  'scan',
  'stamp',
  'ring',
  'gates',
  'stories',
  'harbour',
  'gridmap',
  'hatch',
  'posts',
  'slam',
  'web',
  'policy',
  'coast',
  'places',
  'follow',
  'circle',
  'slant',
  'aim',
  'drift',
  'curves',
  'chase',
  'share',
  'crests',
  'meet',
  'sector',
  'navlights',
  'horn',
  'cone',
  'fanout',
  'trials',
  'conn',
  'verdict',
  'cuts',
  'cutoff',
  'mixups',
  'softmax',
  'folds',
  'piles',
  'descent',
  'price',
  'huddle',
  'islands',
  'unroll',
  'tint',
  'bandit',
  'neuron',
  'nudge',
  'hinges',
  'blame',
  'playground',
  'race',
  'dropout',
  'kernel',
  'pool',
  'layers',
  'sight',
  'boxes',
  'nms',
  'ranked',
  'cells',
  'far',
  'look',
  'badge',
  'mask',
  'augment',
  'attend',
  'noise',
  'squeeze',
  'learner',
  'shapes',
  'spotted',
  'modes',
  'programs',
  'qos',
  'watchdog',
  'meal',
  'packet',
  'hunt',
  'needs',
  'heap',
  'claim',
  'lurker',
  'allot',
  'people',
  'shuffle',
  'shelf',
  'forest',
  'gut',
  'wall',
  'orders',
  'culprit',
  'unfold',
  'starch',
  'snip',
  'pancreas',
  'granule',
  'acid',
  'ladder',
  'boat',
  'panel',
  'fold',
  'cleave',
  'barrel',
  'tape',
  'works',
  'roads',
  'rota',
  'day',
  'tank',
  'plan',
  'bath',
  'seas',
  'cuff',
  'jug',
  'tote',
  'switches',
  'sockets',
  'pot',
  'struts',
  'faulttree',
  'risk',
  'envelope',
  'stopper',
  'narrow',
  'logbook',
  'drill',
  'guardian',
  'gaze',
  'pilot',
  'schedule',
  'blocks',
  'springs',
  'toss',
  'suspects',
  'fleet',
  'clues',
  'rounds',
  'seabed',
  'ping',
  'bits',
  'lost',
  'gate',
  'banana',
  'beacons',
  'ribbon',
  'mould',
  'bode',
  'nyquist',
  'locus',
  'expo',
  'route',
  'sweep',
  'bump',
  'track',
  'yourcall',
  'hall',
  'bells',
  'cycle',
  'state',
  'meld',
  'refit',
  'bend',
  'stacks',
  'settle',
  'rain',
  'sums',
  'stake',
  'cover',
  'wander',
  'pages',
  'metro',
  'trace',
  'cargo',
  'gibbs',
  'streams',
  'field',
  'cloud',
  'quads',
  'carpet',
  'learn',
  'smear',
  'stretch',
  'columns',
  'density',
  'histogram',
  'through',
  'arrivals',
  'centres',
  'likely',
  'estimate',
  'addup',
  'stack',
  'dist',
  'sample',
  'balance',
  'carry',
  'squares',
  'joint',
  'pebbles',
  'crowd',
  'tree',
  'mosaic',
  'belief',
  'choose',
  'pascal',
  'rooms',
  'doors',
  'tries',
  'tally',
  'slope',
  'area',
  'near',
  'hill',
  'slices',
  'patch',
  'venn',
  'rule',
  'eigen',
  'orbit',
  'complex',
  'chain',
  'energy',
  'svd',
  'pixels',
  'fit',
  'shadow',
  'fuse',
  'gram',
  'axes',
  'overlap',
  'corners',
  'causal-loop',
] as const
export type WidgetName = (typeof WIDGETS)[number]

export const Diagram = z.object({
  widget: z.enum(WIDGETS),
  params: z.record(z.string(), z.unknown()).default({}),
  caption: z.string().optional(),
})
export type Diagram = z.infer<typeof Diagram>

const base = {
  id: Id,
  /** Book, chapter, page or paper the step rests on. */
  source: z.string().optional(),
}
const scoredBase = {
  ...base,
  /** Why the answer is right and why the tempting wrong answer is wrong. */
  explanation: z.string().min(1),
}

export const PretestStep = z.object({
  ...base,
  type: z.literal('pretest'),
  prompt: z.string(),
  options: z.array(z.string()).min(2),
  answer: z.number().int().min(0),
  explanation: z.string().optional(),
})
export const ConceptStep = z.object({
  ...base,
  type: z.literal('concept'),
  title: z.string().optional(),
  body: z.string(),
  example: z.string().optional(),
  diagram: Diagram.optional(),
})
export const McqStep = z.object({
  ...scoredBase,
  type: z.literal('mcq'),
  prompt: z.string(),
  options: z.array(z.string()).min(2),
  answer: z.number().int().min(0),
})
export const MultiStep = z.object({
  ...scoredBase,
  type: z.literal('multi'),
  prompt: z.string(),
  options: z.array(z.string()).min(2),
  answers: z.array(z.number().int().min(0)).min(1),
})
export const ClozeStep = z.object({
  ...scoredBase,
  type: z.literal('cloze'),
  /** Sentence with one or more blanks written as ___ */
  text: z.string().includes('___'),
  /** One list of accepted answers per blank, in order. With `pick`: the words to choose from, the right one first. */
  blanks: z.array(z.array(z.string()).min(1)).min(1),
  pick: z.boolean().optional(),
})
export const TypedStep = z.object({
  ...scoredBase,
  type: z.literal('typed'),
  prompt: z.string(),
  accept: z.array(z.string()).default([]),
  /**
   * If given, an answer that contains every keyword group is accepted. A group lists
   * alternatives separated by |, e.g. "increase|rise|more". Matching is typo-tolerant.
   */
  keywords: z.array(z.string()).optional(),
  /** A number to work out: any answer within `tolerance` of `value` is right. The unit is shown, not typed. */
  number: z.object({ value: z.number(), tolerance: z.number().min(0), unit: z.string().optional() }).optional(),
  modelAnswer: z.string().optional(),
})
export const OrderStep = z.object({
  ...scoredBase,
  type: z.literal('order'),
  prompt: z.string(),
  /** Items in the correct order; the player shuffles them. */
  items: z.array(z.string()).min(2),
})
export const MatchStep = z.object({
  ...scoredBase,
  type: z.literal('match'),
  prompt: z.string(),
  pairs: z.array(z.tuple([z.string(), z.string()])).min(2),
})
export const SortStep = z.object({
  ...scoredBase,
  type: z.literal('sort'),
  prompt: z.string(),
  categories: z.array(z.string()).min(2),
  items: z.array(z.object({ text: z.string(), category: z.number().int().min(0) })).min(2),
})
export const RecallStep = z.object({
  ...base,
  type: z.literal('recall'),
  prompt: z.string(),
  keyPoints: z.array(z.string()).min(1),
  /** Notebook page to write on, e.g. A-1. */
  page: z.string().optional(),
})
export const NotebookStep = z.object({
  ...base,
  type: z.literal('notebook'),
  prompt: z.string(),
  page: z.string().optional(),
  modelAnswer: z.string(),
  keyPoints: z.array(z.string()).optional(),
})
export const PredictStep = z.object({
  ...scoredBase,
  type: z.literal('predict'),
  prompt: z.string(),
  options: z.array(z.string()).min(2),
  answer: z.number().int().min(0),
  diagram: Diagram,
  /** What to do with the diagram once the prediction is in. */
  check: z.string(),
})
export const LabelStep = z.object({
  ...scoredBase,
  type: z.literal('label'),
  prompt: z.string(),
  diagram: Diagram,
  /** One question per region to find; answer is the region id the widget exposes. */
  targets: z.array(z.object({ ask: z.string(), region: z.string() })).min(1),
})

export const Step = z.discriminatedUnion('type', [
  PretestStep,
  ConceptStep,
  McqStep,
  MultiStep,
  ClozeStep,
  TypedStep,
  OrderStep,
  MatchStep,
  SortStep,
  RecallStep,
  NotebookStep,
  PredictStep,
  LabelStep,
])
export type Step = z.infer<typeof Step>
export type StepType = Step['type']
export type ScoredStep = Extract<Step, { explanation: string }>

/** Step types the app checks automatically and counts towards accuracy. */
export const SCORED_TYPES = ['mcq', 'multi', 'cloze', 'typed', 'order', 'match', 'sort', 'predict', 'label'] as const
/** Step types the learner marks against a checklist or a model answer. */
export const SELF_MARKED_TYPES = ['recall', 'notebook'] as const

export function isScored(step: Step): step is Extract<Step, { type: (typeof SCORED_TYPES)[number] }> {
  return (SCORED_TYPES as readonly string[]).includes(step.type)
}

export const Card = z.object({
  id: Id,
  kind: z.enum(['why', 'how', 'what', 'when', 'derive']),
  front: z.string(),
  back: z.string(),
  source: z.string().optional(),
})
export type Card = z.infer<typeof Card>

export const Lesson = z.object({
  id: Id,
  title: z.string(),
  minutes: z.number().int().min(1).max(30),
  summary: z.string().optional(),
  /** Paper task for this lesson, with the page ID to use. */
  notebookTask: z.object({ page: z.string(), prompt: z.string() }).optional(),
  steps: z.array(Step).min(1),
  cards: z.array(Card).default([]),
})
export type Lesson = z.infer<typeof Lesson>

export const Unit = z.object({ id: Id, title: z.string(), lessons: z.array(Lesson).min(1) })
export type Unit = z.infer<typeof Unit>

export const ReadLevel = z.enum(['F', 'S', 'K'])
export type ReadLevel = z.infer<typeof ReadLevel>

export const Book = z.object({
  id: Id,
  title: z.string(),
  authors: z.string(),
  year: z.number().int().optional(),
  role: z.enum(['spine', 'support', 'reference']),
  read: ReadLevel,
  hours: z.number().optional(),
  notes: z.string().optional(),
})
export type Book = z.infer<typeof Book>

export const Chunk = z.object({
  id: Id,
  title: z.string().optional(),
  /** Page range, filled in once the book is uploaded. Online books have sections instead: "sections 1 to 7". */
  pages: z.string().default(''),
  preQuestions: z.array(z.string()).min(1),
  cueQuestions: z.array(z.string()).min(1),
  recallKeyPoints: z.array(z.string()).min(1),
})
export type Chunk = z.infer<typeof Chunk>

export const Chapter = z.object({
  id: Id,
  title: z.string(),
  read: ReadLevel,
  /** Where the chapter can be read free of charge, if its publisher put it online. */
  url: z.url().optional(),
  chunks: z.array(Chunk).default([]),
})
export type Chapter = z.infer<typeof Chapter>

export const Reading = z.object({ bookId: Id, chapters: z.array(Chapter).min(1) })
export type Reading = z.infer<typeof Reading>

export const Problem = z.object({
  id: Id,
  type: z.literal('notebook'),
  prompt: z.string(),
  solution: z.string(),
  /** The unit it belongs to, for modules kept in pieces. */
  unitId: Id.optional(),
  tags: z.array(z.string()).default([]),
})
export type Problem = z.infer<typeof Problem>

export const ModuleKind = z.enum(['foundation', 'deep', 'broad'])
export type ModuleKind = z.infer<typeof ModuleKind>

export const Module = z.object({
  id: Id,
  title: z.string(),
  kind: ModuleKind,
  summary: z.string(),
  hours: z.object({ core: z.number(), full: z.number() }),
  books: z.array(Book).default([]),
  units: z.array(Unit).min(1),
  /** Units still being written, by title. The module can't be finished until there are none. */
  coming: z.array(z.string()).default([]),
  reading: z.array(Reading).default([]),
  problems: z.array(Problem).default([]),
  moduleMap: z.object({ prompt: z.string().optional(), keyPoints: z.array(z.string()).min(1) }),
  exam: z.object({
    passMark: z.number().min(0).max(1),
    draw: z.number().int().min(1),
    /** What to have ready, shown before the exam starts. */
    note: z.string().optional(),
    /** Step IDs to draw from; if empty, every scored step in the module. */
    pool: z.array(Id).default([]),
  }),
  /** With key points it's a project: do it on paper and in code, then check it against them and the worked answer. */
  capstone: z.array(z.object({ id: Id, title: z.string(), prompt: z.string(), page: z.string().optional(), solution: z.string().optional(), keyPoints: z.array(z.string()).optional() })).default([]),
})
export type Module = z.infer<typeof Module>

/** One unit of a module kept in pieces (content/modules/<id>/): the unit, and the reading and problems that go with it. */
export const ModulePart = z.object({ unit: Unit, reading: z.array(Reading).default([]), problems: z.array(Problem).default([]) })
export type ModulePart = z.infer<typeof ModulePart>

export const CatalogBook = z.object({
  title: z.string(),
  authors: z.string().optional(),
  read: ReadLevel.optional(),
  core: z.boolean().default(false),
})
export type CatalogBook = z.infer<typeof CatalogBook>

export const CatalogEntry = z.object({
  id: Id,
  order: z.number().int().min(0),
  title: z.string(),
  kind: ModuleKind,
  description: z.string(),
  hours: z.object({ core: z.number(), full: z.number() }),
  status: z.enum(['live', 'coming-soon']),
  /** 2027 plan: first and last week. */
  weeks: z.tuple([z.number().int(), z.number().int()]).optional(),
  books: z.array(CatalogBook).default([]),
  project: z.string().optional(),
})
export type CatalogEntry = z.infer<typeof CatalogEntry>

export const Catalog = z.object({
  /** Monday of week 1 of the plan, YYYY-MM-DD. */
  planStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  modules: z.array(CatalogEntry).min(1),
})
export type Catalog = z.infer<typeof Catalog>

/**
 * Checks that zod cannot express on its own: unique IDs, answers within range,
 * and the lesson recipe (pretest first, recall last, at least three scored steps).
 */
export function lintModule(m: Module): string[] {
  const problems: string[] = []
  const seen = new Set<string>()
  const claim = (id: string, where: string) => {
    if (seen.has(id)) problems.push(`Duplicate ID ${id} (${where})`)
    seen.add(id)
  }
  for (const u of m.units) {
    claim(u.id, 'unit')
    if (!u.id.startsWith(`${m.id}-`)) problems.push(`Unit ${u.id} should start with ${m.id}-`)
    for (const l of u.lessons) {
      claim(l.id, 'lesson')
      if (!l.id.startsWith(`${u.id}-`)) problems.push(`Lesson ${l.id} should start with ${u.id}-`)
      if (l.steps[0]?.type !== 'pretest') problems.push(`Lesson ${l.id} must open with a pretest`)
      if (l.steps[l.steps.length - 1]?.type !== 'recall') problems.push(`Lesson ${l.id} must end with a recall step`)
      const scored = l.steps.filter(isScored).length
      if (scored < 3) problems.push(`Lesson ${l.id} has ${scored} scored steps; it needs at least 3`)
      for (const s of l.steps) {
        claim(s.id, 'step')
        if (!s.id.startsWith(`${l.id}-s`)) problems.push(`Step ${s.id} should start with ${l.id}-s`)
        if ((s.type === 'mcq' || s.type === 'pretest' || s.type === 'predict') && s.answer >= s.options.length)
          problems.push(`Step ${s.id}: answer ${s.answer} is out of range`)
        if (s.type === 'multi' && s.answers.some((a) => a >= s.options.length))
          problems.push(`Step ${s.id}: an answer is out of range`)
        if (s.type === 'sort' && s.items.some((i) => i.category >= s.categories.length))
          problems.push(`Step ${s.id}: an item's category is out of range`)
        if (s.type === 'cloze') {
          const n = s.text.split('___').length - 1
          if (n !== s.blanks.length) problems.push(`Step ${s.id}: ${n} blanks in text but ${s.blanks.length} answer lists`)
          if (s.pick && s.blanks.some((b) => b.length < 2 || new Set(b).size !== b.length)) problems.push(`Step ${s.id}: every blank needs at least two different words to pick from`)
        }
        if (s.type === 'typed' && s.accept.length === 0 && !s.keywords?.length && !s.number)
          problems.push(`Step ${s.id}: typed step needs accepted answers, keywords or a number`)
        if (s.type === 'label') {
          const known = regionNames(s.diagram)
          for (const t of s.targets) if (!known[t.region]) problems.push(`Step ${s.id}: the diagram has no part called ${t.region}`)
        }
      }
      for (const c of l.cards) {
        claim(c.id, 'card')
        if (!c.id.startsWith(`${m.id}-c-`)) problems.push(`Card ${c.id} should start with ${m.id}-c-`)
      }
    }
  }
  for (const r of m.reading) {
    if (!m.books.some((b) => b.id === r.bookId)) problems.push(`Reading refers to unknown book ${r.bookId}`)
    for (const ch of r.chapters) {
      claim(ch.id, 'chapter')
      for (const c of ch.chunks) claim(c.id, 'chunk')
    }
  }
  for (const p of m.problems) claim(p.id, 'problem')
  for (const c of m.capstone) claim(c.id, 'capstone')
  const stepIds = new Set(m.units.flatMap((u) => u.lessons.flatMap((l) => l.steps.map((s) => s.id))))
  for (const id of m.exam.pool) if (!stepIds.has(id)) problems.push(`Exam pool names unknown step ${id}`)
  return problems
}
