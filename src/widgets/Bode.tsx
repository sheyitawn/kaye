import { useMemo, useState, type PointerEvent, type ReactNode } from 'react'
import { CURVES, at, build, inLoop, loopReads, loopSolved, margins, response, series, size, value, type Curve, type Fr, type LoopSetup } from '../engine/loops'
import { ticks, type Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph } from './Graph'
import { Sliders, num, startValues, withUnit, type Slider } from './Sliders'

export interface Read { out: string; label: string; unit?: string; digits?: number }
export interface BodeParams extends LoopSetup {
  sliders?: Slider[]
  /** Which curves to draw, at most three. */
  show?: Curve[]
  /** Other names for them. */
  names?: Partial<Record<Curve, string>>
  /** The straight lines a ruler would draw. */
  ruler?: boolean
  /** Frequencies and gains shown, as powers of ten. */
  w?: [number, number]
  gain?: [number, number]
  /** Leaves out the phase. */
  noPhase?: boolean
  phase?: [number, number]
  /** Marks the two margins of the loop. */
  margins?: boolean
  /** Shows the closed loop's answer to a step, and to a push of `load` at half time. */
  step?: { y?: [number, number]; load?: number }
  read?: Read[]
}

const W = 340
const PAD = { l: 38, r: 10, t: 24, b: 20 }
export const COLORS = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
/** Powers of ten as a person writes them: 0.01, 1, 100, 10⁴. */
export const power = (n: number) => (n >= -2 && n <= 3 ? String(Number((10 ** n).toPrecision(1))) : `10${n < 0 ? '⁻' : ''}${String(Math.abs(n)).split('').map((d) => SUP[Number(d)]).join('')}`)

/** A panel with frequency along the bottom, each step ten times the last. `y` in plain units; `labels` names the lines across. */
export function FrPanel({ w, y, h, name, labels, cursor, onCursor, children, last, label }: { w: [number, number]; y: [number, number]; h: number; name: string; labels: { v: number; text: string; strong?: boolean }[]; cursor: number | null; onCursor?: (v: number | null) => void; children: (f: { x: (w: number) => number; y: (v: number) => number; path: (p: Pt[]) => string }) => ReactNode; last?: boolean; label: string }) {
  const X = (v: number) => PAD.l + ((Math.log10(v) - w[0]) / (w[1] - w[0])) * (W - PAD.l - PAD.r)
  const Y = (v: number) => PAD.t + ((y[1] - v) / (y[1] - y[0])) * (h - PAD.t - PAD.b)
  const path = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Math.max(-2 * h, Math.min(3 * h, Y(p[1]))).toFixed(1)}`).join('')
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const v = w[0] + ((((e.clientX - box.left) / box.width) * W - PAD.l) / (W - PAD.l - PAD.r)) * (w[1] - w[0])
    onCursor?.(10 ** Math.max(w[0], Math.min(w[1], v)))
  }
  const id = `fr-${name.replace(/\W/g, '')}-${w.join('')}-${Math.round(y[0] * 10)}`
  const whole = Array.from({ length: Math.floor(w[1]) - Math.ceil(w[0]) + 1 }, (_, i) => Math.ceil(w[0]) + i)
  return (
    <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={label} style={{ touchAction: 'pan-y' }} onPointerMove={onCursor && move} onPointerDown={onCursor && move} onPointerLeave={() => onCursor?.(null)}>
      <clipPath id={id}>
        <rect x={PAD.l} y={PAD.t - 3} width={W - PAD.l - PAD.r} height={h - PAD.t - PAD.b + 6} />
      </clipPath>
      <text x={2} y={12} className="svg-text" fontSize={11}>
        {name}
      </text>
      {whole.flatMap((n) => [2, 3, 4, 5, 6, 7, 8, 9].map((m) => m * 10 ** n).filter((v) => Math.log10(v) < w[1])).map((v) => (
        <line key={v} x1={X(v)} x2={X(v)} y1={h - PAD.b} y2={h - PAD.b - 3} stroke="var(--ink-3)" strokeWidth={0.7} />
      ))}
      {whole.map((n) => (
        <g key={n}>
          <line x1={X(10 ** n)} x2={X(10 ** n)} y1={PAD.t} y2={h - PAD.b} stroke="var(--line)" strokeWidth={1} />
          <text x={X(10 ** n)} y={h - 7} textAnchor={n === w[1] ? 'end' : 'middle'} className="svg-text" fontSize={10}>
            {power(n)}
          </text>
        </g>
      ))}
      {labels.map((l) => (
        <g key={l.v}>
          <line x1={PAD.l} x2={W - PAD.r} y1={Y(l.v)} y2={Y(l.v)} stroke={l.strong ? 'var(--ink-3)' : 'var(--line)'} strokeWidth={1} />
          <text x={PAD.l - 5} y={Y(l.v) + 3.5} textAnchor="end" className="svg-text" fontSize={10}>
            {l.text}
          </text>
        </g>
      ))}
      {last && (
        <text x={X(10 ** (whole[whole.length - 1] - 0.5))} y={h - 7} textAnchor="middle" className="svg-text" fontSize={10}>
          ω, rad/s
        </text>
      )}
      <g clipPath={`url(#${id})`}>
        {children({ x: X, y: Y, path })}
        {cursor !== null && <line x1={X(cursor)} x2={X(cursor)} y1={PAD.t} y2={h - PAD.b} stroke="var(--ink-3)" strokeWidth={1} />}
      </g>
    </svg>
  )
}

