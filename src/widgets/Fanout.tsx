import { useState } from 'react'
import { fanoutAt, RAD, vel, type FanoutSetup } from '../engine/road'
import { Arrow, Board, mapper } from './Board'
import { Craft } from './Quays'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type FanoutParams = Omit<FanoutSetup, 'sliders'> & { sliders?: Slider[] }

/** A handful of plans, driven to the end in the computer, and the cheapest one. */
export function Fanout({ params }: { params: FanoutParams }) {
  const { r, at = [0, 0], own, hers } = params, [vals, setVals] = useState(() => startValues(params.sliders ?? [])), { s, plans, best, out } = fanoutAt(params, vals), m = mapper(r), X = (e: number) => m.x(e - at[0]), Y = (n: number) => m.y(n - at[1]), end = Math.max(...plans.map((q) => Math.min(q.J, 12)))
  const speeds = [1, 0.5, 0], cols = plans.length / 3, k = 304 / cols
  return (
    <div className="plot">
      <Board r={r} snap={1} bare handles={[]} label={`The cheapest plan turns by ${num(best.turn, 0)} degrees at ${num(100 * best.slow, 0)} percent speed`}>
        {plans.map((q, i) => <path key={i} d={`M${q.path.map(([e, n]) => `${X(e).toFixed(1)},${Y(n).toFixed(1)}`).join('L')}`} fill="none" stroke={q.d < s.safe ? 'var(--plot-1)' : q.breach ? 'var(--plot-3)' : 'var(--ink-3)'} strokeOpacity={0.55} strokeWidth={1.3} />)}
        {hers.map((h, i) => { const [x, y] = vel(h), to: [number, number] = [h[0] - at[0] + x * s.T, h[1] - at[1] + y * s.T], f = Math.min(1, ...to.map((v, j) => (v === [h[0] - at[0], h[1] - at[1]][j] ? 1 : Math.abs(((v > 0 ? 0.97 : -0.97) * r - [h[0] - at[0], h[1] - at[1]][j]) / (v - [h[0] - at[0], h[1] - at[1]][j]))))); return <g key={i}><Arrow r={r} from={[h[0] - at[0], h[1] - at[1]]} to={[h[0] - at[0] + x * s.T * f, h[1] - at[1] + y * s.T * f]} color="var(--plot-2)" wide={2} /><Craft at={[h[0] - at[0], h[1] - at[1], h[2] * RAD]} m={m} color="var(--plot-2)" size={1.4} /></g> })}
        <path d={`M${best.path.map(([e, n]) => `${X(e).toFixed(1)},${Y(n).toFixed(1)}`).join('L')}`} fill="none" stroke="var(--ink)" strokeWidth={3.6} strokeLinecap="round" />
        <Craft at={[own[0] - at[0], own[1] - at[1], own[2] * RAD]} m={m} />
      </Board>
      <svg viewBox="0 0 340 104" role="img" aria-label="The price of every plan: a row for each speed, a column for each turn">
        {speeds.map((v, i) => <text key={v} x={30} y={18 + i * 25} textAnchor="end" className="svg-text" fontSize={10}>{v === 1 ? 'full' : v ? 'half' : 'stop'}</text>)}
        {plans.map((q, i) => { const [row, col] = [Math.floor(i / cols), i % cols]; return <g key={i}><rect x={34 + col * k + 1} y={3 + row * 25} width={k - 2} height={23} rx={3} fill={q.d < s.safe ? 'var(--plot-1)' : q.breach ? 'var(--plot-3)' : 'var(--ink-3)'} fillOpacity={0.15 + (0.65 * Math.min(q.J, 12)) / end} stroke={q === best ? 'var(--ink)' : 'none'} strokeWidth={2.2} />{q === best && <circle cx={34 + col * k + k / 2} cy={14.5 + row * 25} r={3.6} fill="var(--ink)" />}</g> })}
        {[-90, 0, 90].map((a) => <text key={a} x={34 + ((a + 90) / 180) * cols * k} y={91} textAnchor={a > 0 ? 'end' : a < 0 ? 'start' : 'middle'} className="svg-text" fontSize={10}>{a ? `${a < 0 ? 'port ' : 'stb. '}90°` : 'straight on'}</text>)}
      </svg>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink)' }} />the cheapest plan</span>
        <span><i style={{ background: 'var(--plot-1)' }} />too close</span>
        <span><i style={{ background: 'var(--plot-3)' }} />against the rules</span>
        <span>The stronger the square, the dearer.</span>
      </div>
      <Readout p={params} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
