import { useMemo, useState } from 'react'
import { build, inLoop, locusSolved, poleReads, polesAt, roots, series, type C, type LocusSetup } from '../engine/loops'
import { Reads, StepPanel, type Read } from './Bode'
import { ticks } from '../engine/plotModels'
import { Sliders, num, type Slider } from './Sliders'

export interface LocusParams extends LocusSetup {
  gain: Slider
  /** Left, right and top edge of the picture. */
  box: [number, number, number]
  /** Draws the wedge in which swings are damped at least this well. */
  wedge?: number
  step?: { y?: [number, number]; load?: number }
  read?: Read[]
}

const W = 340
/** Closer to the vertical line than this counts as on it. */
const EDGE = 1e-4
const H = 260

/** The poles of the closed loop, and the tracks they run on as the gain grows. */
export function Locus({ params }: { params: LocusParams }) {
  const { gain, box: [a, b, top], T = 20 } = params
  const [k, setK] = useState(gain.value)
  const kx = Math.min((W - 24) / (b - a), (H - 24) / (2 * top))
  const X = (v: number) => W / 2 + (v - (a + b) / 2) * kx
  const Y = (v: number) => H / 2 - v * kx
  const tracks = useMemo(() => {
    const ks = Array.from({ length: 401 }, (_, i) => gain.min + (i / 400) ** 2 * (gain.max - gain.min))
    return ks.flatMap((g) => polesAt(params, g))
    // The lesson's settings never change while it's on screen.
  }, [])
  const vals = { [gain.param]: k }
  const now = polesAt(params, k)
  const l = series(build(params.plant, { [gain.param]: 1 }), build(params.ctrl, { [gain.param]: 1 }))
  const inside = (z: C) => X(z[0]) > -20 && X(z[0]) < W + 20 && Y(z[1]) > -20 && Y(z[1]) < H + 20
  const reads = poleReads(now)
  const get = (n: string) => (n === 'right' ? now.filter((z) => z[0] > 0).length : n === gain.param ? k : reads[n as 'left'])
  const edge = 2 * top
  const lean = params.wedge && Math.sqrt(1 - params.wedge ** 2) / params.wedge
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Poles of the closed loop at gain ${num(k)}: ${now.map((z) => `${num(z[0])}${z[1] ? ` ${z[1] > 0 ? 'plus' : 'minus'} ${num(Math.abs(z[1]))}j` : ''}`).join(', ')}.`}>
        <rect x={X(0)} y={0} width={Math.max(0, W - X(0))} height={H} fill="var(--plot-2)" fillOpacity={0.08} />
        {lean !== undefined && lean !== 0 && <path d={`M${X(-edge / lean)},${Y(edge)}L${X(0)},${Y(0)}L${X(-edge / lean)},${Y(-edge)}`} fill="var(--ink-3)" fillOpacity={0.14} stroke="var(--ink-3)" strokeWidth={1.2} strokeDasharray="5 4" />}
        <path d={`M0,${Y(0)}H${W}M${X(0)},0V${H}`} stroke="var(--ink-3)" strokeWidth={1.2} />
        {ticks(a, b, 5).filter((v) => v !== 0).map((v) => (
          <text key={v} x={X(v)} y={Y(0) + 13} textAnchor="middle" className="svg-text halo" fontSize={10}>
            {String(v).replace('-', '−')}
          </text>
        ))}
        {ticks(-top, top, 4).filter((v) => v !== 0).map((v) => (
          <text key={v} x={W - 4} y={Y(v) + 3.5} textAnchor="end" className="svg-text halo" fontSize={10}>
            {String(v).replace('-', '−')}j
          </text>
        ))}
        {tracks.filter(inside).map((z, i) => <circle key={i} cx={X(z[0])} cy={Y(z[1])} r={1.3} fill="var(--ink-3)" />)}
        {roots(l.num).filter(inside).map((z, i) => <circle key={i} cx={X(z[0])} cy={Y(z[1])} r={6} fill="var(--surface)" stroke="var(--plot-3)" strokeWidth={2.4} />)}
        {roots(l.den).filter(inside).map((z, i) => <path key={i} d={`M${X(z[0]) - 5},${Y(z[1]) - 5}l10,10m0,-10l-10,10`} stroke="var(--ink-3)" strokeWidth={2.2} strokeLinecap="round" />)}
        {now.filter(inside).map((z, i) => <circle key={i} cx={X(z[0])} cy={Y(z[1])} r={6.5} fill={z[0] > EDGE ? 'var(--plot-2)' : 'var(--plot-1)'} stroke="var(--surface)" strokeWidth={2} />)}
        <text x={W - 6} y={14} textAnchor="end" className="svg-text halo" fontSize={11}>
          runs away
        </text>
        <text x={6} y={14} className="svg-text halo" fontSize={11}>
          dies out
        </text>
      </svg>
      <div className="plot-x">
        <span>{now.some((z) => z[0] > EDGE) ? 'A pole is on the right: it runs away.' : now.some((z) => z[0] > -EDGE) ? 'A pole is on the edge: it never comes to rest.' : 'All poles on the left: it comes to rest.'}</span>
      </div>
      {params.step && <StepPanel line={inLoop(build(params.plant, vals), build(params.ctrl, vals), T, params.step.load)} T={T} y={params.step.y ?? [0, 2]} load={params.step.load} />}
      <Reads read={params.read} get={get} goal={params.goal} solved={locusSolved(params, k)} />
      <Sliders sliders={[gain]} values={vals} onChange={(v) => setK(v[gain.param])} />
    </div>
  )
}
