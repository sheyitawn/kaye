import { useId, useMemo, useState } from 'react'
import { carpetSolved, inLand, land, margin, regionChance, type CarpetSetup } from '../engine/pairs'
import type { Pt } from '../engine/plotModels'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'

export type CarpetParams = Omit<CarpetSetup, 'sliders'> & {
  sliders?: Slider[]
  names: [string, string]
  /** Highest value of the slice picture. */
  high: number
  /** A name for the marked part: "y is larger". */
  part?: string
}
const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']
const [N, SHADES] = [44, 12]
/** Edges of the pieces that aren’t square. */
const EDGE: Partial<Record<CarpetSetup['kind'], Pt[]>> = {
  disc: Array.from({ length: 73 }, (_, i): Pt => [Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)]),
  stick: [[0, 0], [1, 0], [1, 1]],
  corner: [[0, 0], [1, 0], [0, 1]],
}

/** Chance spread over a piece of the plane, darker where there is more. Slide a cut across it, or mark a part. */
export function Carpet({ params }: { params: CarpetParams }) {
  const { kind, names, region } = params
  const sliders = params.sliders ?? []
  const clip = useId()
  const shape = EDGE[kind]
  const [set, setSet] = useState(() => startValues(sliders))
  const [x, setX] = useState(params.slice?.value)
  const [stretched, setStretched] = useState(false)
  const s = useMemo(() => ({ ...params.set, ...set }), [params.set, set])
  const [bx, by] = [land(kind).x(s), land(kind).y(s)]
  const [dx, dy] = [(bx[1] - bx[0]) / N, (by[1] - by[0]) / N]
  // Cells of the same shade share one path.
  const shades = useMemo(() => {
    const [ax, ay] = [land(kind).x(s), land(kind).y(s)]
    const [cx, cy] = [(ax[1] - ax[0]) / N, (ay[1] - ay[0]) / N]
    const top = land(kind).top(s)
    const cells: Pt[][] = Array.from({ length: SHADES + 1 }, () => [])
    // A cell that the edge cuts takes the height of a corner inside; the drawing is clipped to the edge.
    const at = EDGE[kind] ? [[0.5, 0.5], [1, 0], [0, 0], [1, 1], [0, 1]] : [[0.5, 0.5]]
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const p: Pt = [ax[0] + i * cx, ay[0] + j * cy]; cells[Math.min(SHADES, Math.ceil((at.reduce((v, [a, b]) => v || inLand(kind, p[0] + a * cx, p[1] + b * cy, s), 0) / top) * SHADES))].push(p) }
    return cells
  }, [kind, s])
  const chance = useMemo(() => (region ? regionChance(params, set) : 0), [params, region, set])
  const all = x === undefined ? 0 : margin(kind, x, s)
  const solved = carpetSolved(params, set, x, stretched)
  const t = s.t ?? 0
  const [lo, hi] = [Math.min(bx[0], by[0]), Math.max(bx[1], by[1])]
  const edge: Pt[] = region === 'above' ? [[lo, lo], [lo, hi], [hi, hi]] : region === 'sum' ? [[lo, lo], [t - lo, lo], [lo, t - lo]] : region === 'apart' ? [[lo, lo], [lo, lo + t], [hi - t, hi], [hi, hi], [hi, hi - t], [lo + t, lo]] : [[lo, lo], [t, lo], [t, t], [lo, t]]
  const slice = x === undefined ? [] : trace((y) => inLand(kind, x, y, s) / (stretched && all > 1e-9 ? all : 1), by[0], by[1], 300)
  return (
    <div className="plot">
      <Graph x={bx} y={by} square xLabel={names[0]} yLabel={names[1]} label={`Chance over ${names[0]} and ${names[1]}`} handle={x === undefined ? undefined : { name: `The cut at ${names[0]}`, at: [x, by[0]], color: DOT, snap: params.slice!.step, move: setX }}>
        {(g) => {
          const cell = ([a, b]: Pt) => `M${g.x(a).toFixed(1)},${g.y(b).toFixed(1)}H${(g.x(a + dx) + 0.4).toFixed(1)}V${(g.y(b + dy) - 0.4).toFixed(1)}H${g.x(a).toFixed(1)}Z`
          const paint = (color: string) => <g clipPath={shape && `url(#${clip}edge)`}>{shades.map((c, i) => i > 0 && c.length > 0 && <path key={i} d={c.map(cell).join('')} fill={color} fillOpacity={0.1 + (0.75 * i) / SHADES} />)}</g>
          return (
            <g>
              {shape && (
                <clipPath id={`${clip}edge`}>
                  <path d={`${g.path(shape)}Z`} />
                </clipPath>
              )}
              {paint(region ? 'var(--ink-3)' : ON)}
              {region && (
                <g>
                  <clipPath id={clip}>
                    <path d={`M${edge.map((p) => `${g.x(p[0])},${g.y(p[1])}`).join('L')}Z`} />
                  </clipPath>
                  <g clipPath={`url(#${clip})`}>
                    <rect x={g.x(bx[0])} y={g.y(by[1])} width={g.x(bx[1]) - g.x(bx[0])} height={g.y(by[0]) - g.y(by[1])} fill="var(--surface)" />
                    {paint(ON)}
                  </g>
                  <path d={`M${edge.map((p) => `${g.x(p[0])},${g.y(p[1])}`).join('L')}Z`} fill="none" stroke={ON} strokeWidth={2} />
                </g>
              )}
              {x !== undefined && <path d={`M${g.x(x)},${g.y(by[0])}V${g.y(by[1])}`} stroke={DOT} strokeWidth={3} />}
            </g>
          )
        }}
      </Graph>
      {x !== undefined && (
        <>
          <Graph x={by} y={[0, params.high]} h={138} yLabel={`the cut along ${names[1]}, ${stretched ? 'made to have area 1' : 'as it is'}`} label={`The cut at ${num(x, 2)}`}>
            {(g) => (
              <g>
                <path d={`${g.path([[by[0], 0], ...slice.map((p): Pt => [p[0], Math.min(params.high * 1.05, p[1])]), [by[1], 0]])}Z`} fill={DOT} fillOpacity={0.24} stroke={DOT} strokeWidth={2.2} />
              </g>
            )}
          </Graph>
          <div className="row center" style={{ marginTop: 4 }}>
            <button type="button" className="btn small" aria-pressed={stretched} onClick={() => setStretched(!stretched)}>
              {stretched ? 'Back to the raw cut' : 'Make its area 1'}
            </button>
          </div>
        </>
      )}
      <Sliders sliders={sliders} values={set} onChange={setSet} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          {x !== undefined && (
            <>
              <span>
                {names[0]} = <b style={{ color: DOT }}>{num(x, 2)}</b>
              </span>
              <span>
                area of the cut <b style={{ color: DOT }}>{num(stretched && all > 1e-9 ? 1 : all, 2)}</b>
              </span>
            </>
          )}
          {region && (
            <span>
              {params.part ?? 'chance of the marked part'} <b style={{ color: ON }}>{num(chance, 3)}</b>
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
