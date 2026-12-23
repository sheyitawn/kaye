import { useMemo, useState } from 'react'
import { standAt, standSolved, type StandSetup } from '../engine/steerPics'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type StandParams = Omit<StandSetup, 'sliders'> & { sliders: Slider[]; read: ('force' | 'lean' | 'settle' | 'back')[]; /** Show the force as well. */ order?: boolean }
const [ON, TWO] = ['var(--plot-1)', 'var(--plot-2)']

/** A robot on two wheels that carries a parcel on a pole. */
export function Stand({ params }: { params: StandParams }) {
  const [set, setSet] = useState(() => startValues(params.sliders))
  const s = useMemo(() => standAt(params, set), [params, set])
  const [t, bar] = useFilm(params.T, 1, 0)
  const now = s.run[Math.min(s.run.length - 1, Math.round((t / params.T) * (s.run.length - 1)))]
  const span = Math.max(2.4, Math.abs(s.wish) + 1.6, ...s.run.map((q) => Math.abs(q.x) + 1)), k = Math.min(56, 300 / (span + 1.2))
  const x0 = s.wish ? 60 : 170, floor = 150, px = Math.max(14, Math.min(326, x0 + now.x * k)), a = (now.lean * Math.PI) / 180
  const [hx, hy] = [px + Math.sin(a) * 92, floor - 14 - Math.cos(a) * 92]
  const T: [number, number] = [0, params.T], line = (f: (q: (typeof s.run)[0]) => number) => s.run.filter((_, i) => i % 4 === 0).map((q): Pt => [q.t, f(q)])
  const [lowX, highX] = [Math.min(-0.2, ...s.run.map((q) => q.x)), Math.max(0.2, s.wish * 1.1, ...s.run.map((q) => q.x))]
  const mostLean = Math.max(5, Math.min(95, s.mostLean * 1.1))
  return (
    <div className="plot">
      <svg viewBox="0 0 340 170" role="img" aria-label={`Lean ${num(now.lean, 0)} degrees, place ${num(now.x, 1)} metres`}>
        <path d={`M0,${floor}H340`} stroke="var(--ink-3)" strokeWidth={2} />
        {s.wish !== 0 && <path d={`M${x0 + s.wish * k},${floor}v-34l14,7l-14,7`} fill="none" stroke="var(--plot-3)" strokeWidth={2.4} />}
        <path d={`M${px},${floor - 14}L${hx},${hy}`} stroke="var(--ink-2)" strokeWidth={5} strokeLinecap="round" />
        <rect x={hx - 15} y={hy - 22} width={30} height={24} rx={4} fill={TWO} transform={`rotate(${now.lean} ${hx} ${hy})`} />
        <circle cx={px} cy={floor - 14} r={14} fill={ON} />
        <circle cx={px} cy={floor - 14} r={5} fill="var(--surface)" />
        {Math.abs(now.F) > 1 && <path d={`M${px},${floor + 11}h${Math.sign(now.F) * Math.max(8, Math.min(70, Math.abs(now.F) * 0.45))}`} stroke="var(--plot-3)" strokeWidth={5} strokeLinecap="round" />}
      </svg>
      {bar}
      <Graph x={T} y={[-mostLean, mostLean]} h={112} yLabel="lean, degrees" xLabel="s" label="Lean over time">
        {(g) => (<g fill="none"><path d={g.path(line((q) => q.lean))} stroke={TWO} strokeWidth={2.2} /><path d={g.path([[t, -mostLean], [t, mostLean]])} stroke="var(--ink-3)" strokeDasharray="3 3" /></g>)}
      </Graph>
      <Graph x={T} y={[lowX, highX]} h={112} yLabel="place, m" xLabel="s" label="Place over time">
        {(g) => (<g fill="none"><path d={g.path([[0, s.wish], [params.T, s.wish]])} stroke="var(--plot-3)" strokeDasharray="5 4" /><path d={g.path(line((q) => q.x))} stroke={ON} strokeWidth={2.2} /></g>)}
      </Graph>
      {params.order && (
        <Graph x={T} y={[Math.min(-20, ...s.run.map((q) => q.F)) * 1.05, Math.max(20, ...s.run.map((q) => q.F)) * 1.05]} h={104} yLabel="force, N" xLabel="s" label="Force of the wheels">
          {(g) => <path d={g.path(line((q) => q.F))} fill="none" stroke="var(--plot-3)" strokeWidth={2} />}
        </Graph>
      )}
      <Sliders sliders={params.sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={standSolved(params, set)} />
        <div>
          {s.fell ? <span>It <b>falls over</b> after {num(s.fellAt, 1)} s</span> : (
            <>
              {params.read.includes('force') && <span>largest force <b>{num(s.force, 0)} N</b></span>}
              {params.read.includes('lean') && <span>leans up to <b>{num(s.mostLean, 0)}°</b></span>}
              {params.read.includes('settle') && <span>calm after <b>{Number.isFinite(s.settle) ? `${num(s.settle, 1)} s` : '–'}</b></span>}
              {params.read.includes('back') && <span>first rolls back <b>{num(s.back * 100, 0)} cm</b></span>}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
