import { useState } from 'react'
import { leftShut, playDoors, type DoorsSetup } from '../engine/chance'
import { Goal } from './Goal'
import { num } from './Sliders'

const W = 340
const ON = 'var(--plot-1)'
const fresh = (n: number) => Math.floor(Math.random() * n)

/** The game with the closed crates: choose one, the host opens empty ones, then stay or switch. */
export function Doors({ params }: { params: DoorsSetup }) {
  const [n, setN] = useState(params.crates)
  const [prize, setPrize] = useState(() => fresh(params.crates))
  const [mine, setMine] = useState<number>()
  const [other, setOther] = useState<number>()
  const [end, setEnd] = useState<'stay' | 'swap'>()
  const [score, setScore] = useState({ stay: 0, stayOf: 0, swap: 0, swapOf: 0, own: 0 })
  const solved = !!params.goal && score.own >= params.goal.games
  const again = (count = n) => { setPrize(fresh(count)); setMine(undefined); setOther(undefined); setEnd(undefined) }
  const cell = W / n
  const size = Math.min(cell - 8, 74)
  const choose = (i: number) => { if (mine !== undefined) return; setMine(i); setOther(leftShut(Math.random, n, prize, i)) }
  const finish = (how: 'stay' | 'swap') => {
    setEnd(how)
    const won = (how === 'stay' ? mine : other) === prize
    setScore({ ...score, [how]: score[how] + (won ? 1 : 0), [`${how}Of`]: score[`${how}Of`] + 1, own: score.own + 1 })
  }
  const final = end === 'swap' ? other : mine
  const run = () => {
    const r = playDoors(Math.random, n, 100)
    setScore({ ...score, stay: score.stay + r.stay, stayOf: score.stayOf + 100, swap: score.swap + r.swap, swapOf: score.swapOf + 100 })
  }
  const share = (a: number, b: number) => (b ? `${a} of ${b} (${num((100 * a) / b, 0)}%)` : 'not yet')
  const say = mine === undefined ? `Tap a crate. One holds the ${params.thing}.` : !end ? `The host opened ${n - 2 === 1 ? 'an empty one' : `${n - 2} empty ones`}. Stay with yours, or switch?` : final === prize ? `Yes! There’s the ${params.thing}.` : `Empty. The ${params.thing} was in the other one.`
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${size + 30}`} role="group" aria-label="Closed crates">
        {Array.from({ length: n }, (_, i) => {
          const x = (i + 0.5) * cell
          const open = mine !== undefined && (end ? true : i !== mine && i !== other)
          const has = open && i === prize
          return (
            <g key={i} role="button" tabIndex={0} aria-label={`Crate ${i + 1}${open ? (has ? `, holds the ${params.thing}` : ', empty') : ''}`} style={{ cursor: mine === undefined ? 'pointer' : undefined }} onClick={() => choose(i)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); choose(i) } }}>
              <rect x={x - size / 2} y={4} width={size} height={size} rx={8} fill={has ? ON : open ? 'transparent' : 'var(--surface-2)'} fillOpacity={has ? 0.6 : 1} stroke={(end ? final : mine) === i ? ON : 'var(--edge)'} strokeWidth={(end ? final : mine) === i ? 3.4 : 2} strokeDasharray={open && !has ? '5 4' : undefined} />
              <text x={x} y={4 + size / 2 + 6} textAnchor="middle" className="svg-text" fontSize={Math.min(20, size / 2.4)} fontWeight={800} style={{ fill: 'var(--ink)' }}>
                {open ? (has ? '★' : '') : i + 1}
              </text>
              {(end ? final : mine) === i && (
                <text x={x} y={size + 20} textAnchor="middle" className="svg-text" fontSize={11} fontWeight={800} style={{ fill: ON }}>
                  yours
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <p className="small center" aria-live="polite" style={{ margin: '4px 0 8px' }}>
        {say}
      </p>
      <div className="row center" style={{ gap: 8 }}>
        {mine === undefined ? null : end ? (
          <button type="button" className="btn small" onClick={() => again()}>
            Play again
          </button>
        ) : (
          <>
            <button type="button" className="btn small" onClick={() => finish('stay')}>
              Stay
            </button>
            <button type="button" className="btn small" onClick={() => finish('swap')}>
              Switch
            </button>
          </>
        )}
        <button type="button" className="btn small ghost" onClick={run}>
          100 games each
        </button>
      </div>
      {params.vary && (
        <label className="plot-slider">
          <span className="row between small">
            <span>Crates</span>
            <strong>{n}</strong>
          </span>
          <input type="range" min={3} max={10} step={1} value={n} onChange={(e) => { const c = Number(e.target.value); setN(c); again(c); setScore({ stay: 0, stayOf: 0, swap: 0, swapOf: 0, own: score.own }) }} />
        </label>
      )}
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            staying won <b>{share(score.stay, score.stayOf)}</b>
          </span>
        </div>
        <div>
          <span>
            switching won <b style={{ color: ON }}>{share(score.swap, score.swapOf)}</b>
          </span>
        </div>
      </div>
    </div>
  )
}
