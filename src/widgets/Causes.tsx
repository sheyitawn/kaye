import { useMemo, useState } from 'react'
import { causeAt, causeBest, causeLog, causeRound, causeScore, causesSet, causesSolved, CAUSES, type CausesSetup } from '../engine/where'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type CausesParams = Omit<CausesSetup, 'sliders'> & { sliders?: Slider[]; /** Shows the four causes as thin curves. */ parts?: boolean; read?: ('gap' | 'shares')[] }
const NAME = { hit: 'the wall', short: 'something nearer', max: 'no echo', rand: 'anything' }

/** A log of range readings at one spot, and a curve that explains them by four causes. */
export function Causes({ params }: { params: CausesParams }) {
  const { d, max, read = ['gap'] } = params
  const [set, setSet] = useState(() => startValues(params.sliders ?? [])), [rounds, setRounds] = useState(0)
  const log = useMemo(() => causeLog(params), [params]), best = useMemo(() => causeScore(params, log, causeBest(params, log)), [params, log])
  const s = causesSet(params, set), bin = max / 50, bins = Array.from({ length: 51 }, (_, i) => log.filter((z) => Math.min(50, Math.floor(z / bin + 1e-9)) === i).length / log.length / bin)
  const top = Math.min(0.62, Math.max(...bins.slice(0, 50)) * 1.15), x = Array.from({ length: 401 }, (_, i) => (i / 400) * (max - 0.001))
  const curve = (k: number): Pt[] => x.map((z) => [z, k < 0 ? causeAt(z, d, max, s).parts.reduce((a, b) => a + b, 0) : causeAt(z, d, max, s).parts[k]])
  const { weights } = causeAt(0, d, max, s), gap = best - causeScore(params, log, s)
  return (
    <div className="plot">
      <Graph x={[0, max + bin]} y={[0, top]} h={210} yLabel="how often each reading comes, in metres" label={`${log.length} readings in front of a wall ${d} metres away, and a curve that explains them`}>
        {(g) => (
          <>
            {bins.map((v, i) => (v ? <rect key={i} x={g.x(i * bin) + 0.4} y={g.y(Math.min(v, top))} width={g.x(bin) - g.x(0) - 0.8} height={g.y(0) - g.y(Math.min(v, top))} fill="var(--plot-2)" fillOpacity={0.4} /> : null))}
            <path d={g.path([[d, 0], [d, top]])} stroke="var(--ink-3)" strokeWidth={1.4} strokeDasharray="4 4" />
            {params.parts && [0, 1, 3].map((k) => <path key={k} d={g.path(curve(k))} fill="none" stroke="var(--plot-3)" strokeWidth={1.5} strokeDasharray={k === 0 ? undefined : k === 1 ? '6 3' : '2 3'} />)}
            <path d={g.path(curve(-1))} fill="none" stroke="var(--plot-1)" strokeWidth={2.6} strokeLinejoin="round" />
            <path d={g.path([[max + bin / 2, 0], [max + bin / 2, Math.min(top, weights[2] / bin)]])} stroke="var(--plot-1)" strokeWidth={3} />
          </>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-2)', opacity: 0.5 }} />readings</span>
        <span><i style={{ background: 'var(--plot-1)' }} />the explanation</span>
        <span><i style={{ background: 'var(--ink-3)' }} />the wall on the map</span>
      </div>
      {params.round && (
        <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn small" onClick={() => { setSet({ ...set, ...causeRound(params, log, s) }); setRounds(rounds + 1) }}>One round</button>
          <button type="button" className="btn small ghost" onClick={() => { setSet(startValues(params.sliders ?? [])); setRounds(0) }}>From the start</button>
        </div>
      )}
      <Sliders sliders={params.sliders ?? []} values={{ ...s, ...set }} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={causesSolved(params, s, rounds, log, best)} />
        <div>
          {params.round && <span>rounds <b>{rounds}</b></span>}
          {read.includes('gap') && <span>worse than the best curve by <b>{num(Math.max(0, gap), 3)} bits a reading</b></span>}
          {read.includes('shares') && CAUSES.map((k, i) => <span key={k}>{NAME[k]} <b>{num(100 * weights[i], 0)}%</b></span>)}
          {read.includes('shares') && <span>spread at the wall <b>{num(s.sd, 2)} m</b></span>}
        </div>
      </div>
    </div>
  )
}
