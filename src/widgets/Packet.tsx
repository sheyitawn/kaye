import { useState } from 'react'
import { packetAt, packetSolved, type PacketSetup } from '../engine/food'
import { Goal } from './Goal'
import { num, Sliders, withUnit } from './Sliders'

const ROWS: [keyof PacketSetup['per'], string, string, number, boolean?][] = [['kcal', 'Energy', 'kcal', 0], ['fat', 'Fat', 'g', 1], ['sat', 'of which saturated', 'g', 1, true], ['carb', 'Carbohydrate', 'g', 1], ['sugar', 'of which sugars', 'g', 1, true], ['fibre', 'Fibre', 'g', 1], ['protein', 'Protein', 'g', 1], ['salt', 'Salt', 'g', 2], ['na', 'Sodium', 'mg', 0]]

/** The back of a packet: the maker’s column for 100, and yours for what you really eat. */
export function Packet({ params: p }: { params: PacketSetup }) {
  const [eat, setEat] = useState(p.eat ?? p.serving), out = packetAt(p, eat), top = p.size * (p.packs ?? 1)
  return (
    <div className="plot">
      <table className="packet">
        <caption>{p.name}, {p.size} {p.unit}</caption>
        <thead><tr><th scope="col"> </th><th scope="col">per 100 {p.unit}</th><th scope="col">you: {num(eat, 0)} {p.unit}</th></tr></thead>
        <tbody>
          {ROWS.filter(([k]) => p.per[k] !== undefined).map(([k, label, unit, digits, sub]) => { const day = out[`${k}Day`]; return (
            <tr key={k}>
              <th scope="row" style={sub ? { paddingLeft: 16, fontWeight: 600 } : undefined}>{label}</th>
              <td>{withUnit(num(p.per[k]!, digits), unit)}</td>
              <td><b>{withUnit(num(out[k], digits), unit)}</b>{day !== undefined && <span className="packet-bar" title={`${num(day, 0)}% of a day`}><i style={{ width: `${Math.min(100, day)}%`, background: day > 100 ? 'var(--red)' : 'var(--plot-1)' }} /></span>}</td>
            </tr>
          ) })}
        </tbody>
      </table>
      <Sliders sliders={[{ param: 'eat', label: 'How much do you have?', min: 0, max: top, step: p.step ?? 5, value: eat, unit: p.unit }]} values={{ eat }} onChange={(v) => setEat(v.eat)} />
      <div className="row center" style={{ gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
        <button type="button" className="btn small ghost" onClick={() => setEat(p.serving)}>One “serving” ({p.serving} {p.unit})</button>
        <button type="button" className="btn small ghost" onClick={() => setEat(p.size)}>The whole packet</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={packetSolved(p, eat)} />
        <div>
          <span>servings <b>{num(out.servings, 1)}</b></span>
          {ROWS.filter(([k]) => out[`${k}Day`] !== undefined).map(([k, label]) => <span key={k}>{label.replace('of which ', '').toLowerCase()} <b>{num(out[`${k}Day`], 0)}%</b> of a day</span>)}
        </div>
      </div>
    </div>
  )
}