/** The corners of a loop: where the straight lines bend, by how much the slope changes, and by how much the phase. */
function corners(s: LoopSetup, vals: Record<string, number>) {
  const out: { w: number; slope: number; turn: number }[] = []
  const n = (x: number | string) => (typeof x === 'number' ? x : vals[x])
  let start = 0
  let flip = 0
  for (const r of [s.plant, s.ctrl ?? {}]) {
    start += (r.diff ?? 0) - (r.int ?? 0)
    for (const T of r.lags ?? []) if (n(T)) out.push({ w: 1 / n(T), slope: -1, turn: -90 })
    for (const T of r.leads ?? []) if (n(T)) out.push({ w: 1 / n(T), slope: 1, turn: 90 })
    for (const T of r.wrong ?? []) if (n(T)) out.push({ w: 1 / n(T), slope: 1, turn: -90 })
    for (const T of r.falls ?? []) { flip -= 180; out.push({ w: 1 / n(T), slope: -1, turn: 90 }) }
    for (const [w] of r.swings ?? []) out.push({ w: n(w), slope: -2, turn: -180 })
    for (const [w] of r.dips ?? []) out.push({ w: n(w), slope: 2, turn: 180 })
  }
  return { start, flip, list: out.sort((a, b) => a.w - b.w) }
}
/** The straight-line version of a Bode plot: gain as powers of ten, phase in degrees. */
export function ruled(s: LoopSetup, vals: Record<string, number>, w: [number, number]) {
  const { start, flip, list } = corners(s, vals)
  const g = series(build(s.plant, vals), build(s.ctrl, vals))
  // Far to the left every other part counts as 1.
  const w0 = 1e-6
  const base = Math.log10(size(at({ ...g, delay: 0 }, [0, w0]))) - start * Math.log10(w0)
  const gain = (x: number) => base + start * x + list.reduce((t, c) => t + (x > Math.log10(c.w) ? c.slope * (x - Math.log10(c.w)) : 0), 0)
  const phase = (x: number) => flip + 90 * start + list.reduce((t, c) => t + c.turn * Math.max(0, Math.min(1, (x - Math.log10(c.w) + 1) / 2)), 0)
  const xs = [w[0], ...list.map((c) => Math.log10(c.w)), w[1]].filter((x) => x >= w[0] && x <= w[1])
  const ps = [w[0], ...list.flatMap((c) => [Math.log10(c.w) - 1, Math.log10(c.w) + 1]), w[1]].filter((x) => x >= w[0] && x <= w[1]).sort((a, b) => a - b)
  return { gain: xs.map((x): Pt => [10 ** x, gain(x)]), phase: ps.map((x): Pt => [10 ** x, phase(x)]) }
}

