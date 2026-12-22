import { useEffect, useMemo, useRef, useState } from 'react'
import { BOAT, RAD, curve, float, rollStep, sections, settle, tilt, upright, type HullSpec, type Pt } from '../engine/hull'
import { HULL_REGIONS } from '../engine/regions'
import { play } from '../ui/sound'
import type { RegionMark } from './CornellPage'
import { Sliders, num, startValues, type Slider } from './Sliders'

type Read = 'gm' | 'gz' | 'draught' | 'kb' | 'bm' | 'km' | 'kg' | 'heel'
export interface HullParams {
  set?: Partial<HullSpec> & { heel?: number }
  /** Any number of the boat, or "heel". Lengths in metres, except kgcm (centre of gravity) in cm. */
  sliders?: Slider[]
  read?: Read[]
  /** Draws the lever against the angle underneath. */
  curve?: boolean
  /** No button to let it go. */
  still?: boolean
}

const W = 340
const H = 232
const WATER = 128
const NAMES: Record<Read, string> = {
  gm: 'cm GM',
  gz: 'cm lever',
  draught: 'cm deep',
  kb: 'cm KB',
  bm: 'cm BM',
  km: 'cm KM',
  kg: 'cm KG',
  heel: '° heel',
}

function Arrow({ x, from, to, color }: { x: number; from: number; to: number; color: string }) {
  const dir = Math.sign(to - from)
  return (
    <g stroke={color} fill={color} strokeWidth={3} strokeLinecap="round">
      <line x1={x} x2={x} y1={from} y2={to - dir * 8} />
      <path d={`M${x},${to}l5,${-dir * 9}h-10Z`} strokeWidth={1} strokeLinejoin="round" />
    </g>
  )
}

