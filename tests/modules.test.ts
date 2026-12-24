import { describe, expect, it } from 'vitest'
import katex from 'katex'
import catalog from '../content/catalog.json'
import { buildIndex, isScored, joinModule, moduleLessons, type Step } from '../src/content'
import { equationsIn } from '../src/engine/richtext'
import { checkAnswer } from '../src/engine/answer'
import { MODELS } from '../src/engine/plotModels'
import { fewestTaps, type Vehicle } from '../src/engine/drive'
import { BOAT } from '../src/engine/hull'
import { arrowGoal, gridGoal, type ArrowGoal } from '../src/engine/plane'
import { spaceGoal, type SpaceSetup } from '../src/engine/matrix'
import { askGoal, type AskSetup, bentGoal, fixGoal, fanGoal, type BentSetup, type FixSetup, type FanSetup } from '../src/engine/bends'
import { dialGoal, swingGoal, helmGoal, voyageGoal, type DialSetup, type SwingSetup, type HelmSetup, type VoyageSetup } from '../src/engine/heading'
import { combGoal, swarmGoal, voteGoal, tagsGoal, type CombSetup, type SwarmSetup, type VoteSetup, type TagsSetup } from '../src/engine/swarm'
import { dockGoal, kicksGoal, loadsGoal, crossesGoal, standGoal, ghostGoal, partsGoal, laneGoal, type DockSetup, type KicksSetup, type LoadsSetup, type CrossesSetup, type StandSetup, type GhostSetup, type PartsSetup, type LaneSetup } from '../src/engine/steerPics'
import { wobbleGoal, causesGoal, scanGoal, stampGoal, ringGoal, gatesGoal, storiesGoal, harbourGoal, type WobbleSetup, type CausesSetup, type ScanSetup, type StampSetup, type RingSetup, type GatesSetup, type StoriesSetup, type HarbourSetup } from '../src/engine/where'
import { gridmapGoal, hatchGoal, postsGoal, slamGoal, webGoal, policyGoal, coastGoal, placesGoal, type PlacesSetup, type GridmapSetup, type HatchSetup, type PostsSetup, type SlamSetup, type WebSetup, type PolicySetup, type CoastSetup } from '../src/engine/drawmap'
import { aimGoal, chaseGoal, crestsGoal, curvesGoal, driftGoal, followGoal, tripsGoal, type FollowSetup } from '../src/engine/sea'
import { circleGoal, shareGoal, slantGoal } from '../src/engine/hullforces'
import { coneGoal, connGoal, fanoutGoal, hornGoal, meetGoal, navlightsGoal, sectorGoal, trialsGoal, type ConnSetup, type HornSetup } from '../src/engine/road'
import { envelopeGoal, faulttreeGoal, logbookGoal, modesGoal, narrowGoal, programsGoal, qosGoal, riskGoal, spottedGoal, stopperGoal, watchdogGoal } from '../src/engine/trust'
import { allotGoal, claimGoal, forestGoal, lurkerGoal, peopleGoal, shelfGoal, shuffleGoal } from '../src/engine/studies'
import { culpritGoal, gutGoal, ordersGoal, unfoldGoal, wallGoal } from '../src/engine/gut'
import { granuleGoal, pancreasGoal, snipGoal, starchGoal } from '../src/engine/sugar'
import { acidGoal, boatGoal, ladderGoal, panelGoal } from '../src/engine/fat'
import { barrelGoal, cleaveGoal, foldGoal, tapeGoal } from '../src/engine/protein'
import { roadsGoal, rotaGoal, worksGoal } from '../src/engine/fuel'
import { dayGoal, planGoal, tankGoal } from '../src/engine/energy'
import { bathGoal, cuffGoal, jugGoal, seasGoal, toteGoal } from '../src/engine/water'
import { potGoal, socketsGoal, strutsGoal, switchesGoal } from '../src/engine/small'
import { heapGoal, huntGoal, mealGoal, needsGoal, packetGoal } from '../src/engine/food'
import { drillGoal, gazeGoal, guardianGoal } from '../src/engine/drill'
import { banditGoal, cutoffGoal, cutsGoal, descentGoal, foldsGoal, huddleGoal, islandsGoal, mixupsGoal, pilesGoal, priceGoal, softmaxGoal, tintGoal, unrollGoal, verdictGoal } from '../src/engine/machinePics'
import { blameGoal, dropoutGoal, hingesGoal, neuronGoal, nudgeGoal, playgroundGoal, raceGoal } from '../src/engine/netPics'
import { boxesGoal, cellsGoal, farGoal, kernelGoal, layersGoal, lookGoal, nmsGoal, poolGoal, rankedGoal, sightGoal } from '../src/engine/see'
import { attendGoal, augmentGoal, badgeGoal, learnerGoal, maskGoal, noiseGoal, shapesGoal, squeezeGoal } from '../src/engine/seeMore'
import { spinGoal, overlayGoal, relaxGoal, patternGoal, type SpinSetup, type OverlaySetup, type RelaxSetup, type PatternSetup } from '../src/engine/turns'
import { pilotGoal, scheduleGoal, blocksGoal, springsGoal, tossGoal, suspectsGoal, fleetGoal, type PilotSetup, type ScheduleSetup, type BlocksSetup, type SpringsSetup, type TossSetup, type SuspectsSetup, type FleetSetup } from '../src/engine/kalman'
import { cluesGoal, roundsGoal, bedGoal, pingGoal, bitsGoal, lostGoal, gateGoal, bananaGoal, beaconsGoal, ribbonGoal, mouldGoal, type CluesSetup, type RoundsSetup, type SeabedSetup, type PingSetup, type BitsSetup, type LostSetup, type GateSetup, type BananaSetup, type BeaconsSetup, type RibbonSetup, type MouldSetup } from '../src/engine/evidence'
import { bumpGoal, expoGoal, locusGoal, loopGoal, sweepGoal, type BumpSetup, type ExpoSetup, type LocusSetup, type LoopSetup, type SweepSetup } from '../src/engine/loops'
import { trackGoal, blendGoal, hallGoal, bellsGoal, cycleGoal, stateGoal, cloudsGoal, refitGoal, hallSound, type TrackSetup, type BlendSetup, type HallSetup, type BellsSetup, type CycleSetup, type StateSetup, type CloudsSetup, type RefitSetup } from '../src/engine/filters'
import { bendGoal, stacksGoal, settleGoal, rainGoal, sumsGoal, stakeGoal, coverGoal, type BendSetup, type StacksSetup, type SettleSetup, type RainSetup, type SumsSetup, type StakeSetup, type CoverSetup } from '../src/engine/longrun'
import { wanderGoal, pagesGoal, metroGoal, traceGoal, cargoGoal, gibbsGoal, streamsGoal, fieldGoal, wanderSound, type WanderSetup, type PagesSetup, type MetroSetup, type TraceSetup, type CargoSetup, type GibbsSetup, type StreamsSetup, type FieldSetup } from '../src/engine/wander'
import { columnsSound, cloudGoal, quadsGoal, carpetGoal, learnGoal, smearGoal, stretchGoal, columnsGoal, type CloudSetup, type QuadsSetup, type CarpetSetup, type LearnSetup, type SmearSetup, type StretchSetup, type ColumnsSetup } from '../src/engine/pairs'
import { addupSound, densitySound, densityGoal, histogramGoal, throughGoal, arrivalsGoal, centresGoal, likelyGoal, estimateGoal, addupGoal, type DensitySetup, type HistogramSetup, type ThroughSetup, type ArrivalsSetup, type CentresSetup, type LikelySetup, type EstimateSetup, type AddupSetup } from '../src/engine/curves'
import { carryFits, jointSound, stackGoal, distGoal, sampleGoal, balanceGoal, carryGoal, squaresGoal, jointGoal, type StackSetup, type DistSetup, type SampleSetup, type BalanceSetup, type CarrySetup, type SquaresSetup, type JointSetup } from '../src/engine/numbers'
import { treeSound, pebblesGoal, crowdGoal, treeGoal, mosaicGoal, beliefGoal, chooseGoal, pascalGoal, roomsGoal, doorsGoal, triesGoal, tallyGoal, type PebbleSetup, type CrowdSetup, type TreeSetup, type MosaicSetup, type BeliefSetup, type ChooseSetup, type PascalSetup, type RoomsSetup, type DoorsSetup, type TriesSetup, type TallySetup } from '../src/engine/chance'
import { slopeGoal, areaGoal, nearGoal, hillGoal, slicesGoal, patchGoal, vennGoal, ruleGoal, type SlopeSetup, type AreaSetup, type NearSetup, type HillSetup, type SlicesSetup, type PatchSetup, type VennSetup, type RuleSetup } from '../src/engine/calc'
import { eigenGoal, orbitGoal, complexGoal, chainGoal, energyGoal, svdGoal, pixelsGoal, type EigenSetup, type OrbitSetup, type ComplexSetup, type ChainSetup, type EnergySetup, type SvdSetup, type PixelsSetup } from '../src/engine/stay'
import { axesGoal, cornersGoal, fitGoal, fuseGoal, shadowGoal, type AxesSetup, type CornersSetup, type FitSetup, type FuseSetup, type Part, type ShadowSetup } from '../src/engine/nearest'
import { plotGoal, type PlotPuzzle } from '../src/engine/plotGoal'
import { finished, fourGoal, inOutGoal, networkGoal, playOut, systemGoal, type EliminateSetup, type FourSetup, type InOutSetup, type NetworkSetup, type SystemSetup } from '../src/engine/solve'

