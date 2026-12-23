import { useState } from 'react'
import { boxes, curve, drawFrom, histogramSolved, type HistogramSetup } from '../engine/curves'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { num, Sliders } from './Sliders'

export type HistogramParams = HistogramSetup & {
  what: string
  /** Short unit for the boxes: "m". */
  unit?: string
  /** Long unit: "metre" gives "share per metre". */
  one: string
}

const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']
const nice = (v: number) => { const p = 10 ** Math.floor(Math.log10(v)); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((x) => x * p).find((x) => x >= v * 1.05) ?? 10 * p }

/** Draws fall into boxes. Make the boxes narrower, and see which height settles down. */
export function Histogram({ params }: { params: HistogramParams }) {
  const { kind, set = {}, from, to, widths, one } = params
  const [values, setValues] = useState<number[]>([])
  const [w, setW] = useState(widths.indexOf(params.width))
  const [per, setPer] = useState(!!params.per)
  const width = widths[w]
  const bars = boxes(values, from, to, width).map((b) => ({ x: b.x, h: per ? b.share / width : b.share }))
  const truth = trace((x) => curve(kind).pdf(x, set), from, to, 240)
  const top = nice(Math.max(per ? Math.max(...truth.map((p) => p[1])) * 1.15 : 0.02, ...bars.map((b) => b.h)))
  const n = values.length
  const add = (k: number) => setValues((v) => (v.length >= 20000 ? v : [...v, ...Array.from({ length: k }, () => drawFrom(kind, set, Math.random))]))
  return (
    <div className="plot">
      <div className="segmented" style={{ marginBottom: 10 }}>
        {[`share per box`, `share per ${one}`].map((name, i) => (
          <button key={name} type="button" aria-pressed={per === !!i} onClick={() => setPer(!!i)}>
            {name}
          </button>
        ))}
      </div>
      <Graph x={[from, to]} y={[0, top]} h={196} yLabel={per ? `share per ${one}` : 'share in each box'} label={`${n} values in boxes ${width} wide`}>
        {(g) => (
          <g>
            {bars.map((b) => <rect key={b.x} x={g.x(b.x) + 0.4} y={g.y(b.h)} width={Math.max(0.6, g.x(b.x + width) - g.x(b.x) - 0.8)} height={g.y(0) - g.y(b.h)} fill={ON} fillOpacity={0.62} />)}
            {per && <path d={g.path(truth)} stroke={DOT} strokeWidth={2.2} fill="none" />}
          </g>
        )}
      </Graph>
      <p className="small center muted" style={{ margin: '0 0 8px' }}>
        {params.what}
      </p>
      <div className="row center" style={{ gap: 8 }}>
        {[1, 100, 1000].map((k) => (
          <button key={k} type="button" className="btn small" onClick={() => add(k)}>
            {k === 1 ? 'Once' : `${k} times`}
          </button>
        ))}
      </div>
      <Sliders sliders={[{ param: 'w', label: 'width of a box', min: 0, max: widths.length - 1, step: 1, value: w, names: widths.map((x) => (params.unit ? `${x} ${params.unit}` : String(x))) }]} values={{ w }} onChange={(v) => setW(v.w)} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={histogramSolved(params, n, width, per)} />
        <div>
          <span>
            {n} {n === 1 ? 'value' : 'values'}
          </span>
          <span>
            highest box <b style={{ color: ON }}>{num(Math.max(...bars.map((b) => b.h)), 3)}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
