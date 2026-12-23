import { useMemo, useState } from 'react'
import { areaOf, curve, densitySet, densitySolved, under, type DensitySetup } from '../engine/curves'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { num, Sliders, startValues, type Slider } from './Sliders'
import { Span } from './Span'

type Read = 'mean' | 'median' | 'mode' | 'sd' | 'skew' | 'kurt' | 'height'
export type DensityParams = Omit<DensitySetup, 'sliders'> & {
  sliders?: Slider[]
  /** What is measured, for the axis: "hours until the next jam". */
  what: string
  /** The unit the chance is spread over: "metre" gives "chance per metre". */
  per?: string
  /** Also draw the S-curve below. */
  view?: 'area' | 'both'
  /** Highest value on the axis. Without it, big enough for every slider setting. */
  top?: number
  marks?: ('mean' | 'median' | 'mode')[]
  read?: Read[]
  /** Lines at one, two and three spreads from the average. */
  sigmas?: boolean
  /** Hide the marked area. */
  plain?: boolean
  name?: string
}

const [ON, DOT, THIRD] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']
const MARK = { mean: 'var(--ink)', median: DOT, mode: THIRD }
const NAMES: Record<Read, string> = { mean: 'average', median: 'median', mode: 'highest point', sd: 'spread (SD)', skew: 'skewness', kurt: 'kurtosis', height: 'highest density' }
/** Small chances keep two real digits: 0.0031. */
const chance = (v: number) => num(v, v > 0 && v < 0.01 ? Math.min(7, 1 - Math.floor(Math.log10(v))) : 3)
const roof = (v: number) => { const p = 10 ** Math.floor(Math.log10(v)); return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((x) => x * p).find((x) => x >= v * 1.04) ?? 10 * p }

