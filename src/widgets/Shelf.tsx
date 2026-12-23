import { useState } from 'react'
import { shelfAt, shelfDraw, shelfSolved, type ShelfSetup } from '../engine/studies'
import { seeded } from '../engine/filters'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type ShelfParams = Omit<ShelfSetup, 'sliders'> & { sliders: Slider[] }
/** A shelf of foods that do nothing at all. Test each one, and see what shines. */
export function Shelf({ params: p }: { params: ShelfParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders)), { s, cut, out } = shelfAt(p, vals), [draws, setDraws] = useState<number[][]>(() => { const dice = seeded(5); return [shelfDraw(p.foods.length, dice)] }), now = draws.at(-1)!.slice(0, s.tests), hit = (d: number[]) => d.slice(0, s.tests).some((v) => v < cut), rounds = draws.length - 1, struck = draws.slice(1).filter(hit).length
  const again = (n: number) => setDraws((o) => [...o, ...Array.from({ length: n }, () => shelfDraw(p.foods.length, Math.random))].slice(-5001))
  return (
    <div className="plot">
      <div className="shelf" role="group" aria-label={`${now.filter((v) => v < cut).length} of ${s.tests} foods pass the line`}>
        {now.map((v, i) => <div key={i} data-hit={v < cut || undefined}><span>{p.foods[i]}</span><b>{v < 0.001 ? '<0.001' : num(v, v < 0.095 ? 3 : 2)}</b></div>)}
      </div>
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
        {[1, 100].map((n) => <button key={n} type="button" className="btn small" onClick={() => again(n)}>{n === 1 ? 'Test them all again' : '100 rounds'}</button>)}
      </div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} solved={p.goal ? shelfSolved(p, vals, rounds) : undefined} />
      {rounds > 0 && <div className="plot-read"><div><span>rounds <b>{rounds}</b></span><span>with at least one hit <b>{num((100 * struck) / rounds, 0)}%</b></span></div></div>}
    </div>
  )
}
