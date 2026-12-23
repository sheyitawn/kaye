import { useState } from 'react'
import { narrowAt, narrowSolved, type NarrowSetup } from '../engine/trust'
import { Chips, plain } from './Chips'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type NarrowParams = Omit<NarrowSetup, 'sliders'> & { sliders?: Slider[] }
/** What still gets through a thin radio link? Tap a line to move it up. */
export function Narrow({ params: p }: { params: NarrowParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), [order, setOrder] = useState(() => p.streams.map((_, i) => i)), { s, share, out } = narrowAt(p, order, vals)
  const up = (i: number) => { const at = order.indexOf(i); if (at > 0) { const l = [...order]; [l[at - 1], l[at]] = [l[at], l[at - 1]]; setOrder(l) } }
  return (
    <div className="plot">
      <div style={{ display: 'grid', gap: 6 }}>
        {order.map((i, n) => (
          <button key={p.streams[i].name} type="button" onClick={() => up(i)} aria-label={`${p.streams[i].name}, ${Math.round(share[i])} percent. Tap to move up.`} style={{ position: 'relative', overflow: 'hidden', textAlign: 'left', padding: '8px 12px', borderRadius: 12, border: '2px solid var(--line)', background: 'var(--surface)', cursor: n ? 'pointer' : 'default', font: 'inherit', color: 'var(--ink)' }}>
            <span style={{ position: 'absolute', inset: 0, width: `${share[i]}%`, background: 'color-mix(in srgb, var(--plot-2) 26%, transparent)' }} />
            <span style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', gap: 8 }} className="small"><b>{s.rank ? `${n + 1}. ` : ''}{p.streams[i].name}</b><span>{num(p.streams[i].need, p.streams[i].need < 1 ? 1 : 0)} kbit/s · <b>{share[i] > 0 && share[i] < 1 ? '<1' : num(share[i], 0)}%</b></span></span>
          </button>
        ))}
      </div>
      <Chips sliders={p.sliders} vals={vals} onVals={setVals} />
      <Readout p={plain(p)} out={out} vals={vals} onVals={setVals} solved={p.goal ? narrowSolved(p, order, vals) : undefined} />
    </div>
  )
}
