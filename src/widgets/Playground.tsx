import { useMemo, useState } from 'react'
import { askNet, playgroundAt, type PlaygroundSetup } from '../engine/netPics'
import { NetDraw } from './NetDraw'
import { Readout } from './Readout'
import { COLORS, Mark, Square, X, Y } from './Square'
import { startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type PlaygroundParams = Omit<PlaygroundSetup, 'sliders'> & { sliders?: Slider[] }
const CELLS = 40

/** A small network, trained here and now: what it says everywhere, how it is wired, and how its price fell. */
export function Playground({ params: p }: { params: PlaygroundParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), q = useMemo(() => playgroundAt(p, vals), [p, vals]), T = q.s.epochs, [t, film] = useFilm(T, T / 5, T, 'rounds'), i = q.film.reduce((b, f, k) => (f.epoch <= t + 1e-9 ? k : b), 0), now = q.film[i], w = 10 / CELLS
  const tiles = useMemo(() => Array.from({ length: CELLS * CELLS }, (_, k) => { const s = askNet(now.net, ((k % CELLS) + 0.5) * w, (Math.floor(k / CELLS) + 0.5) * w)[1]; return Number.isFinite(s) ? s : 0.5 }), [now, w])
  const most = Math.max(0.05, ...q.film.slice(0, 1).map((f) => f.loss), ...q.film.map((f) => Math.min(f.loss, 1.5)), ...(p.curve ? q.film.map((f) => Math.min(f.fresh, 1.5)) : [])), at = (f: (typeof q.film)[number], v: number) => `${20 + (310 * f.epoch) / T},${74 - (62 * Math.min(v, most)) / most}`
  return (
    <div className="plot">
      <Square axes={p.axes} label={`Missed: ${Math.round(q.out.own)} percent of its own, ${Math.round(q.out.fresh)} percent of fresh pictures`}>
        {tiles.map((s, k) => <rect key={k} x={X((k % CELLS) * w)} y={Y((Math.floor(k / CELLS) + 1) * w)} width={X(w) - X(0)} height={Y(0) - Y(w)} shapeRendering="crispEdges" fill={COLORS[s > 0.5 ? 1 : 0]} fillOpacity={0.05 + 0.34 * Math.abs(2 * s - 1)} />)}
        {q.train.map((s, k) => <Mark key={k} x={s.x} y={s.y} c={s.c} size={4} />)}
      </Square>
      <div className="plot-legend">{p.names.map((m, k) => <span key={m}><i style={{ background: COLORS[k] }} />{m}</span>)}</div>
      <NetDraw sizes={now.net.sizes} net={now.net} h={Math.max(80, Math.min(170, 20 + 15 * q.s.units))} />
      <svg viewBox="0 0 340 92" role="img" aria-label="The price after each round">
        <line x1={20} x2={330} y1={74} y2={74} stroke="var(--edge)" />
        <path d={`M${q.film.map((f) => at(f, f.loss)).join('L')}`} fill="none" stroke="var(--plot-1)" strokeWidth={2.2} />
        {p.curve && <path d={`M${q.film.map((f) => at(f, f.fresh)).join('L')}`} fill="none" stroke="var(--plot-2)" strokeWidth={2.2} />}
        <line x1={20 + (310 * now.epoch) / T} x2={20 + (310 * now.epoch) / T} y1={8} y2={74} stroke="var(--ink-3)" strokeDasharray="4 3" />
        <text x={20} y={88} className="svg-text" fontSize={11}>price, round by round</text>
      </svg>
      {p.curve && <div className="plot-legend"><span><i style={{ background: 'var(--plot-1)' }} />price on its own pictures</span><span><i style={{ background: 'var(--plot-2)' }} />on fresh ones</span></div>}
      {film}
      <Readout p={p} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
}
