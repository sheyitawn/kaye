import { useMemo, useState } from 'react'
import { MEETINGS, trialAt, trialsAt, type TrialsSetup } from '../engine/road'
import { Board, mapper } from './Board'
import { Craft } from './Quays'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type TrialsParams = Omit<TrialsSetup, 'sliders'> & { sliders?: Slider[] }
const W = 340, L = 34, B = 34, S = W - L - 6

/** One square for every meeting there is: tap one to see it. */
export function Trials({ params }: { params: TrialsParams }) {
  const [vals, setVals] = useState(() => startValues(params.sliders ?? [])), key = JSON.stringify(vals), q = useMemo(() => trialsAt(params, JSON.parse(key)), [params, key]), { n, cells, s } = q, [lo, hi] = params.speeds, k = S / n, H = S + B + 16
  const [pick, setPick] = useState(() => Math.floor(0.7 * n) * n + Math.floor(0.75 * n)), cell = cells[pick], one = useMemo(() => trialAt(cell.hc, cell.hu, s, true), [cell, s])
  const near = one.film.reduce((m, f) => (f.d < m.d ? f : m)), r = 2.6 * s.safe + 6, m = mapper(r), mid = [(near.a[0] + near.b[0]) / 2, (near.a[1] + near.b[1]) / 2], line = (w: 'a' | 'b') => one.film.map((f, i) => `${i ? 'L' : 'M'}${m.x(f[w][0] - mid[0]).toFixed(1)},${m.y(f[w][1] - mid[1]).toFixed(1)}`).join('')
  const color = (d: number) => (d >= s.safe ? 'var(--plot-2)' : 'var(--plot-1)'), tap = (e: { clientX: number; clientY: number; currentTarget: SVGSVGElement }) => { const b = e.currentTarget.getBoundingClientRect(), j = Math.floor((((e.clientX - b.left) / b.width) * W - L) / k), i = n - 1 - Math.floor((((e.clientY - b.top) / b.height) * H - 16) / k); if (i >= 0 && i < n && j >= 0 && j < n) setPick(i * n + j) }
  const step = (by: number) => setPick((p) => Math.max(0, Math.min(n * n - 1, p + by)))
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="slider" tabIndex={0} aria-label="Every meeting. Arrow keys pick another." aria-valuenow={pick} aria-valuetext={`Her course ${num(cell.hc, 0)} degrees, ${num(cell.hu, 1)} metres per second: ${num(cell.d, 0)} metres`} style={{ cursor: 'pointer' }} onClick={tap} onKeyDown={(e) => { const by = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: n, ArrowDown: -n }[e.key]; if (by) { e.preventDefault(); step(by) } }}>
        <text x={2} y={11} className="svg-text" fontSize={11}>her speed, m/s</text>
        {cells.map((c, p) => { const [i, j] = [Math.floor(p / n), p % n]; return <rect key={p} x={L + j * k + 0.5} y={16 + (n - 1 - i) * k + 0.5} width={k - 1} height={k - 1} rx={1.5} fill={color(c.d)} fillOpacity={c.d >= s.safe ? 0.25 : c.d < s.safe / 4 ? 1 : 0.55} /> })}
        <rect x={L + (pick % n) * k - 1} y={16 + (n - 1 - Math.floor(pick / n)) * k - 1} width={k + 2} height={k + 2} rx={2} fill="none" stroke="var(--ink)" strokeWidth={2.4} />
        {[0, 90, 180, 270, 360].map((a) => <text key={a} x={L + (S * a) / 360} y={H - 18} textAnchor={a === 360 ? 'end' : a ? 'middle' : 'start'} className="svg-text" fontSize={10}>{a}°</text>)}
        {[lo, (lo + hi) / 2, hi].map((v, i) => <text key={v} x={L - 5} y={16 + S - (S * i) / 2 + (i === 2 ? 9 : i ? 4 : 0)} textAnchor="end" className="svg-text" fontSize={10}>{v}</text>)}
        <text x={W - 6} y={H - 4} textAnchor="end" className="svg-text" fontSize={11}>her course (yours is 0°)</text>
      </svg>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--plot-1)' }} />collision, or too close (paler)</span>
        <span><i style={{ background: 'var(--plot-2)', opacity: 0.4 }} />clear</span>
        <span>Tap a square.</span>
      </div>
      <Board r={r} snap={1} bare handles={[]} label={`This meeting: closest ${num(cell.d, 0)} metres`}>
        <circle cx={m.x(near.a[0] - mid[0])} cy={m.y(near.a[1] - mid[1])} r={s.safe * m.k} fill="var(--plot-3)" fillOpacity={0.12} stroke="var(--plot-3)" />
        <path d={line('a')} fill="none" stroke="var(--plot-1)" strokeWidth={2.4} />
        <path d={line('b')} fill="none" stroke="var(--plot-2)" strokeWidth={2.4} />
        <Craft at={[near.b[0] - mid[0], near.b[1] - mid[1], (near.b[2] * Math.PI) / 180]} m={m} color="var(--plot-2)" size={1.4} />
        <Craft at={[near.a[0] - mid[0], near.a[1] - mid[1], (near.a[2] * Math.PI) / 180]} m={m} color="var(--plot-1)" />
      </Board>
      <div className="plot-legend">
        <span>This one: <b>{MEETINGS[cell.kind]}</b></span>
        <span>closest <b>{num(cell.d, 0)} m</b></span>
      </div>
      <Readout p={params} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
}