/** The points a label question can ask for. */
/** The same boat, standing still, with its points unnamed and tappable. */
function HullPoints({ params, onRegion, marks }: { params: HullParams; onRegion?: (id: string) => void; marks: Record<string, RegionMark> }) {
  const { heel = 0, ...set } = params.set ?? {}
  const boat: HullSpec = { ...BOAT, ...set }
  const f = float(boat, heel)
  const scale = 212 / boat.beam
  const x = (y: number) => W / 2 + (y - f.g[0]) * scale
  const y = (z: number) => WATER - (z - f.level) * scale
  const at = (p: Pt): Pt => tilt(p, heel * RAD)
  const m = at([0, f.b[0] / Math.sin(heel * RAD)])
  const points: Record<string, Pt> = { k: [0, 0], b: f.b, g: f.g, m, z: [f.b[0], f.g[1]] }
  const color = { selected: 'var(--plot-1)', correct: 'var(--good)', wrong: 'var(--bad)' }
  return (
    <div className="plot hull">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Boat from behind, leaning, with five points to tap">
        <rect x={0} y={WATER} width={W} height={H - WATER} fill="var(--plot-2)" opacity={0.16} />
        {sections(boat).map((s, i) => (
          <path key={i} d={s.map(at).map((p, k) => `${k ? 'L' : 'M'}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join('') + 'Z'} fill="var(--surface-2)" stroke="var(--ink-2)" strokeWidth={2.5} strokeLinejoin="round" />
        ))}
        <line x1={0} x2={W} y1={WATER} y2={WATER} stroke="var(--plot-2)" strokeWidth={2} />
        <g stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="3 5">
          <line x1={x(0)} y1={y(0)} x2={x(m[0])} y2={y(m[1])} />
          <line x1={x(f.b[0])} y1={y(f.b[1])} x2={x(m[0])} y2={y(m[1])} />
          <line x1={x(f.g[0])} y1={y(f.g[1])} x2={x(f.b[0])} y2={y(f.g[1])} />
        </g>
        {Object.entries(points).map(([id, p], i) => {
          const mark = marks[id]
          const tap = () => onRegion?.(id)
          return (
            <g key={id} {...(onRegion ? { role: 'button', tabIndex: 0, onClick: tap, onKeyDown: (e: React.KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), tap()) } : {})} aria-label={onRegion ? `Point ${i + 1}` : HULL_REGIONS[id]} style={{ cursor: onRegion ? 'pointer' : undefined }}>
              <circle cx={x(p[0])} cy={y(p[1])} r={16} fill="transparent" />
              <circle cx={x(p[0])} cy={y(p[1])} r={mark ? 9 : 7} fill={mark ? color[mark] : 'var(--ink)'} stroke="var(--surface)" strokeWidth={2} />
              {!onRegion && (
                <text x={x(p[0]) + (id === 'g' || id === 'm' ? -28 : 14)} y={y(p[1]) + 5} className="svg-text" fontSize={14} fontWeight={800}>
                  {id.toUpperCase()}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/** A boat from behind. Tip it, change it, let it go. In a label question its points can be tapped. */
export function Hull({ params, onRegion, marks }: { params: HullParams; onRegion?: (id: string) => void; marks?: Record<string, RegionMark> }) {
  if (marks) return <HullPoints params={params} onRegion={onRegion} marks={marks} />
  return <HullLive params={params} />
}

function HullLive({ params }: { params: HullParams }) {
  const sliders = params.sliders ?? []
  const [values, setValues] = useState<Record<string, number>>(() => startValues(sliders))
  const [rolling, setRolling] = useState<number | null>(null)
  const [rest, setRest] = useState<number | null>(null)
  const frame = useRef(0)
  const { heel: tipped = 0, ...boat } = {
    ...BOAT,
    ...params.set,
    ...values,
  } as HullSpec & { heel?: number; kgcm?: number }
  if ('kgcm' in boat) boat.kg = (boat as { kgcm: number }).kgcm / 100
  const heel = rolling ?? rest ?? tipped
  const f = float(boat, heel)
  const up = useMemo(() => upright(boat), [JSON.stringify(boat)])
  const levers = useMemo(() => (params.curve ? curve(boat, 180, 180) : []), [JSON.stringify(boat)])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const change = (v: Record<string, number>) => {
    cancelAnimationFrame(frame.current)
    setRolling(null)
    setRest(null)
    setValues(v)
  }
  const letGo = () => {
    cancelAnimationFrame(frame.current)
    // From dead upright it needs a nudge, as in real water.
    const from = Math.abs(tipped) < 0.5 ? 2 : tipped
    const end = settle(boat, from)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setRest(end)
    let s = { heel: from, rate: 0 }
    let last = 0
    const began = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.04, last ? (now - last) / 1000 : 0.016)
      last = now
      for (let i = 0; i < 6; i++) s = rollStep(boat, s, dt / 6)
      if (now - began > 9000 || (now - began > 700 && Math.abs(s.rate) < 0.6 && Math.abs(s.heel - end) < 0.4)) {
        setRolling(null)
        setRest(end)
        play('select')
        return
      }
      setRolling(s.heel)
      frame.current = requestAnimationFrame(tick)
    }
    setRest(null)
    frame.current = requestAnimationFrame(tick)
  }

  const wide = boat.hulls === 2 ? boat.spacing + boat.beam : boat.beam
  const scale = 124 / Math.max(wide * 0.62, boat.depth, 0.3)
  const x = (y: number) => W / 2 + (y - f.g[0]) * scale
  const y = (z: number) => WATER - (z - f.level) * scale
  const path = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join('') + 'Z'
  const at = (p: Pt) => tilt(p, heel * RAD)
  const lean = Math.abs(heel)
  // Where the push of the water crosses the middle line of the boat.
  const km = lean < 1 ? up.km : f.b[0] / Math.sin(heel * RAD)
  const m = at([0, km])
  const showM = lean <= 45 && y(m[1]) > 6
  const g: Pt = [x(f.g[0]), y(f.g[1])]
  const b: Pt = [x(f.b[0]), y(f.b[1])]
  const deck = boat.hulls === 2 ? [at([-(boat.spacing - boat.beam) / 2, boat.depth]), at([(boat.spacing - boat.beam) / 2, boat.depth])] : null
  const hook = boat.hang > 0 ? at([0, boat.hook]) : null
  const lever = Math.abs(f.gz) < 5e-5 ? 0 : f.gz * Math.sign(heel || 1)
  const verdict =
    rolling !== null
      ? 'Rolling…'
      : rest !== null
        ? Math.abs(rest) < 3
          ? 'It came back upright.'
          : Math.abs(rest) < 60
            ? `It rests leaning ${num(Math.abs(rest), 0)}°.`
            : 'It rolled over.'
        : f.sinks
          ? 'Too heavy: it sinks.'
          : lean < 0.5
            ? up.gm > 0
              ? 'Upright and stable.'
              : 'Balanced, but any nudge tips it.'
            : lever > 0
              ? 'The water turns it back.'
              : lever < 0
                ? 'The water tips it further.'
                : 'In balance.'
  const out: Record<Read, number> = {
    gm: up.gm * 100,
    gz: lever * 100,
    draught: up.draught * 100,
    kb: up.kb * 100,
    bm: up.bm * 100,
    km: up.km * 100,
    kg: boat.kg * 100,
    heel: lean,
  }

  return (
    <div className="plot hull">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Boat from behind, heeled ${num(heel, 0)}°. ${verdict}`}>
        <rect x={0} y={WATER} width={W} height={H - WATER} fill="var(--plot-2)" opacity={0.16} />
        {sections(boat).map((s, i) => (
          <path key={i} d={path(s.map(at))} fill="var(--surface-2)" stroke="var(--ink-2)" strokeWidth={2.5} strokeLinejoin="round" />
        ))}
        {deck && <line x1={x(deck[0][0])} y1={y(deck[0][1])} x2={x(deck[1][0])} y2={y(deck[1][1])} stroke="var(--ink-2)" strokeWidth={4} strokeLinecap="round" />}
        {f.loose.map((s, i) => s.length > 2 && <path key={i} d={path(s)} fill="var(--plot-2)" opacity={0.6} />)}
        {boat.water > 0 &&
          Array.from({ length: boat.cells - 1 }, (_, i) => {
            const c = -boat.beam / 2 + ((i + 1) * boat.beam) / boat.cells
            const [p, q] = [at([c, 0]), at([c, boat.depth])]
            return <line key={i} x1={x(p[0])} y1={y(p[1])} x2={x(q[0])} y2={y(q[1])} stroke="var(--ink-2)" strokeWidth={2} />
          })}
        <line x1={0} x2={W} y1={WATER} y2={WATER} stroke="var(--plot-2)" strokeWidth={2} />
        {hook && (
          <g stroke="var(--ink-2)" strokeWidth={2} fill="var(--ink-2)">
            <line x1={x(at([0, boat.depth])[0])} y1={y(at([0, boat.depth])[1])} x2={x(hook[0])} y2={y(hook[1])} />
            <line x1={x(hook[0])} y1={y(hook[1])} x2={x(hook[0])} y2={y(hook[1] - boat.rope)} strokeDasharray="3 4" />
            <rect x={x(hook[0]) - 6} y={y(hook[1] - boat.rope) - 5} width={12} height={10} rx={2} />
          </g>
        )}
        {lean >= 1 && lean <= 45 && <line x1={b[0]} x2={x(m[0])} y1={b[1]} y2={y(m[1])} stroke="var(--plot-2)" strokeWidth={1.5} strokeDasharray="3 5" />}
        {Math.abs(g[0] - b[0]) > 2 && <line x1={g[0]} x2={b[0]} y1={g[1]} y2={g[1]} stroke="var(--ink)" strokeWidth={3} />}
        <Arrow x={g[0]} from={g[1]} to={g[1] + 40} color="var(--plot-1)" />
        <Arrow x={b[0]} from={b[1]} to={b[1] - 40} color="var(--plot-2)" />
        {showM && <circle cx={x(m[0])} cy={y(m[1])} r={5} fill="var(--plot-3)" stroke="var(--surface)" strokeWidth={2} />}
        <circle cx={g[0]} cy={g[1]} r={6} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={2} />
        <circle cx={b[0]} cy={b[1]} r={6} fill="var(--plot-2)" stroke="var(--surface)" strokeWidth={2} />
      </svg>
      <div className="plot-legend">
        <span>
          <i style={{ background: 'var(--plot-1)' }} />G weight
        </span>
        <span>
          <i style={{ background: 'var(--plot-2)' }} />B buoyancy
        </span>
        {showM && (
          <span>
            <i style={{ background: 'var(--plot-3)' }} />M metacentre
          </span>
        )}
      </div>
      {params.curve && <Lever points={levers} heel={lean} />}
      <div className="plot-read" aria-live="polite">
        <div>
          <b className="hull-verdict">{verdict}</b>
        </div>
        <div>
          {(params.read ?? ['gm', 'gz']).map((r) => (
            <span key={r}>
              <b>{num(out[r], r === 'heel' ? 0 : 1)}</b> {NAMES[r]}
            </span>
          ))}
        </div>
      </div>
      {!params.still && (
        <button type="button" className="btn small block" data-sound="none" onClick={letGo} disabled={f.sinks}>
          Let go
        </button>
      )}
      <Sliders sliders={sliders} values={values} onChange={change} />
    </div>
  )
}

/** The lever against the angle, with a dot where the boat is now. */
function Lever({ points, heel }: { points: Pt[]; heel: number }) {
  const [w, h, l, t, b] = [W, 118, 30, 16, 20]
  const top = Math.max(...points.map((p) => p[1]), 0.01) * 1.15
  const low = Math.min(...points.map((p) => p[1]), -0.005) * 1.1
  const x = (a: number) => l + (a / 180) * (w - l - 10)
  const y = (v: number) => t + ((top - v) / (top - low)) * (h - t - b)
  const now = points.reduce((best, p) => (Math.abs(p[0] - heel) < Math.abs(best[0] - heel) ? p : best), points[0])
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Lever at ${num(now[0], 0)}°: ${num(now[1] * 100, 1)} cm`}>
      <text x={l} y={11} className="svg-text" fontSize={11} fontWeight={700}>
        lever, cm
      </text>
      <line x1={l} x2={w - 10} y1={y(0)} y2={y(0)} stroke="var(--line)" strokeWidth={2} />
      {[0, 45, 90, 135, 180].map((a) => (
        <text key={a} x={x(a)} y={h - 5} className="svg-text" fontSize={11} textAnchor={a === 180 ? 'end' : 'middle'}>
          {a}°
        </text>
      ))}
      <text x={l - 5} y={y(top / 1.15) + 4} className="svg-text" fontSize={11} textAnchor="end">
        {num((top / 1.15) * 100, 0)}
      </text>
      <polyline points={points.map((p) => `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' ')} fill="none" stroke="var(--plot-1)" strokeWidth={3} strokeLinejoin="round" />
      <circle cx={x(Math.min(180, heel))} cy={y(now[1])} r={5.5} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={2} />
    </svg>
  )
}