/** A curve whose area is the chance. Pull the two ends to mark a piece of it. */
export function Density({ params }: { params: DensityParams }) {
  const { from, to, snap, kind, view = 'area', marks = [], read = [] } = params
  const sliders = params.sliders ?? []
  const [set, setSet] = useState(() => startValues(sliders))
  const [[a, b], setEnds] = useState(params.start)
  const f = curve(kind)
  const s = densitySet(params, set)
  const other = params.against && { f: curve(params.against.kind), s: { ...s, ...params.against.set } }
  const about = f.about(s)
  const solved = densitySolved(params, set, [a, b])
  const top = useMemo(() => {
    if (params.top) return params.top
    const corners = (params.sliders ?? []).reduce<Record<string, number>[]>((all, x) => all.flatMap((c) => [x.min, x.max].map((v) => ({ ...c, [x.param]: v }))), [{}])
    const high = (k: typeof kind, q: Record<string, number>) => Math.max(...trace((x) => curve(k).pdf(x, q), from, to, 240).map((p) => p[1]))
    return roof(Math.max(...corners.map((c) => high(kind, { ...params.set, ...c })), ...(params.against ? [high(params.against.kind, { ...params.set, ...params.against.set })] : [])))
  }, [params, kind, from, to])
  const digits = snap < 0.1 ? 2 : snap < 1 ? 1 : 0
  const left = params.one ? from : a
  const share = areaOf(params, set, [a, b])
  const at = { mean: about.mean, median: marks.includes('median') || read.includes('median') ? under(kind, s, 0.5) : 0, mode: f.mode(s) }
  const values: Record<Read, number> = { ...at, sd: about.sd, skew: about.skew, kurt: about.kurt, height: f.pdf(f.mode(s), s) }
  const lines = params.sigmas ? [-3, -2, -1, 1, 2, 3].map((k) => ({ k, x: about.mean + k * about.sd })).filter((l) => l.x > from && l.x < to) : []
  return (
    <div className="plot">
      <Graph x={[from, to]} y={[0, top]} h={view === 'both' ? 164 : 200} yLabel={params.per ? `chance per ${params.per}` : 'density'} label={`A curve of ${params.what}. The marked area is ${num(share, 3)}`}>
        {(g) => (
          <g>
            {!params.plain && <path d={`${g.path([[left, 0], ...trace((x) => Math.min(top, f.pdf(x, s)), left, b, 160), [b, 0]])}Z`} fill={ON} fillOpacity={0.3} />}
            {lines.map((l) => (
              <g key={l.k}>
                <path d={`M${g.x(l.x)},${g.y(0)}V${g.y(top)}`} stroke="var(--line)" strokeWidth={1.4} strokeDasharray="3 4" />
                <text x={g.x(l.x)} y={g.y(top) + 6} textAnchor="middle" className="svg-text halo" fontSize={9.5}>
                  {l.k < 0 ? '−' : '+'}
                  {Math.abs(l.k)} SD
                </text>
              </g>
            ))}
            {other && <path d={g.path(trace((x) => Math.min(top, other.f.pdf(x, other.s)), from, to, 240))} stroke={DOT} strokeWidth={2.2} fill="none" strokeLinejoin="round" />}
            <path d={g.path(trace((x) => Math.min(top, f.pdf(x, s)), from, to, 320))} stroke={ON} strokeWidth={2.6} fill="none" strokeLinejoin="round" />
            {marks.map((m) => <path key={m} d={`M${g.x(at[m])},${g.y(0)}V${g.y(top) + 8}`} stroke={MARK[m]} strokeWidth={1.8} strokeDasharray="5 4" />)}
          </g>
        )}
      </Graph>
      {!params.plain && <Span ends={[a, b]} from={from} to={to} snap={snap} one={params.one} move={setEnds} />}
      <p className="small center muted" style={{ margin: '0 0 6px' }}>
        {params.what}
      </p>
      {view === 'both' && (
        <Graph x={[from, to]} y={[0, 1]} h={156} yLabel="chance of at most this much" label="The S-curve that adds the area up">
          {(g) => (
            <g fill="none">
              {[...(params.one ? [] : [left]), b].map((x, i) => <path key={i} d={`M${g.x(x)},${g.y(0)}V${g.y(f.cdf(x, s))}H${g.x(from)}`} stroke="var(--ink-2)" strokeWidth={1.2} strokeDasharray="4 4" />)}
              <path d={g.path(trace((x) => f.cdf(x, s), from, to, 240))} stroke={ON} strokeWidth={2.6} strokeLinejoin="round" />
              <path d={`M${g.x(from)},${g.y(params.one ? 0 : f.cdf(left, s))}V${g.y(f.cdf(b, s))}`} stroke={ON} strokeWidth={6} strokeLinecap="round" opacity={0.8} />
            </g>
          )}
        </Graph>
      )}
      {(other || marks.length > 0) && (
        <div className="plot-legend">
          {other && (
            <>
              <span>
                <i style={{ background: ON }} />
                {params.name}
              </span>
              <span>
                <i style={{ background: DOT }} />
                {params.against!.name}
              </span>
            </>
          )}
          {marks.map((m) => (
            <span key={m}>
              <i style={{ background: MARK[m] }} />
              {NAMES[m]}
            </span>
          ))}
        </div>
      )}
      <Sliders sliders={sliders} values={set} onChange={setSet} />
      {(params.goal || !params.plain || read.length > 0) && <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        {!params.plain && (
          <div>
            <span>
              {params.one ? `at most ${num(b, digits)}: ` : `${num(a, digits)} to ${num(b, digits)}: `}
              <b style={{ color: ON }}>{chance(share)}</b>
            </span>
            <span>
              all the rest: <b>{num(1 - share, 3)}</b>
            </span>
          </div>
        )}
        {other && !params.plain && (
          <div>
            <span>
              {params.against!.name}: <b style={{ color: DOT }}>{chance(other.f.cdf(b, other.s) - (params.one ? 0 : other.f.cdf(a, other.s)))}</b>
            </span>
          </div>
        )}
        {read.length > 0 && (
          <div>
            {read.map((r) => (
              <span key={r}>
                {NAMES[r]} <b>{Number.isFinite(values[r]) ? num(values[r], 2) : 'without end'}</b>
              </span>
            ))}
          </div>
        )}
      </div>}
    </div>
  )
}
