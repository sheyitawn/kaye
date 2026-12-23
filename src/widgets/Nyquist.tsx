import { useMemo, useState } from 'react'
import { at, build, inLoop, loopReads, loopSolved, margins, response, series, size, type C, type LoopSetup } from '../engine/loops'
import { Arrow, Board, SIZE, mapper } from './Board'
import { Reads, StepPanel, type Read } from './Bode'
import { Sliders, num, startValues, type Slider } from './Sliders'

export interface NyquistParams extends LoopSetup {
  sliders?: Slider[]
  /** Half the width of the picture. */
  r: number
  /** Where the point on the curve starts, in rad/s. */
  w?: number
  /** Also the mirrored half, for frequencies below zero. */
  mirror?: boolean
  /** Draws the two margins and the shortest way to −1. */
  margins?: boolean
  step?: { y?: [number, number]; load?: number }
  read?: Read[]
}

const DEG = 180 / Math.PI

/** The loop's answer to every rhythm, as one curve in the plane, and the point −1 it has to keep away from. */
export function Nyquist({ params }: { params: NyquistParams }) {
  const [vals, setVals] = useState<Record<string, number>>(() => startValues(params.sliders ?? []))
  const [w, setW] = useState(params.w ?? 1)
  const r = params.r
  const map = mapper(r)
  const T = params.T ?? 20
  const data = useMemo(() => {
    const [P, K] = [build(params.plant, vals), build(params.ctrl, vals)]
    const l = series(P, K)
    const read = loopReads(params, vals)
    return { l, pts: response(l, 1e-3, 1e3, 1600), get: (n: string) => read(n), solved: loopSolved(params, vals), m: params.margins ? margins(l) : undefined, time: params.step ? inLoop(P, K, T, params.step.load) : undefined }
    // The lesson's settings never change while it's on screen; only the sliders do.
  }, [vals])
  const z = at(data.l, [0, w])
  const far = 3 * r
  const path = (list: C[]) => { let pen = false; return list.map((p) => { const ok = Math.abs(p[0]) < far && Math.abs(p[1]) < far; const s = ok ? `${pen ? 'L' : 'M'}${map.x(p[0]).toFixed(1)},${map.y(p[1]).toFixed(1)}` : ''; pen = ok; return s }).join('') }
  const curve = data.pts.map((p) => p.z)
  /** The point of the curve nearest to the finger, among those in the picture. */
  const go = (v: [number, number]) => {
    const near = data.pts.filter((p) => Math.abs(p.z[0]) <= r && Math.abs(p.z[1]) <= r)
    if (near.length) setW(near.reduce((a, b) => (Math.hypot(b.z[0] - v[0], b.z[1] - v[1]) < Math.hypot(a.z[0] - v[0], a.z[1] - v[1]) ? b : a)).w)
  }
  const shown: C = [Math.max(-r, Math.min(r, z[0])), Math.max(-r, Math.min(r, z[1]))]
  const m = data.m
  const spot = (x: number) => at(data.l, [0, x])
  const inside = (p: C) => Math.abs(p[0]) <= r && Math.abs(p[1]) <= r
  return (
    <div className="plot">
      <Board r={r} snap={r / 100} label="The loop’s answer to every rhythm, as a curve in the plane" handles={[{ name: 'the answer at this rhythm', at: shown, color: 'var(--plot-1)', move: go }]}>
        <circle cx={map.x(0)} cy={map.y(0)} r={map.k} fill="none" stroke="var(--ink-3)" strokeWidth={1} strokeDasharray="3 4" />
        {params.mirror && <path d={path(curve.map((p): C => [p[0], -p[1]]))} fill="none" stroke="var(--plot-1)" strokeOpacity={0.4} strokeWidth={2} strokeDasharray="5 4" />}
        <path d={path(curve)} fill="none" stroke="var(--plot-1)" strokeWidth={2.6} strokeLinejoin="round" />
        {m && Number.isFinite(m.sm) && <circle cx={map.x(-1)} cy={map.y(0)} r={m.sm * map.k} fill="var(--plot-2)" fillOpacity={0.12} stroke="var(--plot-2)" strokeWidth={1.2} />}
        {m && m.wc > 0 && inside(spot(m.wc)) && (
          <g>
            <circle cx={map.x(spot(m.wc)[0])} cy={map.y(spot(m.wc)[1])} r={5} fill="var(--plot-3)" stroke="var(--surface)" strokeWidth={1.5} />
            <path d={`M${map.x(0)},${map.y(0)}L${map.x(spot(m.wc)[0])},${map.y(spot(m.wc)[1])}`} stroke="var(--plot-3)" strokeWidth={1.6} strokeDasharray="4 3" />
          </g>
        )}
        {m && m.wp > 0 && inside(spot(m.wp)) && <circle cx={map.x(spot(m.wp)[0])} cy={map.y(spot(m.wp)[1])} r={5} fill="var(--plot-3)" stroke="var(--surface)" strokeWidth={1.5} />}
        {!m && inside(z) && size(z) > 0.05 * r && <Arrow r={r} to={z} color="var(--ink-3)" wide={2} />}
        <g stroke="var(--plot-2)" strokeWidth={3} strokeLinecap="round">
          <path d={`M${map.x(-1) - 6},${map.y(0) - 6}l12,12m0,-12l-12,12`} />
        </g>
        <text x={map.x(-1)} y={map.y(0) - 12} textAnchor="middle" className="svg-text halo" fontSize={13} fontWeight={800} style={{ fill: 'var(--plot-2)' }}>
          −1
        </text>
        <text x={SIZE - 10} y={16} textAnchor="end" className="svg-text halo" fontSize={11}>
          circle: size 1
        </text>
      </Board>
      <div className="plot-x">
        <span>
          ω <b>{num(w, w < 10 ? 2 : 1)}</b>
        </span>
        <span>
          size <b>{num(size(z), size(z) < 0.1 ? 3 : 2)}</b>
        </span>
        <span>
          angle <b>{num(-(((-Math.atan2(z[1], z[0]) * DEG) % 360) + 360) % 360, 0)}°</b>
        </span>
      </div>
      {data.time && <StepPanel line={data.time} T={T} y={params.step?.y ?? [0, 2]} load={params.step?.load} />}
      <Reads read={params.read} get={data.get} goal={params.goal} solved={data.solved} />
      <label className="plot-slider">
        <span className="row between small">
          <span>Rhythm ω</span>
          <strong>{num(w, w < 10 ? 2 : 1)} rad/s</strong>
        </span>
        <input type="range" min={-2} max={2} step={0.02} value={Math.log10(w)} onChange={(e) => setW(10 ** Number(e.target.value))} />
      </label>
      <Sliders sliders={params.sliders ?? []} values={vals} onChange={setVals} />
    </div>
  )
}
