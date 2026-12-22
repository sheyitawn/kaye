import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { FLOWS, follow, rests, type Flow, type FlowName, type Kind, type Vec2 } from '../engine/motion'
import { ticks } from '../engine/plotModels'
import { play } from '../ui/sound'
import { Sliders, num, startValues, withUnit, type Slider } from './Sliders'

export interface PortraitParams {
  flow: FlowName
  set?: Record<string, number>
  sliders?: Slider[]
  /** Starts already drawn when the page opens. */
  starts?: Vec2[]
  /** Rings of equal energy behind the arrows, and what is left of the energy. */
  energy?: boolean
  /** false hides the resting points, for a question about where they are. */
  rest?: boolean
  /** Solved when a motion ends within `tol` of `ends`. */
  goal?: { text: string; ends: Vec2; tol: Vec2; slow?: number }
}

const W = 340
const H = 262
const PAD = { l: 34, r: 8, t: 20, b: 20 }
const TW = 236
const TH = 104
const KEEP = 5
const SAFE: Kind[] = ['sink', 'centre']

/** Rings of equal height of a function, as one path. */
export function rings(f: (x: number, y: number) => number, levels: number[], x: (i: number) => number, y: (j: number) => number, n: number, m: number, px: (v: number) => number, py: (v: number) => number): string {
  const v = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => f(x(i), y(j))))
  let d = ''
  for (const c of levels)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const corner: [number, number][] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]
        const cut: string[] = []
        for (let k = 0; k < 4; k++) {
          const [a, b] = [corner[k], corner[(k + 1) % 4]]
          const [p, q] = [v[a[0]][a[1]] - c, v[b[0]][b[1]] - c]
          // A corner exactly on the ring counts as above it, or the ring would get a gap there.
          if (p >= 0 === q >= 0) continue
          const s = p / (p - q)
          cut.push(`${px(x(a[0]) + s * (x(b[0]) - x(a[0]))).toFixed(1)},${py(y(a[1]) + s * (y(b[1]) - y(a[1]))).toFixed(1)}`)
        }
        for (let k = 0; k + 1 < cut.length; k += 2) d += `M${cut[k]}L${cut[k + 1]}`
      }
  return d
}

