import { useState } from 'react'
import { WORKS, carbonsAt, run, worksMoves, worksSolved, worksStart, type Scene, type WorksSetup } from '../engine/fuel'
import { Goal } from './Goal'

type Row = { ids: string[]; label: string; as: 'coin' | 'van' | 'beads' | 'dot' | 'count'; n?: number; tint?: string; text?: string; hide?: (have: Record<string, number>, used: string[]) => boolean }
const ATP: Row = { ids: ['atp'], label: 'ATP', as: 'coin' }, NAD: Row = { ids: ['nadh', 'nad'], label: 'carriers', as: 'van', text: 'NADH|NAD⁺' }, AIR: Row = { ids: ['o'], label: 'oxygen', as: 'dot', tint: 'var(--red)', text: 'O' }
/** What stands on the shelves under each picture. */
const SHELVES: Record<Scene, Row[]> = {
  split: [{ ids: ['glu'], label: 'glucose', as: 'beads', n: 6 }, { ids: ['pyr'], label: 'pyruvate', as: 'beads', n: 3 }, { ids: ['lac'], label: 'lactate', as: 'beads', n: 3, tint: 'var(--plot-2)', hide: (_, u) => !u.includes('lac') }, { ids: ['burnt'], label: 'sent on', as: 'beads', n: 3, tint: 'var(--plot-3)', hide: (_, u) => !u.includes('burn') }, NAD, ATP, { ...AIR, hide: (_, u) => !u.includes('chain') }],
  wheel: [{ ids: ['ac'], label: 'acetyl-CoA', as: 'beads', n: 2 }, { ids: ['co2'], label: 'CO₂ gone', as: 'dot', tint: 'var(--ink-3)', text: 'C' }, NAD, { ids: ['fadh', 'fad'], label: 'carriers', as: 'van', text: 'FADH₂|FAD' }, { ids: ['gtp'], label: 'GTP', as: 'coin', text: 'GTP' }, { ...AIR, hide: (_, u) => !u.includes('unload') }],
  dam: [{ ids: ['nadh'], label: 'NADH', as: 'van', text: 'NADH' }, { ids: ['fadh'], label: 'FADH₂', as: 'van', text: 'FADH₂', hide: (_, u) => !u.includes('fadh') }, AIR, { ids: ['water'], label: 'water made', as: 'dot', tint: 'var(--plot-1)', text: 'w' }, { ids: ['adp'], label: 'ADP', as: 'coin', text: 'ADP' }, ATP, { ids: ['heat'], label: 'heat', as: 'count', hide: (_, u) => !u.includes('hole') }],
  chop: [{ ids: ['ac'], label: 'acetyl-CoA', as: 'beads', n: 2 }, { ids: ['nadh'], label: 'NADH', as: 'van', text: 'NADH' }, { ids: ['fadh'], label: 'FADH₂', as: 'van', text: 'FADH₂' }, { ids: ['atp'], label: 'ATP', as: 'count' }],
  urea: [{ ids: ['aa'], label: 'amino acids', as: 'beads', n: 3 }, { ids: ['nh3'], label: 'ammonia', as: 'dot', tint: 'var(--red)', text: 'N' }, { ids: ['urea'], label: 'urea', as: 'dot', tint: 'var(--gold)', text: 'U' }, { ids: ['passed'], label: 'in the urine', as: 'dot', tint: 'var(--gold)', text: 'U' }, { ids: ['skel'], label: 'skeletons', as: 'beads', n: 3, tint: 'var(--plot-3)' }, { ids: ['glc'], label: 'glucose', as: 'beads', n: 6 }],
  drink: [{ ids: ['eth'], label: 'alcohol', as: 'dot', tint: 'var(--plot-1)', text: 'A' }, { ids: ['ald'], label: 'acetaldehyde', as: 'dot', tint: 'var(--red)', text: '!' }, { ids: ['acet'], label: 'acetate', as: 'dot', tint: 'var(--plot-3)', text: 'a' }, NAD, AIR],
}
const LEFT = 104, ROOM = 230
function Shelf({ row, have, y }: { row: Row; have: Record<string, number>; y: number }) {
  const list = row.ids.flatMap((id, k) => Array.from({ length: Math.max(0, have[id] ?? 0) }, () => k)), tint = row.tint ?? 'var(--gold)', wide = row.as === 'van' ? 45 : row.as === 'coin' ? 34 : row.as === 'beads' ? (row.n ?? 2) * 12 + 8 : 20, fits = Math.min(list.length, Math.floor(ROOM / wide)), more = list.length - fits, shown = more > 0 ? fits - 1 : fits, text = (row.text ?? 'ATP').split('|')
  return (
    <g>
      <text x={LEFT - 10} y={y + 4} textAnchor="end" className="svg-text" fontSize={11.5}>{row.label}</text>
      <path d={`M${LEFT},${y + 13}H336`} stroke="var(--line)" />
      {row.as === 'count' && <text x={LEFT + 2} y={y + 5} className="svg-text" fontSize={15} fontWeight={800}>{have[row.ids[0]] ?? 0}</text>}
      {row.as !== 'count' && list.slice(0, shown).map((k, i) => {
        const x = LEFT + i * wide
        if (row.as === 'beads') return <g key={i}><path d={`M${x + 6},${y}h${((row.n ?? 2) - 1) * 12}`} stroke="var(--ink-2)" strokeWidth={2.4} />{Array.from({ length: row.n ?? 2 }, (_, b) => <circle key={b} cx={x + 6 + b * 12} cy={y} r={4.8} fill={tint} stroke="var(--ink-2)" strokeWidth={1.4} />)}</g>
        if (row.as === 'dot') return <g key={i}><circle cx={x + 9} cy={y} r={8} fill={tint} /><text x={x + 9} y={y + 3.6} textAnchor="middle" fontSize={10} fontWeight={800} fill="var(--surface)">{row.text}</text></g>
        const full = row.as === 'coin' ? text[0] !== 'ADP' : k === 0
        return <g key={i}><rect x={x} y={y - 9} width={wide - 4} height={18} rx={9} fill={full ? 'var(--soft-gold)' : 'var(--surface)'} stroke={full ? 'var(--gold)' : 'var(--ink-3)'} strokeWidth={1.8} strokeDasharray={full ? undefined : '4 3'} /><text x={x + (wide - 4) / 2} y={y + 3.6} textAnchor="middle" className="svg-text" fontSize={row.as === 'coin' ? 9.5 : 10} fontWeight={700}>{text[k] ?? text[0]}</text></g>
      })}
      {row.as !== 'count' && more > 0 && <text x={LEFT + shown * wide + 2} y={y + 4} className="svg-text" fontSize={12} fontWeight={700}>… {list.length}</text>}
      {row.as !== 'count' && !list.length && <text x={LEFT + 2} y={y + 4} className="svg-text" fontSize={12} opacity={0.6}>none</text>}
    </g>
  )
}
/** The citric acid cycle: six places on a circle, and the molecule that goes round. */
function Wheel({ have }: { have: Record<string, number> }) {
  const at = have.at, spot = (k: number, r = 62) => { const a = -Math.PI / 2 + (k * Math.PI) / 3; return [170 + r * Math.cos(a), 88 + r * Math.sin(a)] as const }, n = carbonsAt(at), [x, y] = spot(at), LEAVES = ['', 'CO₂, NADH', 'CO₂, NADH', 'GTP', 'FADH₂', 'NADH']
  return (
    <g>
      <circle cx={170} cy={88} r={62} fill="none" stroke="var(--line)" strokeWidth={9} />
      {LEAVES.map((t, k) => { const [a, b] = spot(k + 0.5), [u, v] = spot(k + 0.5, 78), deg = (k + 0.5) * 60; return <g key={k}><path d="M-5,-5L4,0L-5,5" transform={`translate(${a},${b}) rotate(${deg})`} fill="none" stroke="var(--ink-3)" strokeWidth={2} /><text x={u} y={v + 4} textAnchor={u > 172 ? 'start' : 'end'} className="svg-text" fontSize={10.5} fontWeight={k + 1 === at ? 800 : 500}>{k ? t : 'joins: 2 C'}</text></g> })}
      <g style={{ transition: 'transform 0.4s' }} transform={`translate(${x},${y})`}>
        <circle r={19} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.2} />
        {Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n - Math.PI / 2; return <circle key={i} cx={11 * Math.cos(a)} cy={11 * Math.sin(a)} r={4.4} fill="var(--gold)" stroke="var(--ink-2)" strokeWidth={1.2} /> })}
      </g>
      <text x={170} y={86} textAnchor="middle" className="svg-text" fontSize={16} fontWeight={800}>{n} carbons</text><text x={170} y={103} textAnchor="middle" className="svg-text" fontSize={11}>full turns: {have.turns}</text>
    </g>
  )
}
/** Protons behind a membrane, the pumps on the left, the turbine on the right. */
function Dam({ have, hole }: { have: Record<string, number>; hole: boolean }) {
  return (
    <g>
      <rect x={6} y={6} width={328} height={76} rx={10} fill="var(--soft-blue)" opacity={0.55} /><text x={14} y={20} className="svg-text" fontSize={10.5}>between the membranes</text>
      {Array.from({ length: have.out }, (_, i) => <g key={i}><circle cx={30 + (i % 10) * 31} cy={i < 10 ? 66 : 42} r={8.5} fill="var(--red)" /><text x={30 + (i % 10) * 31} y={(i < 10 ? 66 : 42) + 3.5} textAnchor="middle" fontSize={9} fontWeight={800} fill="var(--surface)">H⁺</text></g>)}
      <rect x={6} y={82} width={328} height={17} fill="var(--gold)" opacity={0.55} />
      <rect x={38} y={76} width={66} height={29} rx={9} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} /><text x={71} y={94} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={700}>pumps ↑</text>
      {hole && <><rect x={156} y={80} width={20} height={21} fill="var(--surface)" stroke="var(--ink-2)" strokeWidth={1.6} strokeDasharray="4 3" /><text x={166} y={115} textAnchor="middle" className="svg-text" fontSize={10.5}>hole</text></>}
      <g transform={`translate(262,96)`}><circle r={24} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} /><g style={{ transition: 'transform 0.5s' }} transform={`rotate(${have.atp * 120})`}>{[0, 120, 240].map((d) => <path key={d} d="M0,0V-19" transform={`rotate(${d})`} stroke={d ? 'var(--ink-2)' : 'var(--red)'} strokeWidth={5} strokeLinecap="round" />)}</g></g>
      <text x={262} y={135} textAnchor="middle" className="svg-text" fontSize={10.5}>turbine</text><text x={14} y={135} className="svg-text" fontSize={10.5}>inside the mitochondrion</text>
    </g>
  )
}
/** A fatty acid as a zigzag of carbons, and the place of the next cut. */
function Chain({ have }: { have: Record<string, number> }) {
  const n = have.c, dx = Math.min(17, 290 / Math.max(1, n)), at = (i: number) => [22 + i * dx, i % 2 ? 26 : 42] as const, cut = n > 3 ? (at(n - 3)[0] + at(n - 2)[0]) / 2 : 0
  if (!n) return <text x={170} y={38} textAnchor="middle" className="svg-text" fontSize={13}>nothing left of the chain</text>
  return (
    <g>
      <path d={Array.from({ length: n }, (_, i) => `${i ? 'L' : 'M'}${at(i).join()}`).join('')} fill="none" stroke="var(--ink-2)" strokeWidth={2.6} />
      {Array.from({ length: n }, (_, i) => <circle key={i} cx={at(i)[0]} cy={at(i)[1]} r={6} fill="var(--gold)" stroke="var(--ink-2)" strokeWidth={1.4} />)}
      {!!have.on && <text x={at(n - 1)[0] + 10} y={at(n - 1)[1] + 4} className="svg-text" fontSize={11} fontWeight={800}>CoA</text>}
      {!!have.on && n > 3 && <path d={`M${cut},12V56`} stroke="var(--red)" strokeWidth={2} strokeDasharray="4 3" />}
      <text x={22} y={66} className="svg-text" fontSize={11}>{n} carbons left</text>
    </g>
  )
}
const TOP: Partial<Record<Scene, number>> = { wheel: 180, dam: 142, chop: 74 }
/** A little machine you run by hand: every button is one move, and every move uses something up and leaves something. */
export function Works({ params: p }: { params: WorksSetup }) {
  const [have, setHave] = useState(() => worksStart(p)), [say, setSay] = useState<{ text: string; ok: boolean }>(), [moves, setMoves] = useState(0), used = worksMoves(p), solved = worksSolved(p, have), rows = SHELVES[p.scene].filter((r) => !r.hide?.(have, used)), top = TOP[p.scene] ?? 4
  const go = (m: string) => { const r = run(p, have, m); setSay({ text: r.say, ok: r.ok }); if (r.ok) { setHave(r.have); setMoves(moves + 1) } }
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${top + rows.length * 29 + 4}`} role="img" aria-label={rows.map((r) => r.ids.map((id, k) => `${(r.text ?? '').split('|')[k] || r.label}: ${have[id] ?? 0}`).join(', ')).join(', ')}>
        {p.scene === 'wheel' && <Wheel have={have} />}{p.scene === 'dam' && <Dam have={have} hole={used.includes('hole')} />}{p.scene === 'chop' && <Chain have={have} />}
        {rows.map((r, i) => <Shelf key={r.label + r.ids[0]} row={r} have={have} y={top + 15 + i * 29} />)}
      </svg>
      <div className="chips" style={{ margin: '10px 0' }}>
        {used.map((m) => <button key={m} type="button" className="chip" onClick={() => go(m)}>{WORKS[p.scene].moves[m].label}</button>)}
        {moves > 0 && <button type="button" className="btn small ghost" onClick={() => { setHave(worksStart(p)); setSay(undefined); setMoves(0) }}>Start again</button>}
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved} />
        {say && <div><span>{!say.ok && <b>That can’t be done now. </b>}{say.text}</span></div>}
        {solved && p.done && <div><span>{p.done}</span></div>}
      </div>
    </div>
  )
}
