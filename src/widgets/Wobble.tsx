import { useMemo, useState } from 'react'
import type { Vec } from '../engine/plane'
import { hop, orderFor, poseOf, probeAt, sail, wobbleAt, wobbleSolved, type Pose, type WobbleSetup } from '../engine/where'
import { Board, mapper } from './Board'
import { Goal } from './Goal'
import { Craft, Guesses, Quays } from './Quays'
import { num, Sliders, startValues, type Slider } from './Sliders'

type Read = 'along' | 'across' | 'turn' | 'left' | 'beyond' | 'need' | 'odd'
export type WobbleParams = Omit<WobbleSetup, 'sliders'> & { sliders?: Slider[]; read?: Read[] }
const deg = Math.PI / 180

/** Where a boat may be after an order it didn't follow exactly, or which order would have led to a place. */
export function Wobble({ params }: { params: WobbleParams }) {
  const { r, kind, map, probe, read = ['along', 'across'] } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [spot, setSpot] = useState<Vec>(probe ? [probe[0], probe[1]] : [0, 0])
  const w = useMemo(() => wobbleAt(params, set), [params, set]), m = mapper(r)
  const to: Pose | undefined = probe && [spot[0], spot[1], (set.end ?? probe[2]) * deg], q = to && probeAt(params, set, to)
  const line = (pts: Pose[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${m.x(p[0]).toFixed(1)},${m.y(p[1]).toFixed(1)}`).join('')
  const part = (from: Pose, [a, b, c]: number[], k: number): Pose => (kind === 'order' ? sail(from, a, b * deg, c * k) : hop(from, a * deg, b * k, 0))
  const way = (from: Pose, leg: number[]) => line(Array.from({ length: 25 }, (_, i) => part(from, leg, i / 24)))
  const need = to && (kind === 'order' ? (({ v, w: turn }) => [v, turn / deg, w.legs[0][2]])(orderFor(w.plan[0], to, w.legs[0][2])) : q!.need)
  const unit = kind === 'order' ? ['m/s', '°/s', '°/s'] : ['°', 'm', '°'], wide = (v: number) => (Number.isFinite(v) ? (v > 99 ? 'over 99' : num(v, 1)) : '–')
  const say: Record<Read, [string, string]> = {
    along: ['spread ahead', `${num(w.along, 1)} m`], across: ['spread sideways', `${num(w.across, 1)} m`], turn: ['spread of the heading', `${num(w.turn, 0)}°`],
    left: ['guesses left', `${num(w.left, 0)}%`], beyond: ['behind the quay', `${num(w.beyond, 0)}%`],
    need: ['order needed', q ? q.need.map((v, i) => `${num(v, 1)}${unit[i] === '°' ? '' : ' '}${unit[i]}`).join(', ') : '–'], odd: ['spreads off, all in all', q ? wide(q.odd) : '–'],
  }
  return (
    <div className="plot">
      <Board r={r} snap={0.5} handles={probe && !params.still ? [{ name: 'the place to judge', at: spot, color: 'var(--plot-2)', move: setSpot }] : []} label={`${w.pts.length} guesses after the move, spread by ${num(w.along, 1)} metres ahead and ${num(w.across, 1)} metres sideways`}>
        {map && <Quays map={map} m={m} />}
        {!probe && w.clouds.map((c, i) => <Guesses key={i} pts={c} m={m} r={r} opacity={i === w.clouds.length - 1 ? 0.6 : 0.3} />)}
        <path d={w.legs.map((l, i) => way(w.plan[i], l)).join('')} fill="none" stroke="var(--ink-3)" strokeWidth={2} strokeDasharray="5 4" />
        {need && <path d={way(w.plan[0], need)} fill="none" stroke="var(--plot-2)" strokeWidth={2.2} />}
        <Craft at={poseOf(params.start)} m={m} />
        <Craft at={w.plan.at(-1)!} m={m} ghost />
        {to && <Craft at={to} m={m} color="var(--plot-2)" size={1.25} />}
      </Board>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink)' }} />start</span>
        <span><i style={{ background: 'var(--ink-3)' }} />{kind === 'order' ? 'the order, followed exactly' : 'the log, taken at its word'}</span>
        {probe ? <span><i style={{ background: 'var(--plot-2)' }} />the place to judge</span> : <span><i style={{ background: 'var(--plot-1)', borderRadius: 9, width: 8, height: 8 }} />guesses</span>}
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={wobbleSolved(params, set, to)} />
        <div>{read.map((k) => <span key={k}>{say[k][0]} <b>{say[k][1]}</b></span>)}</div>
      </div>
    </div>
  )
}