/** A map of every motion a system can make: tap a start and watch where it goes. */
export function Portrait({ params }: { params: PortraitParams }) {
  const flow: Flow = FLOWS[params.flow]
  const sliders = params.sliders ?? []
  const [vals, setVals] = useState(() => startValues(sliders))
  const [starts, setStarts] = useState<Vec2[]>(params.starts ?? [])
  const [run, setRun] = useState(0)
  const [cross, setCross] = useState<Vec2 | null>(null)
  const set = useMemo(() => ({ ...params.set, ...vals }), [params.set, vals])
  const path = useRef<SVGPathElement>(null)
  const ball = useRef<SVGCircleElement>(null)
  const pen = useRef<SVGCircleElement>(null)
  const thing = useRef<SVGGElement>(null)

  const { x: X, y: Y } = flow
  const px = (v: number) => PAD.l + ((v - X.min) / (X.max - X.min)) * (W - PAD.l - PAD.r)
  const py = (v: number) => PAD.t + ((Y.max - v) / (Y.max - Y.min)) * (H - PAD.t - PAD.b)
  const motions = useMemo(() => starts.map((s) => follow(params.flow, s, set)), [starts, params.flow, set])
  const still = useMemo(() => rests(params.flow, set), [params.flow, set])
  const last = motions[motions.length - 1]
  const p = { ...flow.p, ...set }
  const xs = last ? last.map((q) => q.x) : [X.min, X.max]
  const tx = (t: number) => 34 + (t / flow.T) * (TW - 40)
  const lo = Math.max(X.min, Math.min(...xs, 0))
  const hi = Math.min(X.max, Math.max(...xs, lo + (X.max - X.min) / 20))
  const ty = (v: number) => 18 + ((hi - v) / (hi - lo)) * (TH - 36)
  const line = (m: { x: number; y: number }[]) => m.map((q, i) => `${i ? 'L' : 'M'}${px(q.x).toFixed(1)},${py(q.y).toFixed(1)}`).join('')

  const arrows = useMemo(() => {
    const out: { d: string; o: number }[] = []
    const nx = 13
    const ny = 10
    const speeds: { x: number; y: number; dx: number; dy: number; s: number }[] = []
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const x = X.min + ((i + 0.5) / nx) * (X.max - X.min)
        const y = Y.min + ((j + 0.5) / ny) * (Y.max - Y.min)
        const [u, v] = flow.f(x, y, p)
        const dx = (u / (X.max - X.min)) * (W - PAD.l - PAD.r)
        const dy = (-v / (Y.max - Y.min)) * (H - PAD.t - PAD.b)
        speeds.push({ x: px(x), y: py(y), dx, dy, s: Math.hypot(dx, dy) })
      }
    const top = Math.max(...speeds.map((a) => a.s)) || 1
    for (const a of speeds) {
      if (a.s < 1e-9) continue
      const [ux, uy] = [a.dx / a.s, a.dy / a.s]
      const L = 5 + 4 * Math.sqrt(a.s / top)
      const [ex, ey] = [a.x + ux * L, a.y + uy * L]
      const f = (v: number) => v.toFixed(1)
      out.push({
        d: `M${f(a.x - ux * L)},${f(a.y - uy * L)}L${f(ex)},${f(ey)}M${f(ex - 4 * ux + 3 * uy)},${f(ey - 4 * uy - 3 * ux)}L${f(ex)},${f(ey)}L${f(ex - 4 * ux - 3 * uy)},${f(ey - 4 * uy + 3 * ux)}`,
        o: 0.35 + 0.5 * Math.sqrt(a.s / top),
      })
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.flow, set])

  const energy = params.energy && flow.energy ? (a: number, b: number) => flow.energy!(a, b, p) : null
  const contours = useMemo(() => {
    if (!energy) return ''
    const top = Math.max(energy(X.max, 0), energy(0, Y.max), energy(X.min, 0))
    return rings(energy, [0.06, 0.2, 0.42, 0.72, 1.1].map((v) => v * top), (i) => X.min + (i / 60) * (X.max - X.min), (j) => Y.min + (j / 44) * (Y.max - Y.min), 60, 44, px, py)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.flow, params.energy, set])

  const place = (i: number) => {
    const q = last?.[i]
    if (!q) return
    ball.current?.setAttribute('transform', `translate(${px(q.x).toFixed(1)} ${py(q.y).toFixed(1)})`)
    pen.current?.setAttribute('transform', `translate(${tx(q.t).toFixed(1)} ${ty(Math.max(lo, Math.min(hi, q.x))).toFixed(1)})`)
    thing.current?.setAttribute('transform', `rotate(${flow.scene === 'pendulum' ? (q.x * 180) / Math.PI : q.x})`)
  }
  useEffect(() => {
    if (!last) return
    const end = last.length - 1
    // How far along the line each moment lies: the ball moves by time, the line follows the ball.
    const far = [0]
    for (let k = 1; k <= end; k++) far.push(far[k - 1] + Math.hypot(px(last[k].x) - px(last[k - 1].x), py(last[k].y) - py(last[k - 1].y)))
    const show = (part: number) => {
      const i = Math.round(part * end)
      if (part < 1) path.current?.setAttribute('stroke-dasharray', `${far[i].toFixed(1)} ${(far[end] + 10).toFixed(1)}`)
      else path.current?.removeAttribute('stroke-dasharray')
      place(i)
    }
    if (!run || matchMedia('(prefers-reduced-motion: reduce)').matches) return show(1)
    let frame = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const part = Math.min(1, (t - t0) / 4500)
      show(part)
      if (part < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, motions])

  const drop = (s: Vec2) => {
    play('select')
    setStarts([...starts, s].slice(-KEEP))
    setRun(run + 1)
  }
  const tap = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const x = X.min + ((((e.clientX - box.left) / box.width) * W - PAD.l) / (W - PAD.l - PAD.r)) * (X.max - X.min)
    const y = Y.max - ((((e.clientY - box.top) / box.height) * H - PAD.t) / (H - PAD.t - PAD.b)) * (Y.max - Y.min)
    if (x < X.min || x > X.max || y < Y.min || y > Y.max) return
    drop([x, y])
  }
  const key = (e: KeyboardEvent) => {
    const c = cross ?? [(X.min + X.max) / 2, (Y.min + Y.max) / 2]
    const step = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
    if (step) setCross([Math.max(X.min, Math.min(X.max, c[0] + (step[0] * (X.max - X.min)) / 20)), Math.max(Y.min, Math.min(Y.max, c[1] + (step[1] * (Y.max - Y.min)) / 20))])
    else if (e.key === 'Enter' && cross) drop(cross)
    else return
    e.preventDefault()
  }

  const verdict = (() => {
    if (!last) return 'Tap anywhere on the map to start a motion there.'
    const q = last[last.length - 1]
    const digits = X.max - X.min < 1 ? 3 : X.max - X.min < 20 ? 1 : 0
    const say = (v: number) => withUnit(num(v, digits), X.unit)
    if (q.t < flow.T * 0.999) return 'It runs away, off the map.'
    const tail = last.slice(Math.floor(last.length * 0.7))
    const spread = Math.max(...tail.map((v) => v.x)) - Math.min(...tail.map((v) => v.x))
    const home = still.find((r) => Math.abs(r.at[0] - q.x) < (X.max - X.min) * 0.02 && Math.abs(r.at[1] - q.y) < (Y.max - Y.min) * 0.02)
    if (spread < (X.max - X.min) * 0.02 && Math.abs(q.y) < (Y.max - Y.min) * 0.02 && !still.length) return `It stops at ${say(q.x)}.`
    if (home && spread < (X.max - X.min) * 0.04) return `It ends at rest at ${say(home.at[0])}.`
    if (home) return `It is settling at ${say(home.at[0])}.`
    const before = last.slice(Math.floor(last.length * 0.4), Math.floor(last.length * 0.7))
    const spreadBefore = Math.max(...before.map((v) => v.x)) - Math.min(...before.map((v) => v.x))
    const verb = spread < spreadBefore * 0.85 ? 'It’s calming down, now' : spread > spreadBefore * 1.15 ? 'It’s growing, now' : 'It keeps moving'
    return `${verb} between ${say(Math.min(...tail.map((v) => v.x)))} and ${say(Math.max(...tail.map((v) => v.x)))}.`
  })()
  const end = last?.[last.length - 1]
  const goal = params.goal
  const solved = !!goal && !!end && run > 0 && Math.abs(end.x - goal.ends[0]) <= goal.tol[0] && Math.abs(end.y - goal.ends[1]) <= goal.tol[1]
  const won = useRef(false)
  useEffect(() => {
    if (solved && !won.current) {
      won.current = true
      setTimeout(() => play('correct'), 4400)
    }
  }, [solved])
  const left = energy && last && energy(last[0].x, last[0].y) > 0 ? (100 * energy(end!.x, end!.y)) / energy(last[0].x, last[0].y) : null

  return (
    <div className="plot portrait">
      <svg viewBox={`0 0 ${W} ${H}`} role="application" tabIndex={0} aria-label={`Map of motions. Across: ${X.label}. Up: ${Y.label}. Arrow keys move a cross, Enter starts a motion there. ${verdict}`} onClick={(e) => tap(e as unknown as PointerEvent<SVGSVGElement>)} onKeyDown={key} style={{ cursor: 'crosshair', touchAction: 'manipulation' }}>
        <clipPath id={`map-${params.flow}`}>
          <rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} />
        </clipPath>
        <rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} fill="var(--surface-2)" />
        <text x={2} y={12} className="svg-text" fontSize={11}>
          {withUnit(Y.label, Y.unit ? `(${Y.unit})` : undefined)}
        </text>
        <g clipPath={`url(#map-${params.flow})`}>
          {X.min < 0 && X.max > 0 && <line x1={px(0)} x2={px(0)} y1={PAD.t} y2={H - PAD.b} stroke="var(--edge)" />}
          {Y.min < 0 && Y.max > 0 && <line x1={PAD.l} x2={W - PAD.r} y1={py(0)} y2={py(0)} stroke="var(--edge)" />}
          {contours && <path d={contours} fill="none" stroke="var(--plot-3)" strokeWidth={1.2} strokeOpacity={0.75} />}
          {arrows.map((a, i) => (
            <path key={i} d={a.d} fill="none" stroke="var(--ink-3)" strokeOpacity={a.o} strokeWidth={1.2} strokeLinecap="round" />
          ))}
          {motions.map((m, i) => {
            const newest = i === motions.length - 1
            return (
              <g key={i}>
                <path ref={newest ? path : undefined} d={line(m)} fill="none" stroke={newest ? 'var(--plot-1)' : 'var(--plot-2)'} strokeOpacity={newest ? 1 : 0.7} strokeWidth={newest ? 2.4 : 1.6} strokeLinejoin="round" />
                <circle cx={px(m[0].x)} cy={py(m[0].y)} r={3.5} fill={newest ? 'var(--plot-1)' : 'var(--plot-2)'} />
              </g>
            )
          })}
          {goal && <ellipse cx={px(goal.ends[0])} cy={py(goal.ends[1])} rx={Math.max(9, (goal.tol[0] / (X.max - X.min)) * (W - PAD.l - PAD.r))} ry={11} fill="none" stroke="var(--ink)" strokeDasharray="4 3" strokeWidth={1.6} />}
          {params.rest !== false &&
            still.map((r, i) => <circle key={i} cx={px(r.at[0])} cy={py(r.at[1])} r={6} fill={SAFE.includes(r.kind) ? 'var(--ink)' : 'var(--surface)'} stroke="var(--ink)" strokeWidth={2} />)}
          {cross && <path d={`M${px(cross[0]) - 8},${py(cross[1])}h16M${px(cross[0])},${py(cross[1]) - 8}v16`} stroke="var(--ink)" strokeWidth={2} />}
          {last && <circle ref={ball} r={6} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={2} />}
        </g>
        {ticks(Y.min, Y.max, 5).map((v) => (
          <text key={v} x={PAD.l - 5} y={py(v) + 3.5} textAnchor="end" className="svg-text" fontSize={10}>
            {String(v).replace('-', '−')}
          </text>
        ))}
        {ticks(X.min, X.max, 6).map((v) => (
          <text key={v} x={px(v)} y={H - 7} textAnchor={v === X.max ? 'end' : 'middle'} className="svg-text" fontSize={10}>
            {String(v).replace('-', '−')}
          </text>
        ))}
      </svg>
      <div className="plot-x">
        <span>{withUnit(X.label, X.unit ? `(${X.unit})` : undefined)}</span>
      </div>
      <div className="portrait-row">
        <svg viewBox={`0 0 ${TW} ${TH}`} aria-hidden="true" style={{ flex: '1 1 0' }}>
          <text x={2} y={11} className="svg-text" fontSize={10}>
            {X.label} over time
          </text>
          <line x1={34} x2={TW - 6} y1={ty(Math.max(lo, Math.min(hi, 0)))} y2={ty(Math.max(lo, Math.min(hi, 0)))} stroke="var(--edge)" />
          {last && <path d={last.map((q, i) => `${i ? 'L' : 'M'}${tx(q.t).toFixed(1)},${ty(Math.max(lo, Math.min(hi, q.x))).toFixed(1)}`).join('')} fill="none" stroke="var(--plot-1)" strokeWidth={1.8} />}
          {last && <circle ref={pen} r={4.5} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={1.5} />}
          <text x={TW - 6} y={TH - 3} textAnchor="end" className="svg-text" fontSize={10}>
            {withUnit(num(flow.T, 0), flow.time)}
          </text>
        </svg>
        {flow.scene && (
          <svg viewBox="-50 -50 100 100" aria-hidden="true" style={{ width: 96, flex: 'none' }}>
            {flow.scene === 'hull' ? (
              <>
                <rect x={-50} y={6} width={100} height={44} fill="var(--plot-2)" fillOpacity={0.25} />
                <g ref={thing}>
                  <path d="M-28,-8H28L22,14Q0,24 -22,14Z" fill="var(--ink-2)" />
                  <path d="M0,-8V-40" stroke="var(--ink-2)" strokeWidth={4} />
                  <circle cy={-40} r={4} fill="var(--plot-1)" />
                </g>
                <line x1={-50} x2={50} y1={6} y2={6} stroke="var(--plot-2)" strokeWidth={2} />
              </>
            ) : (
              <>
                <line x1={-14} x2={14} y1={4} y2={4} stroke="var(--edge)" strokeWidth={4} strokeLinecap="round" />
                <g ref={thing}>
                  <line y1={0} y2={-36} stroke="var(--ink-2)" strokeWidth={5} strokeLinecap="round" />
                  <circle cy={-38} r={8} fill="var(--plot-1)" />
                </g>
              </>
            )}
          </svg>
        )}
      </div>
      <div className="plot-read" aria-live="polite">
        {goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : goal.text}</span>
          </div>
        )}
        <div>
          <span className={goal ? undefined : 'hull-verdict'}>{verdict}</span>
        </div>
        {left !== null && (
          <div>
            <span>
              <b>{num(left, 0)}%</b> of the energy left
            </span>
          </div>
        )}
        {params.rest !== false && still.length > 0 && (
          <div>
            <span>● comes back after a small push &nbsp; ○ leaves</span>
          </div>
        )}
      </div>
      <button type="button" className="btn small block" data-sound="none" disabled={!starts.length} onClick={() => (setStarts([]), setRun(0), play('select'))}>
        Clear the map
      </button>
      <Sliders sliders={sliders} values={vals} onChange={(v) => (setVals(v), setRun(0))} />
    </div>
  )
}