/** Every module that is written from books, unit by unit: the ones with an outline in authoring/. */
const SEA: Record<string, (p: never) => string> = { switches: switchesGoal, sockets: socketsGoal, pot: potGoal, struts: strutsGoal, bath: bathGoal, seas: seasGoal, cuff: cuffGoal, jug: jugGoal, tote: toteGoal, day: dayGoal, tank: tankGoal, plan: planGoal, works: worksGoal, roads: roadsGoal, rota: rotaGoal, fold: foldGoal, cleave: cleaveGoal, barrel: barrelGoal, tape: tapeGoal, acid: acidGoal, ladder: ladderGoal, boat: boatGoal, panel: panelGoal, starch: starchGoal, snip: snipGoal, pancreas: pancreasGoal, granule: granuleGoal, gut: gutGoal, wall: wallGoal, orders: ordersGoal, culprit: culpritGoal, unfold: unfoldGoal, follow: (p: FollowSetup & { many?: boolean }) => (p.many ? tripsGoal(p) : followGoal(p)), circle: circleGoal, slant: slantGoal, aim: aimGoal, drift: driftGoal, curves: curvesGoal, chase: chaseGoal, share: shareGoal, crests: crestsGoal, meet: meetGoal, sector: sectorGoal, navlights: navlightsGoal, cone: coneGoal, fanout: fanoutGoal, trials: trialsGoal, verdict: verdictGoal, cuts: cutsGoal, cutoff: cutoffGoal, mixups: mixupsGoal, softmax: softmaxGoal, folds: foldsGoal, piles: pilesGoal, descent: descentGoal, price: priceGoal, huddle: huddleGoal, islands: islandsGoal, unroll: unrollGoal, tint: tintGoal, bandit: banditGoal, neuron: neuronGoal, nudge: nudgeGoal, hinges: hingesGoal, blame: blameGoal, playground: playgroundGoal, race: raceGoal, dropout: dropoutGoal, kernel: kernelGoal, pool: poolGoal, layers: layersGoal, sight: sightGoal, boxes: boxesGoal, nms: nmsGoal, ranked: rankedGoal, cells: cellsGoal, far: farGoal, look: lookGoal, badge: badgeGoal, mask: maskGoal, augment: augmentGoal, attend: attendGoal, noise: noiseGoal, squeeze: squeezeGoal, learner: learnerGoal, shapes: shapesGoal, spotted: spottedGoal, modes: modesGoal, programs: programsGoal, qos: qosGoal, watchdog: watchdogGoal, faulttree: faulttreeGoal, risk: riskGoal, envelope: envelopeGoal, stopper: stopperGoal, narrow: narrowGoal, logbook: logbookGoal, drill: drillGoal, guardian: guardianGoal, gaze: gazeGoal, meal: mealGoal, packet: packetGoal, hunt: huntGoal, needs: needsGoal, heap: heapGoal, claim: claimGoal, lurker: lurkerGoal, allot: allotGoal, people: peopleGoal, shuffle: shuffleGoal, shelf: shelfGoal, forest: forestGoal }
const outlines = import.meta.glob('../authoring/*/outline.mjs', { eager: true, import: 'units' }) as Record<string, { title: string }[]>
const files = import.meta.glob('../content/modules/*/*.json', { eager: true, import: 'default' }) as Record<string, unknown>
const ids = Object.keys(outlines).map((path) => path.split('/')[2])
const filesOf = (id: string) => Object.fromEntries(Object.entries(files).filter(([path]) => path.split('/')[3] === id))

