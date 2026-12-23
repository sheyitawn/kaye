import { useMemo, useState } from 'react'
import { build, bumpFacts, bumpModel, bumpSolved, inLoop, margins, recipePI, series, type BumpSetup } from '../engine/loops'
import { StepPanel } from './Bode'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num } from './Sliders'
import { Span } from './Span'

export interface BumpParams extends BumpSetup {
  /** What is measured, with its unit. */
  y: string
  /** After the line lies right: choose a recipe and see the loop closed. */
  tune?: { T: number; y?: [number, number]; load?: number }
}

/** A push test on the screen: lay the straight line along the steepest place, and read off what the tuning rules need. */
export function Bump({ params }: { params: BumpParams }) {
  const [line, setLine] = useState<[number, number]>(params.line)
  const [rule, setRule] = useState<'zn' | 'gentle'>('zn')
  const m = useMemo(() => ({ ...bumpModel(params), pts: bumpFacts(params).pts }), [])
  const top = m.K * params.push
  const [from, to] = [line[0], Math.max(line[1], line[0] + 0.05)]
  const steep = top / (to - from)
  const solved = bumpSolved(params, [from, to], m.K)
  const down = -Math.min(0.45 * top, Math.max(0.18 * top, steep * from * 1.1))
  const g = recipePI(rule, m)
  const time = useMemo(() => {
    if (!params.tune || !solved) return null
    const [P, C] = [build(params.plant), build({ pid: [g.kp, g.ki, 0] })]
    return { line: inLoop(P, C, params.tune.T, params.tune.load), sm: margins(series(P, C)).sm }
  }, [rule, solved])
  return (
    <div className="plot">
      <Graph x={[0, params.T]} y={[down, top * 1.12]} h={220} xLabel="s" yLabel={params.y} label={`The answer to a push. It ends at ${num(top)}.`}>
        {(f) => (
          <>
            <path d={f.path([[0, top], [params.T, top]])} stroke="var(--ink-3)" strokeWidth={1.4} strokeDasharray="5 4" />
            <path d={f.path(m.pts.filter((_, i) => i % 10 === 0).map((p) => [p[0], p[1] * params.push]))} fill="none" stroke="var(--plot-1)" strokeWidth={2.6} />
            <path d={f.path([[0, -steep * from], [to, top]])} stroke="var(--plot-2)" strokeWidth={2.2} />
            <circle cx={f.x(0)} cy={f.y(Math.max(down, -steep * from))} r={4.5} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={1.5} />
            <circle cx={f.x(from)} cy={f.y(0)} r={4.5} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={1.5} />
            {solved && <circle cx={f.x(m.t63)} cy={f.y(0.632 * top)} r={4.5} fill="var(--plot-3)" stroke="var(--surface)" strokeWidth={1.5} />}
          </>
        )}
      </Graph>
      <Span ends={[from, to]} from={0} to={params.T} snap={params.T / 200} move={setLine} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            <b>{num(from)} s</b> wait
          </span>
          <span>
            <b>{num((steep * from) / params.push, 4)}</b> a: depth on the left, per unit of push
          </span>
          {solved && (
            <span>
              <b>{num(m.K, 2)}</b> gain, <b>{num(m.T, 1)} s</b> time constant
            </span>
          )}
        </div>
      </div>
      {time && params.tune && (
        <>
          <div className="row center">
            <div className="segmented" role="group" aria-label="Recipe">
              <button type="button" aria-pressed={rule === 'zn'} onClick={() => setRule('zn')}>
                Ziegler–Nichols
              </button>
              <button type="button" aria-pressed={rule === 'gentle'} onClick={() => setRule('gentle')}>
                gentler
              </button>
            </div>
          </div>
          <StepPanel line={time.line} T={params.tune.T} y={params.tune.y ?? [0, 2]} load={params.tune.load} />
          <div className="plot-read">
            <div>
              <span>
                <b>{num(g.kp)}</b> kp
              </span>
              <span>
                <b>{num(g.ki)}</b> ki
              </span>
              <span>
                <b>{num(time.sm)}</b> distance to −1
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
