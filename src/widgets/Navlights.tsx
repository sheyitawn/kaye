import { useState } from 'react'
import { ABAFT, lightsAt, RAD, VESSELS, type Lamp, type NavlightsSetup, type Shape } from '../engine/road'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type NavlightsParams = Omit<NavlightsSetup, 'sliders'> & { sliders?: Slider[]; /** Shows her from above as well, with the arcs of her lights. */ plan?: boolean; /** Leaves out what kind of vessel it is. */ quiet?: boolean; /** Lets you switch to daylight, where she shows shapes. */ day?: boolean }
// Lights have the colours they have at sea; the side lights carry a letter as well.
const TINT = { red: '#ff4b45', green: '#2fd673', white: '#fffbe6', yellow: '#ffc93c' }
const W = 340

/** What you see from your boat at night, or by day. `turn`: her course against yours. */
export function Horizon({ kind, turn, day }: { kind: number; turn: number; day?: boolean }) {
  const { seen } = lightsAt({}, { kind, turn }), a = turn * RAD, long = 62, H = 132, water = 104, high = 74
  // Along her length to the right when she heads right; her starboard side to the right when she goes your way.
  const x = (along: number, side = 0) => W / 2 + long * along * Math.sin(a) + 15 * side * Math.cos(a), y = (up: number) => water - 8 - high * up
  const wide = Math.max(14, Math.abs(long * Math.sin(a)) + 12 * Math.abs(Math.cos(a))), shape = (s: Shape, i: number) => { const [cx, cy] = [x(0.1), y(0.95) + i * 15]; return s === 'ball' ? <circle key={i} cx={cx} cy={cy} r={6} /> : s === 'diamond' ? <path key={i} d={`M${cx},${cy - 7}l6,7l-6,7l-6,-7Z`} /> : s === 'cylinder' ? <rect key={i} x={cx - 5} y={cy - 8} width={10} height={18} /> : s === 'cones' ? <path key={i} d={`M${cx - 6},${cy - 9}h12l-6,9l6,9h-12l6,-9Z`} /> : <path key={i} d={`M${cx - 6},${cy - 7}h12l-6,12Z`} /> }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={day ? `A vessel by day, ${VESSELS[kind].shapes.length ? `showing ${VESSELS[kind].shapes.join(', ')}` : 'showing no shapes'}` : `At night you see ${seen.length ? seen.map((l) => l.tint).join(', ') : 'nothing'}`} style={{ borderRadius: 12 }}>
      <rect width={W} height={H} fill={day ? '#cfe3f3' : '#0d1420'} />
      <rect y={water} width={W} height={H - water} fill={day ? '#7fa6c4' : '#141f30'} />
      <g fill={day ? '#1b2530' : '#1a2738'}>
        <path d={`M${W / 2 - wide},${water - 13}h${2 * wide}l${-6},15h${-2 * wide + 12}Z`} />
        <path d={`M${x(-0.15) - 0.34 * wide},${water - 26}h${0.68 * wide}v14h${-0.68 * wide}Z`} />
        <path d={`M${x(0.1) - 1},${y(1.02)}h2v${water - 13 - y(1.02)}h-2Z`} />
        {day && VESSELS[kind].shapes.map(shape)}
      </g>
      {!day && seen.map((l: Lamp, i) => { const side = l.arc === 'port' ? -1 : l.arc === 'starboard' ? 1 : 0, [cx, cy] = [x(l.along, side), y(l.up)]; return <g key={i}><circle cx={cx} cy={cy} r={11} fill={TINT[l.tint]} opacity={0.22} /><circle cx={cx} cy={cy} r={5.4} fill={TINT[l.tint]} />{l.tint !== 'white' && <text x={cx} y={cy + 2.9} textAnchor="middle" fontSize={8} fontWeight={700} fill="#0d1420">{l.tint[0].toUpperCase()}</text>}</g> })}
    </svg>
  )
}

/** Her lights, as they look from your boat. */
export function Navlights({ params }: { params: NavlightsParams }) {
  const [vals, setVals] = useState(() => startValues(params.sliders ?? [])), [day, setDay] = useState(false), q = lightsAt(params, vals), H = 190, c = [W / 2, 74], R = 58
  const slice = (from: number, to: number, rad: number) => { const p = (a: number) => `${(c[0] + rad * Math.sin((q.s.turn + a) * RAD)).toFixed(1)},${(c[1] - rad * Math.cos((q.s.turn + a) * RAD)).toFixed(1)}`; return `M${c}L${p(from)}A${rad},${rad} 0 ${to - from > 180 ? 1 : 0} 1 ${p(to)}Z` }
  const has = (a: string) => VESSELS[q.s.kind].lamps.some((l) => l.arc === a)
  return (
    <div className="plot">
      {params.day && (
        <div className="segmented" role="group" aria-label="Time of day">
          {['Night', 'Day'].map((n, i) => <button key={n} type="button" className={day === !!i ? 'active' : ''} aria-pressed={day === !!i} onClick={() => setDay(!!i)}>{n}</button>)}
        </div>
      )}
      <Horizon kind={q.s.kind} turn={q.s.turn} day={day} />
      {params.plan && (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The same from above: she with the arcs of her lights, and you below">
          {has('mast') && <path d={slice(-ABAFT, ABAFT, R)} fill="var(--ink-3)" fillOpacity={0.18} />}
          {has('stern') && <path d={slice(ABAFT, 360 - ABAFT, R)} fill="var(--ink-3)" fillOpacity={0.42} />}
          {has('starboard') && <path d={slice(0, ABAFT, R * 0.72)} fill={TINT.green} fillOpacity={0.75} />}
          {has('port') && <path d={slice(-ABAFT, 0, R * 0.72)} fill={TINT.red} fillOpacity={0.75} />}
          <path d="M0,-15L8,10L0,5L-8,10Z" transform={`translate(${c[0]} ${c[1]}) rotate(${q.s.turn})`} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.4} />
          <path d={`M${c[0]},${H - 26}V${c[1] + 18}`} stroke="var(--ink-3)" strokeWidth={1.3} strokeDasharray="4 4" />
          <path d="M0,-11L6.5,7L0,3L-6.5,7Z" transform={`translate(${c[0]} ${H - 16})`} fill="var(--plot-1)" />
          <text x={c[0] + 14} y={H - 10} className="svg-text" fontSize={12}>you</text>
        </svg>
      )}
      {params.plan && (
        <div className="plot-legend">
          <span><i style={{ background: TINT.green }} />green, from ahead round to starboard</span>
          <span><i style={{ background: TINT.red }} />red, the same to port</span>
          <span>wide slice: white masthead light; behind: white sternlight</span>
        </div>
      )}
      {!params.quiet && <div className="plot-legend"><span>She is: <b>{VESSELS[q.s.kind].name}</b></span></div>}
      <Readout p={params} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
}
