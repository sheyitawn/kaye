import { useMemo, useState } from 'react'
import { askNet, dropoutAt, dropoutSolved, type DropoutSetup } from '../engine/netPics'
import type { P2 } from '../engine/machine'
import { NetDraw } from './NetDraw'
import { Readout } from './Readout'
import { COLORS, Mark, Square, useDrag, X, Y } from './Square'
import { startValues, type Slider } from './Sliders'

export type DropoutParams = Omit<DropoutSetup, 'sliders'> & { sliders?: Slider[] }
const CELLS = 40

function You({ at, move }: { at: P2; move: (p: P2) => void }) {
  const drag = useDrag(at, 0.5, move)
  return <g {...drag} aria-label="The picture you ask about. Arrow keys move it."><circle cx={X(at[0])} cy={Y(at[1])} r={24} fill="transparent" /><circle cx={X(at[0])} cy={Y(at[1])} r={9} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2.4} /><text x={X(at[0])} y={Y(at[1]) + 4} textAnchor="middle" fontSize={11} fontWeight={800} style={{ fill: 'var(--surface)' }}>?</text></g>
}

/** For every picture some neurons sit out. Or: ask a trained network a hundred times, each time with others missing. */
export function Dropout({ params: p }: { params: DropoutParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), [turn, setTurn] = useState(1), [you, setYou] = useState<P2>(p.ask?.you ?? [5, 5]), q = dropoutAt({ ...p, set: { seed: turn, ...p.set } }, vals, you), net = 'net' in q ? q.net : undefined
  const tiles = useMemo(() => net && Array.from({ length: CELLS * CELLS }, (_, k) => askNet(net, ((k % CELLS) + 0.5) * (10 / CELLS), (Math.floor(k / CELLS) + 0.5) * (10 / CELLS))[1]), [net]), w = 10 / CELLS
  if (!p.ask || !('says' in q)) return (
    <div className="plot">
      <NetDraw sizes={'sizes' in q ? q.sizes! : []} keep={'keep' in q ? q.keep : undefined} h={190} />
      <div className="row" style={{ gap: 8 }}><button type="button" className="btn small primary" onClick={() => setTurn(turn + 1)}>Next picture</button></div>
      <Readout p={p} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
  const says = q.says!, bins = Array.from({ length: 20 }, (_, i) => says.filter((v) => Math.min(19, Math.floor(v / 5)) === i).length), top = Math.max(...bins)
  return (
    <div className="plot">
      <Square axes={p.ask.axes} label={`${Math.round(q.out.mean)} percent on average, spread ${Math.round(q.out.spread)}`}>
        {tiles?.map((s, k) => <rect key={k} x={X((k % CELLS) * w)} y={Y((Math.floor(k / CELLS) + 1) * w)} width={X(w) - X(0)} height={Y(0) - Y(w)} shapeRendering="crispEdges" fill={COLORS[s > 0.5 ? 1 : 0]} fillOpacity={0.05 + 0.34 * Math.abs(2 * s - 1)} />)}
        {q.own!.map((s, k) => <Mark key={k} x={s.x} y={s.y} c={s.c} size={3.6} />)}
        <You at={you} move={setYou} />
      </Square>
      <div className="plot-legend">{p.ask.names.map((m, k) => <span key={m}><i style={{ background: COLORS[k] }} />{m}</span>)}<span>Drag the question mark.</span></div>
      <svg viewBox="0 0 340 96" role="img" aria-label="What the hundred answers say">
        {bins.map((b, i) => <rect key={i} x={21 + 15.5 * i} y={70 - (62 * b) / top} width={13.5} height={(62 * b) / top} rx={2} fill={i < 10 ? COLORS[0] : COLORS[1]} />)}
        <line x1={20} x2={331} y1={70} y2={70} stroke="var(--ink-3)" />
        <text x={20} y={86} className="svg-text" fontSize={11}>0% {p.ask.names[1]}</text><text x={331} y={86} textAnchor="end" className="svg-text" fontSize={11}>100%</text>
      </svg>
      <Readout p={p} out={q.out} vals={vals} onVals={setVals} solved={p.goal ? dropoutSolved({ ...p, set: { seed: turn, ...p.set } } as DropoutSetup, vals, you) : undefined} />
    </div>
  )
}
