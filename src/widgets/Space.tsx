import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { cross, dot3, mixed, placed, spaceSolved, volume, type Vec3 } from '../engine/matrix'
import { num, Sliders, startValues, type Slider } from './Sliders'
import { useWon } from './useWon'

export interface SpaceParams {
  arrows: { to: Vec3; name: string; from?: Vec3; color?: 1 | 2 | 3; dashed?: boolean }[]
  /** Draw the plane through two of the arrows (by number, from 0). */
  span?: [number, number]
  /** Add the cross product of two arrows and shade the parallelogram between them. */
  cross?: [number, number]
  /** Draw the box on the first three arrows and give its volume. */
  box?: boolean
  /** Sliders named after an arrow and an axis: "1z" moves the z of arrow 1. */
  sliders?: Slider[]
  r?: number
  yaw?: number
  tilt?: number
  /** Sliders c and d mix the first two arrows; the third is the target, and the gap to it is drawn. */
  mix?: boolean
  goal?: { text: string; volume?: number; cross?: Vec3; near?: boolean; square?: boolean }
}

const W = 340
const H = 300
const COLOR = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']

/** Arrows in three dimensions. Drag sideways to walk round them. */
export function Space({ params }: { params: SpaceParams }) {
  const r = params.r ?? 3
  const sliders = params.sliders ?? []
  const [set, setSet] = useState(() => startValues(sliders))
  const [yaw, setYaw] = useState(params.yaw ?? 30)
  const [tilt, setTilt] = useState(params.tilt ?? 25)
  const grab = useRef<{ x: number; yaw: number } | null>(null)
  const tips = placed(params, set)
  const k = 118 / r
  const rad = (d: number) => (d * Math.PI) / 180
  const at = ([x, y, z]: Vec3): [number, number] => {
    // x comes towards you, y goes right, z goes up, all turned by yaw and seen from tilt above.
    const right = -x * Math.sin(rad(yaw)) + y * Math.cos(rad(yaw))
    const back = -x * Math.cos(rad(yaw)) - y * Math.sin(rad(yaw))
    return [W / 2 + k * right, H / 2 + 26 - k * (z * Math.cos(rad(tilt)) + back * Math.sin(rad(tilt)))]
  }
  const pts = (list: Vec3[]) => list.map((p) => at(p).map((v) => v.toFixed(1)).join(',')).join(' ')
  const plus = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
  const times = (c: number, a: Vec3): Vec3 => [c * a[0], c * a[1], c * a[2]]
  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointerdown') {
      e.currentTarget.setPointerCapture(e.pointerId)
      grab.current = { x: e.clientX, yaw }
    } else if (grab.current && e.buttons & 1) setYaw((((grab.current.yaw - (e.clientX - grab.current.x) * 0.6) % 360) + 360) % 360)
  }
  const key = (e: KeyboardEvent) => {
    const by = { ArrowRight: -6, ArrowLeft: 6 }[e.key]
    if (!by) return
    e.preventDefault()
    setYaw((yaw + by + 360) % 360)
  }
  const arrow = (to: Vec3, name: string, color: string, from: Vec3 = [0, 0, 0], dashed = false, id = name) => {
    const [x1, y1] = at(from)
    const [x2, y2] = at(to)
    const long = Math.hypot(x2 - x1, y2 - y1)
    if (long < 2) return <circle key={id} cx={x2} cy={y2} r={5} fill={color} />
    const [ux, uy] = [(x2 - x1) / long, (y2 - y1) / long]
    const head = Math.min(10, long * 0.6)
    return (
      <g key={id}>
        <line x1={x1} y1={y1} x2={x2 - ux * head * 0.8} y2={y2 - uy * head * 0.8} stroke={color} strokeWidth={dashed ? 1.8 : 3} strokeDasharray={dashed ? '5 5' : undefined} strokeLinecap="round" />
        <path d={`M${x2},${y2}L${x2 - ux * head - uy * head * 0.5},${y2 - uy * head + ux * head * 0.5}L${x2 - ux * head + uy * head * 0.5},${y2 - uy * head - ux * head * 0.5}Z`} fill={color} />
        <text x={Math.max(10, Math.min(W - 10, dashed ? (x1 + x2) / 2 - uy * 13 : x2 + ux * 13))} y={Math.max(14, Math.min(H - 4, (dashed ? (y1 + y2) / 2 + ux * 13 : y2 + uy * 13) + 5))} textAnchor="middle" className="svg-text" fontSize={14} fontWeight={800} style={{ fill: color }}>
          {name}
        </text>
      </g>
    )
  }
  const axis = (to: Vec3, name: string) => {
    const [x1, y1] = at(times(-1, to))
    const [x2, y2] = at(to)
    const [tx, ty] = at(times(1.09, to))
    return (
      <g key={name}>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--ink-3)" strokeWidth={1.1} />
        <text x={tx} y={ty + 4} textAnchor="middle" className="svg-text" fontSize={11}>
          {name}
        </text>
      </g>
    )
  }
  const prod = params.cross ? cross(tips[params.cross[0]], tips[params.cross[1]]) : null
  const vol = params.box ? volume(tips[0], tips[1], tips[2]) : 0
  const mix = params.mix ? mixed(tips[0], tips[1], set) : null
  const gap = mix && plus(tips[2], times(-1, mix))
  const solved = !!params.goal && spaceSolved(params, set)
  useWon(solved)
  const face = (o: Vec3, a: Vec3, b: Vec3, fill: string, id: string) => <polygon key={id} points={pts([o, plus(o, a), plus(plus(o, a), b), plus(o, b)])} fill={fill} fillOpacity={0.13} stroke={fill} strokeOpacity={0.6} strokeLinejoin="round" />
  let plane = null
  if (params.span) {
    const [a, b] = params.span.map((n) => tips[n])
    // Two directions at right angles inside the plane, so the sheet looks like a square however the arrows lean.
    const e1 = times(1 / Math.sqrt(dot3(a, a)), a)
    const rest = plus(b, times(-dot3(b, e1), e1))
    const size = Math.sqrt(dot3(rest, rest))
    if (size > 1e-6) {
      const e2 = times(1 / size, rest)
      const c = (s: number, t: number) => plus(times(s * r * 0.95, e1), times(t * r * 0.95, e2))
      plane = <polygon points={pts([c(1, 1), c(1, -1), c(-1, -1), c(-1, 1)])} fill="var(--plot-3)" fillOpacity={0.14} stroke="var(--plot-3)" strokeOpacity={0.45} />
    }
  }
  const triple = (v: Vec3) => `(${v.map((x) => num(x, Math.abs(x - Math.round(x)) < 1e-9 ? 0 : 1)).join(', ')})`
  return (
    <div className="plot space">
      <svg viewBox={`0 0 ${W} ${H}`} role="slider" tabIndex={0} aria-label="Arrows in space. Left and right keys turn the view." aria-valuenow={Math.round(yaw)} aria-valuetext={`Seen from ${Math.round(yaw)} degrees`} onPointerDown={drag} onPointerMove={drag} onPointerUp={() => (grab.current = null)} onKeyDown={key} style={{ touchAction: 'pan-y', cursor: 'grab' }}>
        <polygon points={pts([[r, r, 0], [r, -r, 0], [-r, -r, 0], [-r, r, 0]])} fill="var(--edge)" fillOpacity={0.35} stroke="var(--edge)" />
        {axis([r, 0, 0], 'x')}
        {axis([0, r, 0], 'y')}
        {axis([0, 0, r], 'z')}
        {plane}
        {params.cross && face([0, 0, 0], tips[params.cross[0]], tips[params.cross[1]], 'var(--plot-3)', 'area')}
        {params.box && [face([0, 0, 0], tips[0], tips[1], COLOR[2], 'a'), face([0, 0, 0], tips[1], tips[2], COLOR[0], 'b'), face([0, 0, 0], tips[0], tips[2], COLOR[1], 'c'), face(tips[2], tips[0], tips[1], COLOR[2], 'd'), face(tips[0], tips[1], tips[2], COLOR[0], 'e'), face(tips[1], tips[0], tips[2], COLOR[1], 'f')]}
        {params.arrows.map((a, n) => arrow(tips[n], a.name, COLOR[(a.color ?? (n % 3) + 1) - 1], a.from, a.dashed, `${n}`))}
        {mix && [arrow(mix, 'p', 'var(--ink)'), arrow(tips[2], 'e', 'var(--ink-2)', mix, true)]}
        {prod && arrow(prod, `${params.arrows[params.cross![0]].name} × ${params.arrows[params.cross![1]].name}`, COLOR[2])}
      </svg>
      <p className="tiny muted space-hint">Drag sideways to walk round it.</p>
      <Sliders sliders={[{ param: 'tilt', label: 'Look from above', min: 0, max: 90, step: 1, value: tilt, unit: '°' }]} values={{ tilt }} onChange={(x) => setTilt(x.tilt)} />
      <Sliders sliders={sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        {sliders.length > 0 && (
          <div>
            {params.arrows.map((a, n) =>
              sliders.some((s) => s.param.startsWith(`${n}`)) ? (
                <span key={n}>
                  {a.name} = <b>{triple(tips[n])}</b>
                </span>
              ) : null,
            )}
          </div>
        )}
        {mix && gap && (
          <>
            <div>
              <span>
                p = <b>{triple(mix)}</b>
              </span>
              <span>
                e = <b>{triple(gap)}</b>, length <b>{num(Math.sqrt(dot3(gap, gap)), 2)}</b>
              </span>
            </div>
            <div>
              {[0, 1].map((n) => (
                <span key={n}>
                  {params.arrows[n].name} · e = <b>{num(dot3(tips[n], gap), 1)}</b>
                </span>
              ))}
            </div>
          </>
        )}
        {params.goal?.square && (
          <div>
            {[0, 1].map((n) => (
              <span key={n}>
                {params.arrows[n].name} · {params.arrows[2].name} = <b>{num(dot3(tips[n], tips[2]), 0)}</b>
              </span>
            ))}
          </div>
        )}
        {prod && (
          <div>
            <span>
              {params.arrows[params.cross![0]].name} × {params.arrows[params.cross![1]].name} = <b>{triple(prod)}</b>
            </span>
            <span>
              area <b>{num(Math.sqrt(dot3(prod, prod)), 1)}</b>
            </span>
          </div>
        )}
        {params.box && (
          <div>
            <span>
              volume <b>{num(Math.abs(vol), 1)}</b>
              {vol < -0.005 ? ', left-handed' : Math.abs(vol) < 0.005 ? ': flat' : ''}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