/** Every piece of text in a value, with where it was found. */
function texts(v: unknown, path = ''): [string, string][] {
  if (typeof v === 'string') return [[path, v]]
  if (Array.isArray(v)) return v.flatMap((x, i) => texts(x, `${path}[${i}]`))
  if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => texts(x, `${path}.${k}`))
  return []
}

describe.each(ids.filter((id) => Object.keys(filesOf(id)).length))('%s content', (id) => {
  const index = buildIndex(catalog, { [`content/modules/${id}`]: joinModule(filesOf(id)) })
  const module = index.modules.get(id)!
  const lessons = module ? moduleLessons(module) : []
  const steps = lessons.flatMap((l) => l.steps)

  it('joins and loads without errors', () => {
    expect(index.errors).toEqual([])
  })

  it('lists every unit that is still to come, so it cannot be finished early', () => {
    expect([...module.units.map((u) => u.title), ...module.coming]).toEqual(outlines[`../authoring/${id}/outline.mjs`].map((u) => u.title))
  })

  it('has no equation KaTeX cannot draw', () => {
    const bad: string[] = []
    for (const [path, text] of texts(module))
      for (const { tex, display } of equationsIn(text)) {
        try {
          katex.renderToString(tex, { displayMode: display, throwOnError: true, strict: 'error' })
        } catch (e) {
          bad.push(`${path}: ${(e as Error).message}`)
        }
      }
    expect(bad).toEqual([])
  })

  it('leaves no stray dollar signs or empty text', () => {
    for (const [path, text] of texts(module)) {
      expect(text.trim(), path).not.toBe('')
      expect(text, `${path}: code is fenced with backticks`).not.toContain('~~~')
      const left = equationsIn(text).reduce((t, e) => t.replace(e.tex, ''), text).replace(/\$\$\s*\$\$|\$\$/g, '')
      expect((left.match(/\$/g) ?? []).length % 2, `${path}: ${text}`).toBe(0)
    }
  })

  it('words to pick from are marked as such: a written blank accepts everything on its list', () => {
    // Three words for every blank looks like a choice, so such a step needs `pick` unless the words really mean the same.
    const same = ['math-u3-l1-s14']
    for (const s of steps) if (s.type === 'cloze' && !s.pick && s.blanks.length > 1) expect(s.blanks.every((b) => b.length === 3) && !same.includes(s.id), s.id).toBe(false)
  })

  it('every lesson follows the recipe', () => {
    for (const l of lessons) {
      expect(l.minutes, l.id).toBeGreaterThanOrEqual(8)
      expect(l.minutes, l.id).toBeLessThanOrEqual(15)
      expect(l.cards.length, l.id).toBeGreaterThanOrEqual(3)
      expect(l.cards.length, l.id).toBeLessThanOrEqual(6)
      const doing = l.steps.filter((s) => s.type !== 'concept' && s.type !== 'pretest')
      expect(doing.length / l.steps.length, `${l.id} interactive share`).toBeGreaterThanOrEqual(0.6)
      expect(new Set(l.steps.filter(isScored).map((s) => s.type)).size, `${l.id} kinds of question`).toBeGreaterThanOrEqual(3)
      l.steps.forEach((s, i) => {
        if (s.type !== 'concept') return
        expect(l.steps[i + 1]?.type, `${s.id} is followed by another concept`).not.toBe('concept')
        // Displayed equations and programs aren't prose.
        const words = s.body.replace(/\$\$[\s\S]*?\$\$|```[\s\S]*?```/g, ' ').match(/\S+/g) ?? []
        expect(words.length, `${s.id} words`).toBeLessThanOrEqual(120)
      })
    }
  })

  it('every step, card and reading chunk can be traced to a page', () => {
    for (const x of lessons.flatMap((l) => [...l.steps, ...l.cards])) expect(x.source, x.id).toBeTruthy()
    for (const c of index.chunks.values()) {
      expect(c.chunk.pages, c.chunk.id).toMatch(/\d/)
      expect(c.chunk.preQuestions.length, c.chunk.id).toBeGreaterThanOrEqual(1)
      expect(c.chunk.cueQuestions.length, c.chunk.id).toBeGreaterThanOrEqual(2)
    }
  })

  it('every number question accepts its own model answer', () => {
    for (const s of steps) {
      if (s.type !== 'typed' || !s.number) continue
      expect(checkAnswer(s, { type: 'text', value: String(s.number.value) }).correct, s.id).toBe(true)
      expect(s.modelAnswer, s.id).toBeTruthy()
    }
  })

  it('every model answer to a "why" question passes its own keywords, and a shrug does not', () => {
    for (const s of steps) {
      if (s.type !== 'typed' || !s.keywords) continue
      expect(checkAnswer(s, { type: 'text', value: s.modelAnswer! }).correct, s.id).toBe(true)
      expect(checkAnswer(s, { type: 'text', value: 'I do not know' }).correct, s.id).toBe(false)
    }
  })

  it('plots name real models, sliders that do something, and at most three curves', () => {
    const plots = steps.flatMap((s) => ('diagram' in s && s.diagram?.widget === 'plot' ? [{ id: s.id, p: s.diagram.params as Record<string, any> }] : []))
    for (const { id, p } of plots) {
      if (p.second) expect(MODELS[p.model as keyof typeof MODELS]({ ...p.set }).second?.length, `${id}: a second panel needs a second curve`).toBeGreaterThan(1)
      const model = MODELS[p.model as keyof typeof MODELS]
      expect(model, id).toBeTypeOf('function')
      expect((p.curves ?? []).length, id).toBeLessThanOrEqual(3)
      const start = Object.fromEntries((p.sliders ?? []).map((s: { param: string; value: number }) => [s.param, s.value]))
      for (const s of p.sliders ?? []) {
        expect(s.value, `${id} ${s.param}`).toBeGreaterThanOrEqual(s.min)
        expect(s.value, `${id} ${s.param}`).toBeLessThanOrEqual(s.max)
        const at = (v: number, others: object) => JSON.stringify((p.curves ?? [{}]).map((c: { set?: object }) => model({ ...p.set, ...start, ...others, [s.param]: v, ...c.set })))
        // A slider may sleep until a named switch (a sensor on board: no or yes) wakes it up.
        const switches = [{}, ...(p.sliders ?? []).filter((q: { names?: string[]; param: string }) => q.names && q.param !== s.param).map((q: { param: string; max: number }) => ({ [q.param]: q.max }))]
        expect(switches.some((o) => at(s.min, o) !== at(s.max, o)), `${id}: ${s.param} changes nothing`).toBe(true)
      }
      for (const r of p.read ?? []) expect(model({ ...p.set }).out, `${id} reads ${r.out}`).toHaveProperty(r.out)
    }
  })

  it('boat diagrams start inside their sliders, and driving puzzles say how few taps it takes', () => {
    const shown = steps.flatMap((s) => ('diagram' in s && s.diagram ? [{ id: s.id, d: s.diagram, p: s.diagram.params as Record<string, any> }] : []))
    for (const { id, p } of shown.filter((x) => x.d.widget === 'vessel-frame')) {
      const allowed = p.view === 'point' ? ['heading', 'ahead', 'right'] : ['heading', 'speed', 'current', 'toward']
      for (const s of p.sliders ?? []) {
        expect(allowed, id).toContain(s.param)
        expect(s.value, `${id} ${s.param}`).toBeGreaterThanOrEqual(s.min)
        expect(s.value, `${id} ${s.param}`).toBeLessThanOrEqual(s.max)
      }
    }
    for (const { id, p } of shown.filter((x) => x.d.widget === 'hull')) {
      for (const k of Object.keys(p.set ?? {})) expect(['heel', ...Object.keys(BOAT)], id).toContain(k)
      for (const s of p.sliders ?? []) {
        expect(['heel', 'kgcm', ...Object.keys(BOAT)], id).toContain(s.param)
        expect(s.value, `${id} ${s.param}`).toBeGreaterThanOrEqual(s.min)
        expect(s.value, `${id} ${s.param}`).toBeLessThanOrEqual(s.max)
      }
    }
    for (const { id, p } of shown.filter((x) => x.d.widget === 'drive'))
      expect(p.best, id).toBe(fewestTaps(p.vehicle as Vehicle, { x: p.goal.x, y: p.goal.y, phi: ((p.goal.turn ?? 0) * Math.PI) / 180 }))
  })

  // One test per unit, each with its own time limit: looking for a solution takes a while, and there are more puzzles with every unit.
  it.each([...new Set(steps.map((s) => s.id.split('-l')[0]))])('puzzles on the boards of %s start unsolved and can be solved', (unit) => {
    const ignored: string[] = []
    for (const { id, d } of steps.filter((s) => s.id.startsWith(`${unit}-l`)).flatMap((s) => ('diagram' in s && s.diagram ? [{ id: s.id, d: s.diagram }] : []))) {
      const read = new Set<string | symbol>(), given = d.params as Record<string, any>
      const p = given?.goal && typeof given.goal === 'object' ? { ...given, goal: new Proxy(given.goal, { get: (t, k) => (read.add(k), t[k]) }) } : given
      if (d.widget === 'eliminate') {
        const e = p as unknown as EliminateSetup
        expect(finished(e, e.a), `${id} is done before it starts`).toBe(false)
        expect(playOut(e), `${id} gets stuck`).not.toBeNull()
      }
      if (d.widget === 'network') expect(networkGoal(p as unknown as NetworkSetup), id).toBe('open')
      if (!p?.goal) continue
      if (d.widget === 'arrows') expect(arrowGoal(p as ArrowGoal), id).toBe('open')
      if (d.widget === 'grid') expect(gridGoal(p), id).toBe('open')
      if (d.widget === 'space') expect(spaceGoal(p as SpaceSetup), id).toBe('open')
      if (d.widget === 'system') expect(systemGoal(p as unknown as SystemSetup), id).toBe('open')
      if (d.widget === 'inout') expect(inOutGoal(p as unknown as InOutSetup), id).toBe('open')
      if (d.widget === 'plot' && p.goal) expect(plotGoal(p as unknown as PlotPuzzle), id).toBe('open')
      if (d.widget === 'eigen' && p.goal) expect(eigenGoal(p as unknown as EigenSetup), id).toBe('open')
      if (d.widget === 'orbit' && p.goal) expect(orbitGoal(p as unknown as OrbitSetup), id).toBe('open')
      if (d.widget === 'complex' && p.goal) expect(complexGoal(p as unknown as ComplexSetup), id).toBe('open')
      if (d.widget === 'chain' && p.goal) expect(chainGoal(p as unknown as ChainSetup), id).toBe('open')
      if (d.widget === 'energy' && p.goal) expect(energyGoal(p as unknown as EnergySetup), id).toBe('open')
      if (d.widget === 'svd' && p.goal) expect(svdGoal(p as unknown as SvdSetup), id).toBe('open')
      if (d.widget === 'pixels' && p.goal) expect(pixelsGoal(p as unknown as PixelsSetup), id).toBe('open')
      if (d.widget === 'slope' && p.goal) expect(slopeGoal(p as unknown as SlopeSetup), id).toBe('open')
      if (d.widget === 'area' && p.goal) expect(areaGoal(p as unknown as AreaSetup), id).toBe('open')
      if (d.widget === 'near' && p.goal) expect(nearGoal(p as unknown as NearSetup), id).toBe('open')
      if (d.widget === 'hill' && p.goal) expect(hillGoal(p as unknown as HillSetup), id).toBe('open')
      if (d.widget === 'slices' && p.goal) expect(slicesGoal(p as unknown as SlicesSetup), id).toBe('open')
      if (d.widget === 'patch' && p.goal) expect(patchGoal(p as unknown as PatchSetup), id).toBe('open')
      if (d.widget === 'venn' && p.goal) expect(vennGoal(p as unknown as VennSetup), id).toBe('open')
      if (d.widget === 'rule' && p.goal) expect(ruleGoal(p as unknown as RuleSetup), id).toBe('open')
      if (d.widget === 'pebbles' && p.goal) expect(pebblesGoal(p as unknown as PebbleSetup), id).toBe('open')
      if (d.widget === 'crowd' && p.goal) expect(crowdGoal(p as unknown as CrowdSetup), id).toBe('open')
      if (d.widget === 'tree' && p.goal) expect(treeGoal(p as unknown as TreeSetup), id).toBe('open')
      if (d.widget === 'mosaic' && p.goal) expect(mosaicGoal(p as unknown as MosaicSetup), id).toBe('open')
      if (d.widget === 'belief' && p.goal) expect(beliefGoal(p as unknown as BeliefSetup), id).toBe('open')
      if (d.widget === 'choose' && p.goal) expect(chooseGoal(p as unknown as ChooseSetup), id).toBe('open')
      if (d.widget === 'pascal' && p.goal) expect(pascalGoal(p as unknown as PascalSetup), id).toBe('open')
      if (d.widget === 'rooms' && p.goal) expect(roomsGoal(p as unknown as RoomsSetup), id).toBe('open')
      if (d.widget === 'doors' && p.goal) expect(doorsGoal(p as unknown as DoorsSetup), id).toBe('open')
      if (d.widget === 'tries' && p.goal) expect(triesGoal(p as unknown as TriesSetup), id).toBe('open')
      if (d.widget === 'tally' && p.goal) expect(tallyGoal(p as unknown as TallySetup), id).toBe('open')
      if (d.widget === 'tree') expect(treeSound(p.branches as TreeSetup['branches']), `${id}: the chances at a fork must add up to 1`).toBe(true)
      if (d.widget === 'stack' && p.goal) expect(stackGoal(p as unknown as StackSetup), id).toBe('open')
      if (d.widget === 'dist' && p.goal) expect(distGoal(p as unknown as DistSetup), id).toBe('open')
      if (d.widget === 'sample' && p.goal) expect(sampleGoal(p as unknown as SampleSetup), id).toBe('open')
      if (d.widget === 'balance' && p.goal) expect(balanceGoal(p as unknown as BalanceSetup), id).toBe('open')
      if (d.widget === 'carry' && p.goal) expect(carryGoal(p as unknown as CarrySetup), id).toBe('open')
      if (d.widget === 'squares' && p.goal) expect(squaresGoal(p as unknown as SquaresSetup), id).toBe('open')
      if (d.widget === 'joint' && p.goal) expect(jointGoal(p as unknown as JointSetup), id).toBe('open')
      if (d.widget === 'joint') expect(jointSound(p as unknown as JointSetup), `${id}: the table must add up to 1`).toBe(true)
      if (d.widget === 'carry') expect(carryFits(p as unknown as CarrySetup), `${id}: every bar must land inside`).toBe(true)
      if (d.widget === 'density' && p.goal) expect(densityGoal(p as unknown as DensitySetup), id).toBe('open')
      if (d.widget === 'histogram' && p.goal) expect(histogramGoal(p as unknown as HistogramSetup), id).toBe('open')
      if (d.widget === 'through' && p.goal) expect(throughGoal(p as unknown as ThroughSetup), id).toBe('open')
      if (d.widget === 'arrivals' && p.goal) expect(arrivalsGoal(p as unknown as ArrivalsSetup), id).toBe('open')
      if (d.widget === 'centres' && p.goal) expect(centresGoal(p as unknown as CentresSetup), id).toBe('open')
      if (d.widget === 'likely' && p.goal) expect(likelyGoal(p as unknown as LikelySetup), id).toBe('open')
      if (d.widget === 'estimate' && p.goal) expect(estimateGoal(p as unknown as EstimateSetup), id).toBe('open')
      if (d.widget === 'addup' && p.goal) expect(addupGoal(p as unknown as AddupSetup), id).toBe('open')
      if (d.widget === 'addup') expect(addupSound(p as unknown as AddupSetup), `${id}: both rows must add up to 1`).toBe(true)
      if (d.widget === 'density') expect(densitySound(p as unknown as DensitySetup), `${id}: the picture must hold nearly all of the curve`).toBe(true)
      if (d.widget === 'cloud' && p.goal) expect(cloudGoal(p as unknown as CloudSetup), id).toBe('open')
      if (d.widget === 'quads' && p.goal) expect(quadsGoal(p as unknown as QuadsSetup), id).toBe('open')
      if (d.widget === 'carpet' && p.goal) expect(carpetGoal(p as unknown as CarpetSetup), id).toBe('open')
      if (d.widget === 'learn' && p.goal) expect(learnGoal(p as unknown as LearnSetup), id).toBe('open')
      if (d.widget === 'smear' && p.goal) expect(smearGoal(p as unknown as SmearSetup), id).toBe('open')
      if (d.widget === 'stretch' && p.goal) expect(stretchGoal(p as unknown as StretchSetup), id).toBe('open')
      if (d.widget === 'columns' && p.goal) expect(columnsGoal(p as unknown as ColumnsSetup), id).toBe('open')
      if (d.widget === 'columns') expect(columnsSound(p as unknown as ColumnsSetup), `${id}: every dot must be inside the picture`).toBe(true)
      if (d.widget === 'bend' && p.goal) expect(bendGoal(p as unknown as BendSetup), id).toBe('open')
      if (d.widget === 'stacks' && p.goal) expect(stacksGoal(p as unknown as StacksSetup), id).toBe('open')
      if (d.widget === 'settle' && p.goal) expect(settleGoal(p as unknown as SettleSetup), id).toBe('open')
      if (d.widget === 'rain' && p.goal) expect(rainGoal(p as unknown as RainSetup), id).toBe('open')
      if (d.widget === 'sums' && p.goal) expect(sumsGoal(p as unknown as SumsSetup), id).toBe('open')
      if (d.widget === 'stake' && p.goal) expect(stakeGoal(p as unknown as StakeSetup), id).toBe('open')
      if (d.widget === 'cover' && p.goal) expect(coverGoal(p as unknown as CoverSetup), id).toBe('open')
      if (d.widget === 'wander' && p.goal) expect(wanderGoal(p as unknown as WanderSetup), id).toBe('open')
      if (d.widget === 'pages' && p.goal) expect(pagesGoal(p as unknown as PagesSetup), id).toBe('open')
      if (d.widget === 'metro' && p.goal) expect(metroGoal(p as unknown as MetroSetup), id).toBe('open')
      if (d.widget === 'trace' && p.goal) expect(traceGoal(p as unknown as TraceSetup), id).toBe('open')
      if (d.widget === 'cargo' && p.goal) expect(cargoGoal(p as unknown as CargoSetup), id).toBe('open')
      if (d.widget === 'gibbs' && p.goal) expect(gibbsGoal(p as unknown as GibbsSetup), id).toBe('open')
      if (d.widget === 'streams' && p.goal) expect(streamsGoal(p as unknown as StreamsSetup), id).toBe('open')
      if (d.widget === 'field' && p.goal) expect(fieldGoal(p as unknown as FieldSetup), id).toBe('open')
      if (d.widget === 'wander') expect(wanderSound(p as unknown as WanderSetup), `${id}: every row must add up to 1`).toBe(true)
      if (d.widget === 'track' && p.goal) expect(trackGoal(p as unknown as TrackSetup), id).toBe('open')
      if (d.widget === 'yourcall' && p.goal) expect(blendGoal(p as unknown as BlendSetup), id).toBe('open')
      if (d.widget === 'hall' && p.goal) expect(hallGoal(p as unknown as HallSetup), id).toBe('open')
      if (d.widget === 'bells' && p.goal) expect(bellsGoal(p as unknown as BellsSetup), id).toBe('open')
      if (d.widget === 'cycle' && p.goal) expect(cycleGoal(p as unknown as CycleSetup), id).toBe('open')
      if (d.widget === 'state' && p.goal) expect(stateGoal(p as unknown as StateSetup), id).toBe('open')
      if (d.widget === 'meld' && p.goal) expect(cloudsGoal(p as unknown as CloudsSetup), id).toBe('open')
      if (d.widget === 'refit' && p.goal) expect(refitGoal(p as unknown as RefitSetup), id).toBe('open')
      if (d.widget === 'hall') expect(hallSound(p as unknown as HallSetup), `${id}: chances must add up to 1`).toBe(true)
      if (d.widget === 'bode' && p.goal) expect(loopGoal(p as unknown as LoopSetup), id).toBe('open')
      if (d.widget === 'nyquist' && p.goal) expect(loopGoal(p as unknown as LoopSetup), id).toBe('open')
      if (d.widget === 'locus' && p.goal) expect(locusGoal(p as unknown as LocusSetup), id).toBe('open')
      if (d.widget === 'expo' && p.goal) expect(expoGoal(p as unknown as ExpoSetup), id).toBe('open')
      if (d.widget === 'bump' && p.goal) expect(bumpGoal(p as unknown as BumpSetup), id).toBe('open')
      if (d.widget === 'sweep' && p.goal) expect(sweepGoal(p as unknown as SweepSetup), id).toBe('open')
      if (d.widget === 'clues' && p.goal) expect(cluesGoal(p as unknown as CluesSetup), id).toBe('open')
      if (d.widget === 'rounds' && p.goal) expect(roundsGoal(p as unknown as RoundsSetup), id).toBe('open')
      if (d.widget === 'seabed' && p.goal) expect(bedGoal(p as unknown as SeabedSetup), id).toBe('open')
      if (d.widget === 'ping' && p.goal) expect(pingGoal(p as unknown as PingSetup), id).toBe('open')
      if (d.widget === 'bits' && p.goal) expect(bitsGoal(p as unknown as BitsSetup), id).toBe('open')
      if (d.widget === 'lost' && p.goal) expect(lostGoal(p as unknown as LostSetup), id).toBe('open')
      if (d.widget === 'gate' && p.goal) expect(gateGoal(p as unknown as GateSetup), id).toBe('open')
      if (d.widget === 'banana' && p.goal) expect(bananaGoal(p as unknown as BananaSetup), id).toBe('open')
      if (d.widget === 'beacons' && p.goal) expect(beaconsGoal(p as unknown as BeaconsSetup), id).toBe('open')
      if (d.widget === 'ribbon' && p.goal) expect(ribbonGoal(p as unknown as RibbonSetup), id).toBe('open')
      if (d.widget === 'mould' && p.goal) expect(mouldGoal(p as unknown as MouldSetup), id).toBe('open')
      if (d.widget === 'pilot' && p.goal) expect(pilotGoal(p as unknown as PilotSetup), id).toBe('open')
      if (d.widget === 'schedule' && p.goal) expect(scheduleGoal(p as unknown as ScheduleSetup), id).toBe('open')
      if (d.widget === 'blocks' && p.goal) expect(blocksGoal(p as unknown as BlocksSetup), id).toBe('open')
      if (d.widget === 'springs' && p.goal) expect(springsGoal(p as unknown as SpringsSetup), id).toBe('open')
      if (d.widget === 'toss' && p.goal) expect(tossGoal(p as unknown as TossSetup), id).toBe('open')
      if (d.widget === 'suspects' && p.goal) expect(suspectsGoal(p as unknown as SuspectsSetup), id).toBe('open')
      if (d.widget === 'fleet' && p.goal) expect(fleetGoal(p as unknown as FleetSetup), id).toBe('open')
      if (d.widget === 'ask' && p.goal) expect(askGoal(p as unknown as AskSetup), id).toBe('open')
      if (d.widget === 'bent' && p.goal) expect(bentGoal(p as unknown as BentSetup), id).toBe('open')
      if (d.widget === 'fix' && p.goal) expect(fixGoal(p as unknown as FixSetup & { r: number }), id).toBe('open')
      if (d.widget === 'fan' && p.goal) expect(fanGoal(p as unknown as FanSetup), id).toBe('open')
      if (d.widget === 'dial' && p.goal) expect(dialGoal(p as unknown as DialSetup), id).toBe('open')
      if (d.widget === 'swing' && p.goal) expect(swingGoal(p as unknown as SwingSetup), id).toBe('open')
      if (d.widget === 'helm' && p.goal) expect(helmGoal(p as unknown as HelmSetup), id).toBe('open')
      if (d.widget === 'voyage' && p.goal) expect(voyageGoal(p as unknown as VoyageSetup), id).toBe('open')
      if (d.widget === 'comb' && p.goal) expect(combGoal(p as unknown as CombSetup), id).toBe('open')
      if (d.widget === 'swarm' && p.goal) expect(swarmGoal(p as unknown as SwarmSetup), id).toBe('open')
      if (d.widget === 'vote' && p.goal) expect(voteGoal(p as unknown as VoteSetup), id).toBe('open')
      if (d.widget === 'tags' && p.goal) expect(tagsGoal(p as unknown as TagsSetup), id).toBe('open')
      if (d.widget === 'spin' && p.goal) expect(spinGoal(p as unknown as SpinSetup), id).toBe('open')
      if (d.widget === 'overlay' && p.goal) expect(overlayGoal(p as unknown as OverlaySetup), id).toBe('open')
      if (d.widget === 'relax' && p.goal) expect(relaxGoal(p as unknown as RelaxSetup), id).toBe('open')
      if (d.widget === 'pattern' && p.goal) expect(patternGoal(p as unknown as PatternSetup), id).toBe('open')
      if (d.widget === 'dock' && p.goal) expect(dockGoal(p as unknown as DockSetup), id).toBe('open')
      if (d.widget === 'kicks' && p.goal) expect(kicksGoal(p as unknown as KicksSetup), id).toBe('open')
      if (d.widget === 'loads' && p.goal) expect(loadsGoal(p as unknown as LoadsSetup), id).toBe('open')
      if (d.widget === 'crosses' && p.goal) expect(crossesGoal(p as unknown as CrossesSetup), id).toBe('open')
      if (d.widget === 'stand' && p.goal) expect(standGoal(p as unknown as StandSetup), id).toBe('open')
      if (d.widget === 'ghost' && p.goal) expect(ghostGoal(p as unknown as GhostSetup), id).toBe('open')
      if (d.widget === 'parts' && p.goal) expect(partsGoal(p as unknown as PartsSetup), id).toBe('open')
      if (d.widget === 'lane' && p.goal) expect(laneGoal(p as unknown as LaneSetup), id).toBe('open')
      if (d.widget === 'wobble' && p.goal) expect(wobbleGoal(p as unknown as WobbleSetup), id).toBe('open')
      if (d.widget === 'causes' && p.goal) expect(causesGoal(p as unknown as CausesSetup), id).toBe('open')
      if (d.widget === 'scan' && p.goal) expect(scanGoal(p as unknown as ScanSetup), id).toBe('open')
      if (d.widget === 'stamp' && p.goal) expect(stampGoal(p as unknown as StampSetup), id).toBe('open')
      if (d.widget === 'ring' && p.goal) expect(ringGoal(p as unknown as RingSetup), id).toBe('open')
      if (d.widget === 'gates' && p.goal) expect(gatesGoal(p as unknown as GatesSetup), id).toBe('open')
      if (d.widget === 'stories' && p.goal) expect(storiesGoal(p as unknown as StoriesSetup), id).toBe('open')
      if (d.widget === 'harbour' && p.goal) expect(harbourGoal(p as unknown as HarbourSetup), id).toBe('open')
      if (d.widget === 'gridmap' && p.goal) expect(gridmapGoal(p as unknown as GridmapSetup), id).toBe('open')
      if (d.widget === 'hatch' && p.goal) expect(hatchGoal(p as unknown as HatchSetup), id).toBe('open')
      if (d.widget === 'posts' && p.goal) expect(postsGoal(p as unknown as PostsSetup), id).toBe('open')
      if (d.widget === 'slam' && p.goal) expect(slamGoal(p as unknown as SlamSetup), id).toBe('open')
      if (d.widget === 'web' && p.goal) expect(webGoal(p as unknown as WebSetup), id).toBe('open')
      if (d.widget === 'policy' && p.goal) expect(policyGoal(p as unknown as PolicySetup), id).toBe('open')
      if (d.widget === 'coast' && p.goal) expect(coastGoal(p as unknown as CoastSetup), id).toBe('open')
      if (d.widget === 'places' && p.goal) expect(placesGoal(p as unknown as PlacesSetup), id).toBe('open')
      if (d.widget === 'horn') expect(hornGoal(p as unknown as HornSetup), id).toBe('open')
      if (d.widget === 'conn') expect(connGoal(p as unknown as ConnSetup), id).toBe('open')
      if (d.widget in SEA && p.goal) expect(SEA[d.widget](p as never), id).toBe('open')
      if (d.widget === 'fit') expect(fitGoal(p as unknown as FitSetup), id).toBe('open')
      if (d.widget === 'shadow') expect(shadowGoal(p as unknown as ShadowSetup), id).toBe('open')
      if (d.widget === 'fuse' && !p.stream) expect(fuseGoal(p as unknown as FuseSetup), id).toBe('open')
      if (d.widget === 'axes') expect(axesGoal(p as unknown as AxesSetup), id).toBe('open')
      if (d.widget === 'corners') expect(cornersGoal(p as unknown as CornersSetup), id).toBe('open')
      if (d.widget === 'overlap') expect((p.parts as Part[]).every((q) => q.k <= p.most && (!q.cos || p.both) && Math.abs(q.a) > 0.05), id).toBe(true)
      if (d.widget === 'four') expect(fourGoal(p as unknown as FourSetup), id).toBe('open')
      if (read.size) for (const k of Object.keys(given.goal)) if (k !== 'text' && !read.has(k) && !['sweep dots', 'inout done', 'arrivals random'].includes(`${d.widget} ${k}`)) ignored.push(`${id} ${d.widget} ${k}`)
    }
    // A condition that no check reads is ignored in the app, too, and without a word. (The three named above are read by the pictures themselves.)
    expect(ignored).toEqual([])
  }, 30_000)

  it('option lists have no repeats', () => {
    const options = (s: Step) => ('options' in s ? s.options : s.type === 'match' ? s.pairs.map((p) => p[1]) : s.type === 'order' ? s.items : [])
    for (const s of steps) expect(new Set(options(s)).size, s.id).toBe(options(s).length)
  })
})
