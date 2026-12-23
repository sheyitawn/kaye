import { useState } from 'react'
import { acidAt, acidSolved, type AcidSetup } from '../engine/fat'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

/** room: a temperature to compare with. */
export type AcidParams = Omit<AcidSetup, 'sliders'> & { sliders: Slider[]; room?: number }
const U = 13.6, LOW = -60, HIGH = 80
/** One fatty acid: its chain, its double bonds and what they do to the temperature at which it melts. */
export function Acid({ params: p }: { params: AcidParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders)), { bonds, bent, code, name, melt, pts, out } = acidAt(p, vals), room = p.room ?? 30
  // The acid group sits one bond further on; the whole chain with it is scaled to fit above the thermometer.
  const [e, b] = [pts.at(-1)!, pts.at(-2)!], len = Math.hypot(e[0] - b[0], e[1] - b[1]), all = [...pts, [e[0] + ((e[0] - b[0]) * 1.1) / len, e[1] + ((e[1] - b[1]) * 1.1) / len]]
  const [x0, x1, y0, y1] = [Math.min(...all.map((q) => q[0])), Math.max(...all.map((q) => q[0])), Math.min(...all.map((q) => q[1])), Math.max(...all.map((q) => q[1]))]
  const k = Math.min(U, 290 / (x1 - x0), 122 / Math.max(0.1, y1 - y0)), at = ([x, y]: [number, number]) => [170 + (x - (x0 + x1) / 2) * k, 80 + (y - (y0 + y1) / 2) * k]
  const P = pts.map(at), end = P.at(-1)!, prev = P.at(-2)!, d = Math.hypot(end[0] - prev[0], end[1] - prev[1]), out1 = [end[0] + ((end[0] - prev[0]) * 15) / d, end[1] + ((end[1] - prev[1]) * 15) / d], t = (v: number) => 20 + (300 * (v - LOW)) / (HIGH - LOW)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 214" role="img" aria-label={`${out.c} carbons, ${bonds.length} double bonds, ${bent ? 'bent' : 'straight'}${name ? `: ${name}` : ''}`}>
        <path d={P.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('')} fill="none" stroke="var(--plot-1)" strokeWidth={3.4} strokeLinejoin="round" strokeLinecap="round" />
        {bonds.map((b) => { const [A, B] = [P[b - 1], P[b]], l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = [(-(B[1] - A[1]) * 5) / l, ((B[0] - A[0]) * 5) / l]; return <path key={b} d={`M${A[0] + n[0]},${A[1] + n[1]}L${B[0] + n[0]},${B[1] + n[1]}`} stroke="var(--plot-2)" strokeWidth={3} strokeLinecap="round" /> })}
        {P.map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={2.6} fill="var(--ink)" />)}
        <circle cx={out1[0]} cy={out1[1]} r={10} fill="var(--red)" /><text x={out1[0]} y={out1[1] + 3.6} textAnchor="middle" fontSize={9.5} fontWeight={800} fill="#fff">acid</text>
        <circle cx={P[0][0]} cy={P[0][1]} r={5.5} fill="none" stroke="var(--ink-2)" strokeWidth={1.8} />
        <path d={`M20,186H320`} stroke="var(--edge)" strokeWidth={5} strokeLinecap="round" />
        <path d={`M${t(room)},176V196`} stroke="var(--ink-2)" strokeWidth={1.6} /><text x={t(room)} y={208} textAnchor="middle" className="svg-text" fontSize={10.5}>kitchen {room} °C</text>
        <text x={20} y={208} className="svg-text" fontSize={10.5}>{num(LOW, 0)} °C</text><text x={320} y={208} textAnchor="end" className="svg-text" fontSize={10.5}>{HIGH} °C</text>
        {melt !== undefined && <><circle cx={t(melt)} cy={186} r={7} fill={melt > room ? 'var(--plot-2)' : 'var(--plot-1)'} stroke="var(--surface)" strokeWidth={2} /><text x={Math.min(300, Math.max(40, t(melt)))} y={171} textAnchor="middle" className="svg-text" fontSize={11.5} fontWeight={700}>melts at {num(melt, 0)} °C</text></>}
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-2)' }} />double bond</span><span><i style={{ background: 'transparent', border: '2px solid var(--ink-2)', width: 9, height: 9, borderRadius: 5 }} />the far end</span></div>
      <p className="center small" style={{ margin: '6px 0' }}><strong>{code.replace('n-', 'n−')}</strong>{name ? ` · ${name}` : ' · no name in our list'}{melt !== undefined ? ` · ${melt > room ? 'solid' : 'liquid'} in the kitchen` : ''}</p>
      <Readout p={p} out={out} vals={vals} onVals={setVals} solved={p.goal ? acidSolved(p, vals) : undefined} />
    </div>
  )
}
