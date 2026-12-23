import { useState } from 'react'
import { at, build, response, size, sweepOff, type SweepSetup } from '../engine/loops'
import type { Pt } from '../engine/plotModels'
import { play } from '../ui/sound'
import { FrPanel, power } from './Bode'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { Sliders, num, startValues, type Slider } from './Sliders'

export interface SweepParams extends SweepSetup {
  sliders?: Slider[]
  /** Gains shown, as powers of ten, and the lowest phase. */
  gain: [number, number]
  low?: number
  names?: [string, string]
}


/** Shake a system at one rhythm after another, note what comes out, then lay a model over the notes. */
export function Sweep({ params }: { params: SweepParams }) {
  const [lw, setLw] = useState(params.w[0])
  const [dots, setDots] = useState<number[]>([])
  const [vals, setVals] = useState<Record<string, number>>(() => startValues(params.sliders ?? []))
  const w = 10 ** lw
  const g = build(params.truth)
  const fr = response(g, 10 ** params.w[0], 10 ** params.w[1], 400)
  const here = fr[Math.round(((lw - params.w[0]) / (params.w[1] - params.w[0])) * 400)]
  const z = at(g, [0, w])
  const T = (3 * 2 * Math.PI) / w
  const need = params.goal?.dots ?? 5
  // Notes that sit on top of each other tell nothing new.
  const spread = (list: number[]) => [...list].sort((a, b) => a - b).filter((v, i, s) => i === 0 || v - s[i - 1] > 0.12).length
  const enough = spread(dots) >= need
  const fit = params.model && enough
  const off = fit ? sweepOff(params, vals) : Infinity
  const solved = !!params.goal && enough && (params.goal.off === undefined || off <= params.goal.off)
  const model = fit ? response(build(params.model, vals), 10 ** params.w[0], 10 ** params.w[1], 200) : null
  const at400 = (x: number) => fr[Math.round(((x - params.w[0]) / (params.w[1] - params.w[0])) * 400)]
  const high = Math.max(1, size(z)) * 1.15
  const low = params.low ?? -270
  const [inName, outName] = params.names ?? ['the order', 'the answer']
  return (
    <div className="plot">
      <div className="plot-legend">
        <span>
          <i style={{ background: 'var(--ink-3)' }} />
          {inName}
        </span>
        <span>
          <i style={{ background: 'var(--plot-1)' }} />
          {outName}
        </span>
      </div>
      <Graph x={[0, T]} y={[-high, high]} h={140} xLabel="s" label={`Shaken at ${num(w)} radians per second: ${num(size(z), 3)} times as large, ${num(-here.p, 0)}° late.`}>
        {(f) => (
          <>
            <path d={f.path(trace((t) => Math.sin(w * t), 0, T, 240))} fill="none" stroke="var(--ink-3)" strokeWidth={2} strokeDasharray="5 4" />
            <path d={f.path(trace((t) => size(z) * Math.sin(w * t + Math.atan2(z[1], z[0])), 0, T, 240))} fill="none" stroke="var(--plot-1)" strokeWidth={2.4} />
          </>
        )}
      </Graph>
      <label className="plot-slider">
        <span className="row between small">
          <span>Shake it at</span>
          <strong>{num(w, w < 1 ? 2 : 1)} rad/s</strong>
        </span>
        <input type="range" min={params.w[0]} max={params.w[1]} step={0.05} value={lw} onChange={(e) => setLw(Number(e.target.value))} />
      </label>
      <div className="row center" style={{ gap: 12 }}>
        <span className="small">
          gain <b>{num(here.g, here.g < 0.1 ? 3 : 2)}</b>, phase <b>{num(here.p, 0)}°</b>
        </span>
        <button type="button" className="btn small" onClick={() => { play('tap'); if (!dots.some((d) => Math.abs(d - lw) < 0.02)) setDots([...dots, lw]) }}>
          Note it down
        </button>
      </div>
      <FrPanel w={params.w} y={params.gain} h={160} name="Gain" labels={Array.from({ length: params.gain[1] - params.gain[0] + 1 }, (_, i) => params.gain[0] + i).map((n) => ({ v: n, text: power(n), strong: n === 0 }))} cursor={w} label={`Your notes of the gain: ${dots.map((d) => `${num(at400(d).g, 3)} at ${num(10 ** d)}`).join(', ') || 'none yet'}.`}>
        {(f) => (
          <>
            {model && <path d={f.path(model.map((p): Pt => [p.w, Math.log10(p.g)]))} fill="none" stroke="var(--plot-2)" strokeWidth={2.2} />}
            {dots.map((d) => <circle key={d} cx={f.x(10 ** d)} cy={f.y(Math.log10(at400(d).g))} r={5} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={1.5} />)}
          </>
        )}
      </FrPanel>
      <FrPanel w={params.w} y={[low, 0]} h={140} name="Phase" last labels={Array.from({ length: Math.round(-low / 90) + 1 }, (_, i) => low + 90 * i).map((v) => ({ v, text: `${num(v, 0)}°` }))} cursor={w} label={`Your notes of the phase: ${dots.map((d) => `${num(at400(d).p, 0)}° at ${num(10 ** d)}`).join(', ') || 'none yet'}.`}>
        {(f) => (
          <>
            {model && <path d={f.path(model.map((p): Pt => [p.w, p.p]))} fill="none" stroke="var(--plot-2)" strokeWidth={2.2} />}
            {dots.map((d) => <circle key={d} cx={f.x(10 ** d)} cy={f.y(at400(d).p)} r={5} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={1.5} />)}
          </>
        )}
      </FrPanel>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal && !enough ? { text: `${params.goal.text} Notes so far: ${spread(dots)} of ${need}.` } : params.goal} solved={solved} />
      </div>
      {fit && <Sliders sliders={params.sliders ?? []} values={vals} onChange={setVals} />}
      {dots.length > 0 && (
        <div className="row center">
          <button type="button" className="btn small ghost" onClick={() => setDots([])}>
            Clear the notes
          </button>
        </div>
      )}
    </div>
  )
}
