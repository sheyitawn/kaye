import { useState } from 'react'
import { ROUTES, minus, routeSolved, type Box, type RouteSetup } from '../engine/loops'
import { play } from '../ui/sound'
import { Rich } from '../ui/Rich'
import { Goal } from './Goal'

export type RouteParams = RouteSetup

const MAIN = 74
const BACK = 146
const BOXES: Record<Box, [number, string]> = { F: [34, 'feedforward'], C: [120, 'controller'], P: [214, 'boat'] }
const line = (d: string, on = false) => <path d={d} fill="none" stroke={on ? 'var(--plot-1)' : 'var(--ink-3)'} strokeWidth={on ? 3 : 1.7} />
const tip = (x: number, y: number, way: 'r' | 'd' | 'u', on = false) => <path d={way === 'r' ? `M${x},${y}l-7,-4v8Z` : way === 'd' ? `M${x},${y}l-4,-7h8Z` : `M${x},${y}l-4,7h8Z`} fill={on ? 'var(--plot-1)' : 'var(--ink-3)'} />

/** The standard loop. Tap the boxes a signal passes on its direct way, and read the transfer function off. */
export function Route({ params }: { params: RouteParams }) {
  const [picked, setOn] = useState<Box[]>([])
  const [ends, setEnds] = useState<{ from: 'r' | 'v' | 'w'; to: 'y' | 'u' | 'e' }>({ from: params.goal?.from ?? params.from ?? 'r', to: params.goal?.to ?? params.to ?? 'y' })
  const { from, to } = ends
  // Without a puzzle the boxes on the way light up by themselves.
  const on: Box[] = params.goal ? picked : [...ROUTES[from][to]]
  const tap = (b: Box) => { if (!params.goal) return; play('tap'); setOn(on.includes(b) ? on.filter((x) => x !== b) : [...on, b]) }
  const solved = routeSolved(params, on)
  const top = (['F', 'C', 'P'] as Box[]).filter((b) => on.includes(b)).map((b) => (b === 'F' ? 'F' : b)).reverse().join('\\,') || '1'
  const formula = `$$\\frac{${to}}{${from}} = \\frac{${minus(from, to) ? '-' : ''}${top}}{1 + PC}$$`
  const dot = (x: number, y: number) => <circle cx={x} cy={y} r={9} fill="var(--surface)" stroke="var(--ink-3)" strokeWidth={1.7} />
  const name = (x: number, y: number, t: string, lit: boolean, anchor: 'start' | 'middle' | 'end' = 'middle') => (
    <text x={x} y={y} textAnchor={anchor} className="svg-text halo" fontSize={16} fontWeight={800} style={lit ? { fill: 'var(--plot-2)' } : undefined}>
      {t}
    </text>
  )
  return (
    <div className="plot">
      <svg viewBox="0 0 340 180" role="group" aria-label="The standard loop: r goes through F, then the controller C, the boat P, and back with a minus sign. v is added before P, w after it.">
        {line(`M18,${MAIN}H34`)}{tip(34, MAIN, 'r')}
        {line(`M76,${MAIN}H87`)}{tip(88, MAIN, 'r')}
        {line(`M106,${MAIN}H120`)}{tip(120, MAIN, 'r')}
        {line(`M162,${MAIN}H178`)}{tip(179, MAIN, 'r')}
        {line(`M197,${MAIN}H214`)}{tip(214, MAIN, 'r')}
        {line(`M256,${MAIN}H273`)}{tip(274, MAIN, 'r')}
        {line(`M292,${MAIN}H322`)}{tip(324, MAIN, 'r')}
        {line(`M188,38V${MAIN - 9}`)}{tip(188, MAIN - 9, 'd')}
        {line(`M283,38V${MAIN - 9}`)}{tip(283, MAIN - 9, 'd')}
        {line(`M306,${MAIN}V${BACK}H97V${MAIN + 9}`)}{tip(97, MAIN + 9, 'u')}
        {dot(97, MAIN)}{dot(188, MAIN)}{dot(283, MAIN)}
        {[97, 188, 283].map((x) => <path key={x} d={`M${x - 4},${MAIN}h8m-4,-4v8`} stroke="var(--ink-3)" strokeWidth={1.6} />)}
        <rect x={180} y={BACK - 14} width={40} height={28} rx={8} fill="var(--surface)" stroke="var(--ink-3)" strokeWidth={1.7} />
        <text x={200} y={BACK + 5} textAnchor="middle" className="svg-text" fontSize={14} fontWeight={800}>−1</text>
        {name(8, MAIN + 5, 'r', from === 'r', 'start')}
        {name(188, 30, 'v', from === 'v')}
        {name(283, 30, 'w', from === 'w')}
        {name(112, MAIN - 12, 'e', to === 'e')}
        {name(170, MAIN - 12, 'u', to === 'u')}
        {name(332, MAIN - 10, 'y', to === 'y')}
        {(Object.keys(BOXES) as Box[]).map((b) => {
          const [x, what] = BOXES[b]
          const lit = on.includes(b)
          return (
            <g key={b} role="button" tabIndex={0} aria-pressed={lit} aria-label={`${b}, ${what}`} style={{ cursor: 'pointer' }} onClick={() => tap(b)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(b) } }}>
              <rect x={x - 3} y={MAIN - 27} width={48} height={54} fill="transparent" />
              <rect x={x} y={MAIN - 20} width={42} height={40} rx={9} fill={lit ? 'var(--plot-1)' : 'var(--surface)'} stroke={lit ? 'var(--plot-1)' : 'var(--ink-3)'} strokeWidth={2} />
              <text x={x + 21} y={MAIN + 6} textAnchor="middle" className="svg-text" fontSize={17} fontWeight={800} style={lit ? { fill: '#fff' } : undefined}>
                {b}
              </text>
              <text x={x + 21} y={MAIN + 34} textAnchor="middle" className="svg-text halo" fontSize={10}>
                {what}
              </text>
            </g>
          )
        })}
      </svg>
      {params.goal ? (
        <div className="plot-read" aria-live="polite">
          <Goal goal={params.goal} solved={solved} />
        </div>
      ) : (
        <div className="row center" style={{ gap: 14, flexWrap: 'wrap' }}>
          <div className="segmented" role="group" aria-label="From">
            {(['r', 'v', 'w'] as const).map((k) => (
              <button key={k} type="button" aria-pressed={from === k} onClick={() => setEnds({ ...ends, from: k })}>
                from {k}
              </button>
            ))}
          </div>
          <div className="segmented" role="group" aria-label="To">
            {(['y', 'u', 'e'] as const).map((k) => (
              <button key={k} type="button" aria-pressed={to === k} onClick={() => setEnds({ ...ends, to: k })}>
                to {k}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="center">
        <Rich text={formula} />
      </div>
    </div>
  )
}
