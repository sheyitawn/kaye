import { useState } from 'react'
import { ACTS, arriving, bloodSolved, bloodStart, bloodTurn, type Act, type Blood, type PancreasSetup } from '../engine/sugar'
import { Goal } from './Goal'
import { num } from './Sliders'

const SAY: Record<Act, string> = { wait: 'wait', some: 'some insulin', lots: 'a lot of insulin', glucagon: 'glucagon' }
const [L, R, T, B, FOOT] = [30, 334, 12, 168, 206]
/** You are the pancreas: a quarter of an hour per tap, and every order works late. */
export function Pancreas({ params: p }: { params: PancreasSetup }) {
  const [past, setPast] = useState<Blood[]>([bloodStart()]), s = past.at(-1)!, end = p.turns * 15, solved = bloodSolved(p, s), over = s.k >= p.turns
  const top = Math.max(200, Math.ceil(Math.max(...s.line) / 50) * 50), x = (t: number) => L + ((R - L) * t) / end, y = (g: number) => B - ((B - T) * (g - 40)) / (top - 40), come = Array.from({ length: p.turns }, (_, k) => Array.from({ length: 15 }, (_, i) => arriving(p.meals, k * 15 + i)).reduce((a, b) => a + b, 0)), most = Math.max(...come, 1)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 222" role="img" aria-label={`Blood sugar now ${Math.round(s.G)}, after ${s.k * 15} minutes`}>
        <rect x={L} y={y(p.band[1])} width={R - L} height={y(p.band[0]) - y(p.band[1])} fill="var(--soft-blue)" />
        {p.walk && <><rect x={x(p.walk[0])} y={T} width={x(p.walk[1]) - x(p.walk[0])} height={B - T} fill="var(--plot-3)" opacity={0.16} /><text x={x((p.walk[0] + p.walk[1]) / 2)} y={T + 11} textAnchor="middle" className="svg-text" fontSize={10.5} fontWeight={700}>a brisk walk</text></>}
        {[...p.band, top].map((g) => <g key={g}><text x={L - 5} y={y(g) + 3.5} textAnchor="end" className="svg-text" fontSize={10}>{g}</text><path d={`M${L},${y(g)}H${R}`} stroke="var(--line)" /></g>)}
        <path d={s.line.map((g, i) => `${i ? 'L' : 'M'}${x(i * 5).toFixed(1)},${y(g).toFixed(1)}`).join('')} fill="none" stroke="var(--plot-1)" strokeWidth={2.4} strokeLinejoin="round" />
        <circle cx={x(s.k * 15)} cy={y(s.G)} r={6} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={2} />
        {come.map((g, k) => <rect key={k} x={x(k * 15) + 1.5} y={FOOT - (28 * g) / most} width={x(15) - L - 3} height={(28 * g) / most} rx={2} fill="var(--gold)" opacity={k < s.k ? 0.35 : 1} />)}
        <path d={`M${L},${FOOT}H${R}`} stroke="var(--edge)" />
        {Array.from({ length: Math.floor(end / 60) + 1 }, (_, h) => <text key={h} x={x(h * 60)} y={219} textAnchor="middle" className="svg-text" fontSize={10}>{h} h</text>)}
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-1)' }} />blood sugar, mg/dl</span><span><i style={{ background: 'var(--gold)', width: 10, height: 10 }} />glucose from the meal</span></div>
      <div className="chips" style={{ margin: '10px 0' }} role="group" aria-label="Your order for the next quarter of an hour">{(p.acts ?? ACTS).map((a) => <button key={a} type="button" className="chip" disabled={over} onClick={() => setPast([...past, bloodTurn(s, a, p)])}>{SAY[a]}</button>)}</div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        <div><span>now <b>{num(s.G, 0)}</b></span><span>too high <b>{s.high} min</b></span><span>too low <b>{s.low} min</b></span></div>
        {over && !solved && <div><span>{s.low ? 'Too low: insulin goes on working after you stop.' : 'Too high: the order has to come before the peak.'}</span></div>}
      </div>
      <div className="row" style={{ gap: 8, marginTop: 10 }}>
        <button type="button" className="btn small ghost" disabled={past.length < 2} onClick={() => setPast(past.slice(0, -1))}>Take it back</button>
        <button type="button" className="btn small ghost" disabled={past.length < 2} onClick={() => setPast([bloodStart()])}>Start again</button>
      </div>
    </div>
  )
}