/** The closed loop's answer to a step, small, under a frequency picture. */
export function StepPanel({ line, T, y, load }: { line: Pt[]; T: number; y: [number, number]; load?: number }) {
  return (
    <Graph x={[0, T]} y={y} h={130} xLabel="s" yLabel={load ? 'The loop closed: a wish of 1, then a push' : 'The loop closed: a wish of 1'} label={`The closed loop in time. It reaches ${num(Math.max(...line.map((p) => p[1])))} at most and ends at ${num(line[line.length - 1][1])}.`}>
      {(f) => (
        <>
          <path d={f.path([[0, 1], [T, 1]])} stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="5 4" />
          <path d={f.path(line)} fill="none" stroke="var(--plot-1)" strokeWidth={2.2} strokeLinejoin="round" />
        </>
      )}
    </Graph>
  )
}
export function Reads({ read, get, goal, solved }: { read?: Read[]; get: (name: string) => number; goal?: { text: string }; solved: boolean }) {
  if (!read?.length && !goal) return null
  return (
    <div className="plot-read" aria-live="polite">
      <Goal goal={goal} solved={solved} />
      {!!read?.length && (
        <div>
          {read.map((x) => {
            const v = get(x.out)
            return (
              <span key={x.out}>
                <b>{Number.isFinite(v) ? withUnit(num(v, x.digits ?? 2), x.unit) : 'none'}</b> {x.label}
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** Gain and phase against frequency, live. The maths is in engine/loops.ts. */
export function Bode({ params }: { params: BodeParams }) {
  const [vals, setVals] = useState<Record<string, number>>(() => startValues(params.sliders ?? []))
  const [cursor, setCursor] = useState<number | null>(null)
  const w = params.w ?? [-2, 2]
  const show = params.show ?? ['L']
  const T = params.T ?? 20
  const data = useMemo(() => {
    const [P, K] = [build(params.plant, vals), build(params.ctrl, vals)]
    const l = series(P, K)
    const read = loopReads(params, vals, w)
    const curves = show.map((c): Fr[] => {
      if (c === 'P' || c === 'C' || c === 'L') return response(c === 'P' ? P : c === 'C' ? K : l, 10 ** w[0], 10 ** w[1])
      return Array.from({ length: 401 }, (_, i) => { const x = 10 ** (w[0] + (i * (w[1] - w[0])) / 400); const z = value(c, at(P, [0, x]), at(K, [0, x])); return { w: x, g: size(z), p: (Math.atan2(z[1], z[0]) * 180) / Math.PI, z } })
    })
    return {
      curves, solved: loopSolved(params, vals),
      get: (name: string) => read(name),
      target: params.target && response(build(params.target, vals), 10 ** w[0], 10 ** w[1]),
      ruler: params.ruler ? ruled(params, vals, w) : undefined,
      m: params.margins ? margins(l) : undefined,
      time: params.step ? inLoop(P, K, T, params.step.load) : undefined,
    }
    // The lesson's settings never change while it's on screen; only the sliders do.
  }, [vals])
  const all = [...data.curves, ...(data.target ? [data.target] : [])].flat()
  const gy: [number, number] = params.gain ?? [Math.max(-4, Math.floor(Math.min(...all.map((p) => Math.log10(p.g))))), Math.min(4, Math.ceil(Math.max(...all.map((p) => Math.log10(p.g)))))]
  const py: [number, number] = params.phase ?? [-270, 0]
  const every = gy[1] - gy[0] > 5 ? 2 : 1
  const gains = Array.from({ length: Math.floor(gy[1]) - Math.ceil(gy[0]) + 1 }, (_, i) => Math.ceil(gy[0]) + i).filter((n) => n % every === 0).map((n) => ({ v: n, text: power(n), strong: n === 0 }))
  const small = gy[1] - gy[0] <= 2 ? [0.2, 0.5, 2, 5].filter((v) => Math.log10(v) > gy[0] && Math.log10(v) < gy[1]).map((v) => ({ v: Math.log10(v), text: String(v) })) : []
  const angles = ticks(py[0], py[1], 5).length && Array.from({ length: Math.floor((py[1] - py[0]) / 90) + 1 }, (_, i) => py[0] + 90 * i).map((v) => ({ v, text: `${num(v, 0)}°`, strong: v === -180 }))
  const seen = cursor === null ? null : data.curves.map((c) => c.reduce((a, b) => (Math.abs(Math.log(b.w / cursor)) < Math.abs(Math.log(a.w / cursor)) ? b : a)))
  const m = data.m
  return (
    <div className="plot">
      {(show.length > 1 || params.target) && (
        <div className="plot-legend">
          {show.map((c, i) => (
            <span key={c}>
              <i style={{ background: COLORS[i] }} />
              {params.names?.[c] ?? CURVES[c]}
            </span>
          ))}
          {params.target && (
            <span>
              <i style={{ background: 'var(--ink-3)' }} />
              measured
            </span>
          )}
        </div>
      )}
      <FrPanel w={w} y={gy} h={190} name="Gain" labels={[...gains, ...small]} cursor={cursor} onCursor={setCursor} last={params.noPhase} label={`Gain against frequency. ${data.curves.map((c, i) => `${params.names?.[show[i]] ?? CURVES[show[i]]}: ${[0, 100, 200, 300, 400].map((k) => `${num(c[k].g, 3)} at ${num(c[k].w, 3)}`).join(', ')}`).join('. ')}`}>
        {(f) => (
          <>
            {data.ruler && <path d={f.path(data.ruler.gain)} fill="none" stroke="var(--plot-2)" strokeWidth={2} strokeDasharray="6 4" />}
            {data.target && <path d={f.path(data.target.map((p): Pt => [p.w, Math.log10(p.g)]))} fill="none" stroke="var(--ink-3)" strokeWidth={5} strokeOpacity={0.55} />}
            {data.curves.map((c, i) => (
              <path key={show[i]} d={f.path(c.map((p): Pt => [p.w, Math.log10(p.g)]))} fill="none" stroke={COLORS[i]} strokeWidth={2.2} strokeLinejoin="round" />
            ))}
            {m && m.wp > 0 && Number.isFinite(m.gm) && (
              <g>
                <path d={f.path([[m.wp, 0], [m.wp, -Math.log10(m.gm)]])} stroke={m.gm > 1 ? 'var(--plot-3)' : 'var(--plot-2)'} strokeWidth={4} strokeLinecap="round" />
                <text x={f.x(m.wp) + 6} y={(f.y(0) + f.y(-Math.log10(m.gm))) / 2 + 4} className="svg-text halo" fontSize={10}>
                  gain margin
                </text>
              </g>
            )}
            {seen?.map((p, i) => <circle key={i} cx={f.x(p.w)} cy={f.y(Math.log10(p.g))} r={4.5} fill={COLORS[i]} stroke="var(--surface)" strokeWidth={2} />)}
          </>
        )}
      </FrPanel>
      {!params.noPhase && (
        <FrPanel w={w} y={py} h={160} name="Phase" labels={angles || []} cursor={cursor} onCursor={setCursor} last label={`Phase against frequency. ${data.curves.map((c) => [0, 100, 200, 300, 400].map((k) => `${num(c[k].p, 0)}° at ${num(c[k].w, 3)}`).join(', ')).join('. ')}`}>
          {(f) => (
            <>
              {data.ruler && <path d={f.path(data.ruler.phase)} fill="none" stroke="var(--plot-2)" strokeWidth={2} strokeDasharray="6 4" />}
              {data.target && <path d={f.path(data.target.map((p): Pt => [p.w, p.p]))} fill="none" stroke="var(--ink-3)" strokeWidth={5} strokeOpacity={0.55} />}
              {data.curves.map((c, i) => (
                <path key={show[i]} d={f.path(c.map((p): Pt => [p.w, p.p]))} fill="none" stroke={COLORS[i]} strokeWidth={2.2} strokeLinejoin="round" />
              ))}
              {m && m.wc > 0 && (
                <g>
                  <path d={f.path([[m.wc, -180], [m.wc, m.pm - 180]])} stroke={m.pm > 0 ? 'var(--plot-3)' : 'var(--plot-2)'} strokeWidth={4} strokeLinecap="round" />
                  <text x={f.x(m.wc) - 6} y={f.y(m.pm / 2 - 180) + 4} textAnchor="end" className="svg-text halo" fontSize={10}>
                    phase margin
                  </text>
                </g>
              )}
              {seen?.map((p, i) => <circle key={i} cx={f.x(p.w)} cy={f.y(p.p)} r={4.5} fill={COLORS[i]} stroke="var(--surface)" strokeWidth={2} />)}
            </>
          )}
        </FrPanel>
      )}
      <div className="plot-x">
        {seen ? (
          <>
            <span>ω {num(seen[0].w, seen[0].w < 1 ? 2 : 1)}</span>
            {seen.map((p, i) => (
              <span key={i}>
                <i style={{ background: COLORS[i] }} />
                <b>{num(p.g, p.g < 0.1 ? 3 : 2)}</b>
                {params.noPhase ? '' : ` at ${num(p.p, 0)}°`}
              </span>
            ))}
          </>
        ) : (
          <span>Slide a finger along the curve to read it.</span>
        )}
      </div>
      {data.time && <StepPanel line={data.time} T={T} y={params.step?.y ?? [0, 2]} load={params.step?.load} />}
      <Reads read={params.read} get={data.get} goal={params.goal} solved={data.solved} />
      <Sliders sliders={params.sliders ?? []} values={vals} onChange={setVals} />
    </div>
  )
}
