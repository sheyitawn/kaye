import { useId, useState } from 'react'
import { OUTSIDE, pieces, vennSolved, type VennSetup } from '../engine/calc'
import { tidy } from './Graph'
import { useWon } from './useWon'

const W = 340
const H = 230
const FILL = 'var(--plot-1)'
const NAMES = ['var(--plot-2)', 'var(--plot-3)', 'var(--ink)']

/** Where the circles go, and where the number of each piece goes. */
export function circlesFor(names: string[]) {
  const three = names.length === 3
  const r = three ? 62 : 74
  const mid: [number, number][] = three ? [[132, 88], [208, 88], [170, 150]] : [[126, 115], [214, 115]]
  const circle = (i: number) => `M${mid[i][0] - r},${mid[i][1]}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0Z`
  const spot = (k: string): [number, number] => {
    const inside = names.map((n, i) => (k.includes(n) ? i : -1)).filter((i) => i >= 0)
    if (!inside.length) return [W - 34, H - 22]
    const outside = names.map((_, i) => i).filter((i) => !inside.includes(i))
    const mean = (q: number[], c: 0 | 1) => q.reduce((t, i) => t + mid[i][c], 0) / q.length
    const [x, y] = [mean(inside, 0), mean(inside, 1)]
    if (!outside.length) return [x, y]
    const push = (three ? (inside.length === 1 ? 0.4 : 0.32) : 0.3)
    return [x + push * (x - mean(outside, 0)), y + push * (y - mean(outside, 1))]
  }
  const label = (n: string, i: number) => (
    <text key={n} x={three && i === 2 ? mid[i][0] + r + 4 : mid[i][0] + (i ? 1 : -1) * (r - 8)} y={three && i === 2 ? mid[i][1] + r - 12 : mid[i][1] - r + 6} textAnchor={three && i === 2 ? 'start' : i ? 'start' : 'end'} className="svg-text" fontSize={16} fontWeight={800} style={{ fill: NAMES[i] }}>
      {n}
    </text>
  )
  return { circle, spot, label, colors: NAMES }
}

/** Overlapping sets. Tap a piece to shade it. */
export function Venn({ params }: { params: VennSetup }) {
  const id = useId()
  const { names, numbers } = params
  const [shaded, setShaded] = useState<string[]>(params.start ?? [])
  const solved = vennSolved(params, shaded)
  useWon(solved)
  const { circle, spot, label } = circlesFor(names)
  const box = `M6,6H${W - 6}V${H - 6}H6Z`
  const tap = (k: string) => setShaded(shaded.includes(k) ? shaded.filter((x) => x !== k) : [...shaded, k])
  const sum = shaded.reduce((t, k) => t + (numbers?.[k] ?? 0), 0)
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Overlapping sets. Tap a piece to shade it.">
        {names.map((_, i) => (
          <g key={i}>
            <clipPath id={`${id}in${i}`}>
              <path d={circle(i)} />
            </clipPath>
            <clipPath id={`${id}out${i}`}>
              <path d={box + circle(i)} clipRule="evenodd" />
            </clipPath>
          </g>
        ))}
        {pieces(names).map((k) => {
          const piece = names.reduce((inner, n, i) => <g clipPath={`url(#${id}${k.includes(n) ? 'in' : 'out'}${i})`}>{inner}</g>, <path d={box} fill={FILL} fillOpacity={shaded.includes(k) ? 0.55 : 0} style={{ pointerEvents: 'all', cursor: 'pointer' }} onClick={() => tap(k)} />)
          return <g key={k}>{piece}</g>
        })}
        <g fill="none" pointerEvents="none">
          <path d={box} stroke="var(--edge)" strokeWidth={1.5} />
          {names.map((n, i) => (
            <path key={n} d={circle(i)} stroke={NAMES[i]} strokeWidth={2.4} />
          ))}
        </g>
        <g pointerEvents="none">
          {names.map(label)}
          {numbers &&
            pieces(names).map((k) => (
              <text key={k} x={spot(k)[0]} y={spot(k)[1] + 4} textAnchor="middle" className="svg-text" fontSize={13} fontWeight={700}>
                {numbers[k] === undefined ? '' : tidy(numbers[k])}
              </text>
            ))}
        </g>
        {pieces(names).map((k) => (
          <circle key={k} cx={spot(k)[0]} cy={spot(k)[1]} r={12} fill="transparent" tabIndex={0} role="checkbox" aria-checked={shaded.includes(k)} aria-label={k !== OUTSIDE ? `In ${k.split('').join(' and ')}${k.length < names.length ? ' only' : ''}` : 'Outside all sets'} style={{ cursor: 'pointer' }} onClick={() => tap(k)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tap(k) } }} />
        ))}
      </svg>
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        {numbers && (
          <div>
            <span>
              shaded <b style={{ color: FILL }}>{tidy(sum)}</b> {params.unit}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
