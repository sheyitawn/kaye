import { useState } from 'react'
import { phi } from '../engine/curves'
import { bellsAt, bellsSolved, type BellsSetup } from '../engine/filters'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { num, Sliders, startValues, withUnit, type Slider } from './Sliders'

export type BellsParams = Omit<BellsSetup, 'sliders'> & { sliders?: Slider[]; names: [string, string]; unit: string; digits?: number }
const [A, B, C] = ['var(--plot-2)', 'var(--plot-3)', 'var(--plot-1)']

/** Two bells about the same thing, multiplied. With a line to slide: point by point. */
export function Bells({ params }: { params: BellsParams }) {
  const { from, to, unit, names, digits = 2 } = params
  const byHand = params.start !== undefined
  const [set, setSet] = useState(() => startValues(params.sliders ?? []))
  const [x, setX] = useState(params.start ?? 0)
  const [seen, setSeen] = useState<[number, number]>([x, x])
  const { a, b, c, trust } = bellsAt(params, set)
  const bell = ({ m, s }: { m: number; s: number }) => (v: number) => phi((v - m) / s) / s
  const [fa, fb, fc] = [bell(a), bell(b), bell(c)]
  const top = 1.12 * Math.max(fa(a.m), fb(b.m), fc(c.m))
  const move = (v: number) => { setX(v); setSeen([Math.min(seen[0], v), Math.max(seen[1], v)]) }
  const solved = bellsSolved(params, set, byHand ? x : undefined)
  const all = !byHand || solved
  return (
    <div className="plot">
      <Graph x={[from, to]} y={[0, top]} h={214} label={`${names[0]}: ${num(a.m, 1)} with spread ${num(a.s, 1)}. ${names[1]}: ${num(b.m, 1)} with spread ${num(b.s, 1)}. Together: ${num(c.m, 2)} with spread ${num(c.s, 2)}`} handle={byHand ? { name: 'where the heights are read', at: [x, 0], color: 'var(--ink)', snap: params.snap, move } : undefined}>
        {(g) => (
          <g fill="none">
            <path d={g.path(trace(fc, all ? from : seen[0], all ? to : seen[1]))} stroke={C} strokeWidth={3} />
            {all && <path d={`${g.path(trace(fc, from, to))}Z`} fill={C} fillOpacity={0.16} />}
            <path d={g.path(trace(fa, from, to))} stroke={A} strokeWidth={2} />
            <path d={g.path(trace(fb, from, to))} stroke={B} strokeWidth={2} />
            {byHand && (
              <>
                <path d={`M${g.x(x)},${g.y(0)}V${g.y(Math.max(fa(x), fb(x), fc(x)))}`} stroke="var(--ink-3)" strokeDasharray="4 4" />
                {([[fa, A], [fb, B], [fc, C]] as const).map(([f, color]) => <circle key={color} cx={g.x(x)} cy={g.y(f(x))} r={4.5} fill={color} stroke="var(--surface)" strokeWidth={1.5} />)}
              </>
            )}
          </g>
        )}
      </Graph>
      <div className="plot-legend">
        <span><i style={{ background: A }} />{names[0]}</span>
        <span><i style={{ background: B }} />{names[1]}</span>
        <span><i style={{ background: C }} />{byHand ? 'product, stretched' : 'together'}</span>
      </div>
      <Sliders sliders={params.sliders ?? []} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        {byHand && (
          <div>
            <span>at <b>{withUnit(num(x, 1), unit)}</b></span>
            <span><b>{num(fa(x), 3)}</b> × <b>{num(fb(x), 3)}</b> = <b>{num(fa(x) * fb(x), 4)}</b></span>
          </div>
        )}
        {all && (
          <div>
            <span>together <b>{withUnit(num(c.m, digits), unit)}</b></span>
            <span>spread <b>{withUnit(num(c.s, digits), unit)}</b></span>
            {!byHand && <span>weight of the {names[1]} <b>{num(100 * trust, 0)}%</b></span>}
          </div>
        )}
      </div>
    </div>
  )
}
