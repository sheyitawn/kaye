import { useState } from 'react'
import { foldsAt, type FoldsSetup } from '../engine/machinePics'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type FoldsParams = Omit<FoldsSetup, 'sliders'> & { sliders?: Slider[] }

/** The same data, cut into parts: every part is the exam once. Below, the marks of each round. */
export function Folds({ params: p }: { params: FoldsParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), q = foldsAt(p, vals), { K } = q.s, [pick, setPick] = useState(1), turn = Math.min(pick, K), two = p.names.length > 1, k = 300 / K, h = Math.min(24, 150 / K), top = 18, y0 = top + K * h + 22, worst = Math.max(40, ...q.a, ...(two ? q.b : [])), Y = (v: number) => y0 + 92 - (88 * v) / worst
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${y0 + 112}`} role="img" aria-label={`${K} rounds. ${p.names[0]}: ${num(q.out.a, 1)} percent wrong on average${two ? `, ${p.names[1]}: ${num(q.out.b, 1)}` : ''}`}>
        <text x={0} y={11} className="svg-text" fontSize={11}>all patches, cut into {K} parts; one row per round</text>
        {Array.from({ length: K }, (_, r) => <g key={r} style={{ cursor: 'pointer' }} onClick={() => setPick(r + 1)}>
          <text x={26} y={top + r * h + h / 2 + 4} textAnchor="end" className="svg-text" fontSize={10} fontWeight={r + 1 === turn ? 800 : 400}>{r + 1}</text>
          {Array.from({ length: K }, (_, c) => <rect key={c} x={34 + c * k + 1} y={top + r * h + 1} width={k - 2} height={h - 2} rx={3} fill={c === r ? 'var(--gold)' : 'var(--surface-3)'} stroke={r + 1 === turn ? 'var(--ink)' : 'none'} strokeWidth={1.6} />)}
        </g>)}
        <text x={0} y={y0 - 7} className="svg-text" fontSize={11}>wrong in each exam, %</text>
        {[0, worst / 2, worst].map((v) => <g key={v}><line x1={34} x2={334} y1={Y(v)} y2={Y(v)} stroke="var(--line)" /><text x={29} y={Y(v) + 3.5} textAnchor="end" className="svg-text" fontSize={10}>{num(v, 0)}</text></g>)}
        {([q.a, ...(two ? [q.b] : [])]).map((l, m) => <g key={m}>
          {l.map((v, r) => { const w = (k - 6) / (two ? 2 : 1); return <rect key={r} x={34 + r * k + 3 + m * w} y={Y(v)} width={Math.max(1.5, w - 1.5)} height={Math.max(1.5, Y(0) - Y(v))} rx={2} fill={m ? 'var(--plot-2)' : 'var(--plot-1)'} fillOpacity={r + 1 === turn ? 1 : 0.5} /> })}
          <line x1={34} x2={334} y1={Y(m ? q.out.b : q.out.a)} y2={Y(m ? q.out.b : q.out.a)} stroke={m ? 'var(--plot-2)' : 'var(--plot-1)'} strokeWidth={2} strokeDasharray="6 4" />
        </g>)}
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--gold)' }} />exam</span><span><i style={{ background: 'var(--surface-3)' }} />to learn from</span>{p.names.map((n, i) => <span key={n}><i style={{ background: i ? 'var(--plot-2)' : 'var(--plot-1)' }} />{n}</span>)}</div>
      <div className="plot-read"><div><span>Round {turn}: {p.names.map((n, i) => <span key={n}>{i ? ', ' : ''}{n} <b>{num((i ? q.b : q.a)[turn - 1], 0)}%</b></span>)}</span></div></div>
      <Readout p={p} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
}
