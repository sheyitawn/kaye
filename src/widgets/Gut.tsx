import { useState, type ReactNode } from 'react'
import { gutAt, gutSolved, helpersDone, ORGANS, routeNext, TUBE, type GutSetup, type Organ } from '../engine/gut'
import { Goal } from './Goal'
import { Readout } from './Readout'
import { startValues, type Slider } from './Sliders'

export type GutParams = Omit<GutSetup, 'sliders'> & { sliders?: Slider[] }
type Look = { fill: string; edge: string }
const pipe = (d: string, w: number) => ({ fill, edge }: Look) => <><path d={d} stroke={edge} strokeWidth={w + 3} fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d={d} stroke={fill} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" /></>
const solid = (d: string) => ({ fill, edge }: Look) => <path d={d} fill={fill} stroke={edge} strokeWidth={1.6} />
const DRAW: Record<string, { art: (l: Look) => ReactNode; at: [number, number]; label: [number, number, 'start' | 'end' | 'middle'] }> = {
  liver: { art: solid('M82,146C96,120 148,116 168,134C172,148 152,162 130,170C104,180 78,180 76,164Z'), at: [120, 148], label: [118, 152, 'middle'] },
  gall: { art: solid('M126,172C136,170 140,182 136,192C132,200 122,200 120,191C118,182 120,174 126,172Z'), at: [128, 184], label: [112, 196, 'end'] },
  pancreas: { art: solid('M148,214C150,206 172,206 190,210C206,212 218,204 230,205C234,210 226,218 206,220C182,222 152,226 148,214Z'), at: [188, 214], label: [238, 214, 'start'] },
  spit: { art: solid('M138,42C144,36 154,40 154,48C154,56 142,58 138,52ZM200,42C194,36 184,40 184,48C184,56 196,58 200,52Z'), at: [146, 48], label: [130, 52, 'end'] },
  small: { art: pipe('M160,192C136,190 130,222 148,240C156,250 134,256 130,256H212C224,256 224,273 212,273H132C120,273 120,290 132,290H212C224,290 224,307 212,307H132C120,307 118,324 106,326', 11), at: [172, 281], label: [176, 340, 'middle'] },
  large: { art: pipe('M100,340V240Q100,234 106,234H234Q240,234 240,240V338Q240,362 208,364Q176,364 176,376', 17), at: [240, 292], label: [256, 292, 'start'] },
  rectum: { art: pipe('M176,386V404', 17), at: [176, 395], label: [194, 402, 'start'] },
  gullet: { art: pipe('M169,44V128', 9), at: [169, 90], label: [182, 94, 'start'] },
  stomach: { art: solid('M163,126H175C178,134 190,122 208,126C238,132 240,166 222,188C206,206 180,206 158,199V185C176,189 187,182 188,170C189,158 166,152 163,126Z'), at: [206, 162], label: [246, 160, 'start'] },
  mouth: { art: solid('M144,28C152,18 186,18 194,28C186,42 152,42 144,28Z'), at: [169, 30], label: [204, 33, 'start'] },
}
const named = (id: string) => ORGANS.find((o) => o.id === id)!

/** The gut, drawn: send a bite through it, find the helpers, or see where lunch is by now. */
export function Gut({ params: p }: { params: GutParams }) {
  const [went, setWent] = useState<string[]>([]), [last, setLast] = useState<Organ>(), [vals, setVals] = useState(() => startValues(p.sliders ?? [])), clock = p.mode === 'clock', now = gutAt(p, vals), route = p.mode === 'route', solved = clock ? gutSolved(p, vals) : route ? went.length === TUBE.length : helpersDone(went)
  const tap = (o: Organ) => {
    if (clock) return
    setLast(o)
    if (route) { if (o.id === routeNext(went)) setWent([...went, o.id]) } else setWent(went.includes(o.id) ? went.filter((k) => k !== o.id) : [...went, o.id])
  }
  const look = (o: Organ): Look => { const lit = clock ? now.at === o.id : went.includes(o.id); return { fill: lit ? (route || clock ? 'var(--plot-1)' : 'var(--plot-2)') : 'color-mix(in srgb, var(--ink-3) 20%, var(--surface))', edge: lit ? 'var(--ink)' : 'var(--ink-3)' } }
  const wrong = route && last && !went.includes(last.id), say = !last ? '' : wrong ? (last.tube ? `That’s the ${last.name}. ${went.length ? `The ${named(went.at(-1)!).name} doesn’t open into it.` : 'The bite has to come in first.'}` : `That’s the ${last.name === 'salivary glands' ? 'salivary glands' : last.name}. Food never goes in there.`) : `${last.name[0].toUpperCase()}${last.name.slice(1)}: ${last.job}.${last.note ? ` (${last.note})` : ''}`
  const bite = clock ? DRAW[now.at].at : DRAW[went.at(-1) ?? 'mouth'].at
  return (
    <div className="plot">
      <svg viewBox="0 0 340 416" role="group" aria-label="The digestive system from the front">
        {Object.keys(DRAW).map((id) => { const o = named(id), l = look(o); return <g key={id} tabIndex={clock ? undefined : 0} role={clock ? undefined : 'button'} className={clock ? undefined : 'board-handle'} aria-pressed={clock ? undefined : went.includes(id)} aria-label={o.name} onClick={() => tap(o)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(o) } }}>{DRAW[id].art(l)}</g> })}
        {ORGANS.map((o) => { const [x, y, a] = DRAW[o.id].label, shown = clock ? o.tube : went.includes(o.id) || last?.id === o.id; return shown && <text key={o.id} x={x} y={y} textAnchor={a} className="svg-text halo" fontSize={11.5} fontWeight={700} pointerEvents="none">{o.name}</text> })}
        {(clock || (route && went.length > 0)) && <circle r={6} fill="var(--gold)" stroke="var(--ink)" strokeWidth={1.5} pointerEvents="none" style={{ transform: `translate(${bite[0]}px, ${bite[1]}px)`, transition: 'transform 0.5s ease-in-out' }} />}
      </svg>
      {clock ? <Readout p={p as never} out={now.out} vals={vals} onVals={setVals} solved={p.goal ? solved : undefined} /> : (
        <div className="plot-read" aria-live="polite">
          <Goal goal={p.goal ?? { text: '' }} solved={solved} />
          <div><span>{say || (route ? 'Tap where the food goes in.' : 'Tap an organ to see what it does.')}</span></div>
          {route && !solved && went.length > 0 && <div><span>stops <b>{went.length}</b> of {TUBE.length}</span></div>}
          {!route && <div><span>marked <b>{went.length}</b></span>{went.some((k) => named(k).tube) && <span>of these are part of the tube <b>{went.filter((k) => named(k).tube).length}</b></span>}</div>}
        </div>
      )}
    </div>
  )
}
