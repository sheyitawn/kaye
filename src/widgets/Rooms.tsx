import { useState } from 'react'
import { clash, roomsSolved, type RoomsSetup } from '../engine/chance'
import { Goal } from './Goal'
import { num } from './Sliders'

export type RoomsParams = RoomsSetup & {
  /** Who meets, and what they may share: "people", "day". */
  who: string
  day: string
}

const W = 340
const draw = (k: number, days: number) => Array.from({ length: k }, () => Math.floor(Math.random() * days))
const twice = (r: number[]) => new Set(r).size < r.length

/** A room full of people, and a year of days. Do two of them share one? */
export function Rooms({ params }: { params: RoomsParams }) {
  const { days, who, day } = params
  const [k, setK] = useState(params.start)
  const [room, setRoom] = useState<number[]>([])
  const [tally, setTally] = useState({ hit: 0, of: 0 })
  const solved = roomsSolved(params, k)
  const cols = Math.ceil(Math.sqrt(days * 2.6))
  const cell = W / cols
  const rows = Math.ceil(days / cols)
  const run = (n: number) => {
    const all = Array.from({ length: n }, () => draw(k, days))
    setRoom(all[n - 1])
    setTally({ hit: tally.hit + all.filter(twice).length, of: tally.of + n })
  }
  const shared = [...new Set(room.filter((d, i) => room.indexOf(d) !== i))]
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${rows * cell}`} role="img" aria-label={room.length ? `${k} ${who}, ${shared.length} shared` : `${days} empty places`}>
        {Array.from({ length: days }, (_, d) => {
          const [on, both] = [room.includes(d), shared.includes(d)]
          return <rect key={d} x={(d % cols) * cell + 1} y={Math.floor(d / cols) * cell + 1} width={cell - 2} height={cell - 2} rx={2} fill={both ? 'var(--plot-1)' : on ? 'var(--plot-2)' : 'var(--surface-2)'} stroke={both ? 'var(--ink)' : 'none'} strokeWidth={1.4} />
        })}
      </svg>
      <label className="plot-slider">
        <span className="row between small">
          <span>How many {who}</span>
          <strong>{k}</strong>
        </span>
        <input type="range" min={2} max={params.max} step={1} value={k} onChange={(e) => { setK(Number(e.target.value)); setRoom([]); setTally({ hit: 0, of: 0 }) }} />
      </label>
      <div className="row center" style={{ gap: 8 }}>
        <button type="button" className="btn small" onClick={() => run(1)}>
          Try it once
        </button>
        <button type="button" className="btn small" onClick={() => run(100)}>
          100 times
        </button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          <span>
            chance that two share a {day}: <b style={{ color: 'var(--plot-1)' }}>{num(clash(k, days), 3)}</b>
          </span>
        </div>
        {tally.of > 0 && (
          <div>
            <span>
              it happened <b>{tally.hit}</b> times in <b>{tally.of}</b>
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
