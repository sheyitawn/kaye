import { useState } from 'react'
import { watchdogAt } from '../engine/trust'
import type { Pic } from '../engine/sea'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type WatchdogParams = Omit<Pic, 'sliders'> & { sliders?: Slider[] }
/** Signs of life feed the watchdog. If it hears nothing for too long, it barks. */
export function Watchdog({ params: p }: { params: WatchdogParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, heard, barks, real, out } = watchdogAt(p, vals), [t, film] = useFilm(s.T, 2, s.T), x = (v: number) => 8 + (324 * v) / s.T, top = 40, low = 102, y = (v: number) => low - ((low - top) * Math.min(v, s.wait)) / s.wait
  const rise = heard.filter((h) => h <= t).map((h, i, l) => { const to = Math.min(l[i + 1] ?? t, t), peak = Math.min(to, h + s.wait); return `M${x(h)},${low}L${x(peak)},${y(peak - h)}${peak < to ? `H${x(to)}` : ''}V${low}` }).join(''), all = [...barks, ...(real <= s.T ? [real] : [])].filter((b) => b <= t)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 142" role="img" aria-label={`${barks.length} false alarms, the real one after ${num(s.wait, 1)} seconds of silence`}>
        <path d={`M8,${top}H332`} stroke="var(--red)" strokeWidth={1.4} strokeDasharray="5 4" /><text x={332} y={top - 14} textAnchor="end" className="svg-text" fontSize={11}>it barks at {String(Number(s.wait.toFixed(2)))} s of silence</text>
        <path d={rise} fill="none" stroke="var(--plot-1)" strokeWidth={1.8} />
        <path d={`M8,${low}H332`} stroke="var(--edge)" />
        {heard.filter((h) => h <= t).map((h) => <path key={h} d={`M${x(h)},${low + 2}v10`} stroke="var(--plot-2)" strokeWidth={2} />)}
        {t >= s.dies && <><path d={`M${x(s.dies)},${top - 4}V${low + 14}`} stroke="var(--ink)" strokeWidth={1.4} /><text x={x(s.dies)} y={low + 26} textAnchor="middle" className="svg-text" fontSize={11}>the program dies</text></>}
        {all.map((b) => <g key={b}><circle cx={x(b)} cy={top} r={6.5} fill={b === real ? 'var(--red)' : 'var(--gold)'} stroke="var(--surface)" strokeWidth={1.6} /></g>)}
        <text x={8} y={low + 26} className="svg-text" fontSize={11}>signs of life</text>
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--plot-1)' }} />silence so far</span><span><i style={{ background: 'var(--gold)' }} />false alarm</span><span><i style={{ background: 'var(--red)' }} />real alarm</span></div>
      {film}
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
