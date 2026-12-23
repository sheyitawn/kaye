import { useState } from 'react'
import { farOut, shuffleOnce, shuffleReal, type ShuffleSetup } from '../engine/studies'
import { ticks } from '../engine/plotModels'
import { Goal } from './Goal'
import { num, withUnit } from './Sliders'

export type ShuffleParams = ShuffleSetup & { most: number }
const [FLOOR, N] = [132, 41]
/** If the names on the two sides meant nothing, how often would shuffling them give a difference like the real one? */
export function Shuffle({ params: p }: { params: ShuffleParams }) {
  const [s, setS] = useState({ n: 0, far: 0, last: NaN, bins: Array<number>(N).fill(0) }), real = shuffleReal(p), d = p.digits ?? 2, X = (v: number) => 170 + (158 * Math.max(-p.most, Math.min(p.most, v))) / p.most, top = Math.max(1, ...s.bins), w = 316 / N
  const go = (k: number) => setS((o) => { const bins = [...o.bins]; let { far, last } = o; for (let i = 0; i < k; i++) { last = shuffleOnce(p, Math.random); if (farOut(last, real)) far++; bins[Math.max(0, Math.min(N - 1, Math.floor(((X(last) - 12) / 316) * N)))]++ } return { n: o.n + k, far, last, bins } })
  return (
    <div className="plot">
      <svg viewBox="0 0 340 168" role="img" aria-label={`${s.n} shuffles, ${s.far} at least as far out as the real difference`}>
        {[1, -1].map((k) => { const x = X(k * Math.abs(real)); return <rect key={k} x={k > 0 ? x : 12} y={22} width={k > 0 ? 328 - x : x - 12} height={FLOOR - 22} fill="var(--plot-1)" opacity={0.12} /> })}
        {s.bins.map((c, i) => { const h = (100 * c) / top, x = 12 + i * w, out = Math.abs(((i + 0.5) / N) * 2 - 1) * p.most >= Math.abs(real); return c > 0 && <rect key={i} x={x + 0.5} y={FLOOR - h} width={w - 1} height={h} fill={out ? 'var(--plot-1)' : 'var(--ink-3)'} /> })}
        <path d={`M12,${FLOOR}H328`} stroke="var(--edge)" />
        <path d={`M${X(real)},18V${FLOOR + 5}`} stroke="var(--ink)" strokeWidth={2.4} />
        <text x={X(real)} y={13} textAnchor={X(real) > 240 ? 'end' : X(real) < 100 ? 'start' : 'middle'} className="svg-text" fontSize={11} fontWeight={800}>the real difference {withUnit(num(real, d), p.unit)}</text>
        {ticks(-p.most, p.most, 4).map((v) => <text key={v} x={X(v)} y={FLOOR + 17} textAnchor="middle" className="svg-text" fontSize={11}>{num(v, d)}</text>)}
        <text x={170} y={FLOOR + 33} textAnchor="middle" className="svg-text" fontSize={11}>{p.names[0]} less {p.names[1]}, {p.unit}, labels shuffled</text>
      </svg>
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        {[1, 100, 1000].map((k) => <button key={k} type="button" className="btn small" onClick={() => go(k)}>{k === 1 ? 'Shuffle once' : `${k.toLocaleString('en')} times`}</button>)}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={!!p.goal && s.n >= p.goal.times} />
        <div><span>shuffles <b>{s.n}</b></span>{s.n > 0 && <span>last one <b>{withUnit(num(s.last, d), p.unit)}</b></span>}<span>as far out or further <b>{s.n ? `${num((100 * s.far) / s.n, s.n < 100 ? 0 : 1)}%` : '–'}</b></span></div>
      </div>
    </div>
  )
}
