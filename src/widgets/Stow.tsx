import { useState } from 'react'
import { BARGE, load, loaded, type Spot, type StowSpec } from '../engine/stow'
import { play } from '../ui/sound'
import { num } from './Sliders'

const W = 340
const H = 210
const WATER = 138

/** Load a boat: pick a thing, tap a place. The boat dips and tilts as you go. */
export function Stow({ params }: { params: Partial<StowSpec> }) {
  const s = { ...BARGE, ...params }
  const [spots, setSpots] = useState<Spot[]>(() => s.items.map(() => null))
  const [held, setHeld] = useState<number | null>(0)
  const r = load(s, spots)
  const done = loaded(s, spots)
  const all = spots.every(Boolean)

  const scale = 290 / s.length
  // The dip is a centimetre or two, so the tilt is drawn three times too large.
  const angle = -(Math.atan((r.trim / 100 / s.length) * 3) * 180) / Math.PI
  const x = (m: number) => m * scale
  const y = (z: number) => -(z - r.draught / 100) * scale

  const drop = (place: number, deck: boolean) => {
    if (held === null || (s.items[held].deck && !deck)) return
    const next = spots.map((spot, i) => (i === held ? { place, deck } : spot && spot.place === place && spot.deck === deck ? null : spot))
    setSpots(next)
    const more = next.findIndex((spot) => !spot)
    setHeld(more >= 0 ? more : null)
    play(loaded(s, next) ? 'quest' : 'select')
  }

  return (
    <div className="plot stow">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Boat from the side, bow on the right. Bow ${num(r.bow, 1)} cm deep, stern ${num(r.stern, 1)} cm.`}>
        <g
          className="stow-boat"
          style={{
            transform: `translate(${W / 2}px, ${WATER}px) rotate(${-angle}deg)`,
          }}
        >
          <path
            d={`M${x(-s.length / 2)},${y(0)}V${y(s.deck)}H${x(s.length / 2)}V${y(0.1)}L${x(s.length / 2 - 0.08)},${y(0)}Z`}
            fill="var(--surface-2)"
            stroke="var(--ink-2)"
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          {s.places.flatMap((place, i) =>
            [false, true].map((deck) => {
              const here = spots.findIndex((spot) => spot?.place === i && spot.deck === deck)
              const no = here < 0 && (held === null || (s.items[held].deck && !deck))
              const label = `${deck ? 'On deck' : 'On the floor'}, ${place === 0 ? 'in the middle' : `${num(Math.abs(place) * 100, 0)} cm ${place > 0 ? 'forward' : 'aft'}`}${here >= 0 ? `: ${s.items[here].name}` : ''}`
              const press = () => (here >= 0 ? (setHeld(here), setSpots(spots.map((spot, k) => (k === here ? null : spot))), play('select')) : drop(i, deck))
              return (
                <g
                  key={`${i}${deck}`}
                  className="stow-spot"
                  data-full={here >= 0 || undefined}
                  data-no={no || undefined}
                  role="button"
                  tabIndex={no ? -1 : 0}
                  aria-label={label}
                  aria-disabled={no}
                  onClick={press}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), press())}
                  transform={`translate(${x(place)} ${y(deck ? s.deck : s.floor) - 21})`}
                >
                  <rect x={-24} y={-19} width={48} height={38} rx={9} />
                  {here >= 0 && (
                    <text className="svg-text" fontSize={11} fontWeight={800} textAnchor="middle" y={4}>
                      {`${s.items[here].kg} kg`}
                    </text>
                  )}
                </g>
              )
            }),
          )}
        </g>
        <rect x={0} y={WATER} width={W} height={H - WATER} fill="var(--plot-2)" opacity={0.2} pointerEvents="none" />
        <line x1={0} x2={W} y1={WATER} y2={WATER} stroke="var(--plot-2)" strokeWidth={2} pointerEvents="none" />
        <text x={8} y={16} className="svg-text" fontSize={11}>
          tilt shown 3 times too large
        </text>
        <text x={8} y={H - 8} className="svg-text" fontSize={11} fontWeight={700}>
          stern
        </text>
        <text x={W - 8} y={H - 8} className="svg-text" fontSize={11} fontWeight={700} textAnchor="end">
          bow
        </text>
      </svg>
      <div className="stow-items" role="radiogroup" aria-label="Pick a thing to place">
        {s.items.map((item, i) => (
          <button key={item.name} type="button" className="btn small" role="radio" aria-checked={held === i} data-placed={!!spots[i] || undefined} onClick={() => setHeld(i)}>
            {item.name}, {item.kg} kg
          </button>
        ))}
      </div>
      <div className="plot-read" aria-live="polite">
        <div>
          <span>
            <b>{num(r.bow, 1)}</b> cm deep at the bow
          </span>
          <span>
            <b>{num(r.stern, 1)}</b> cm at the stern
          </span>
          <span>
            <b>{num(r.gm, 1)}</b> cm GM
          </span>
        </div>
        <div>
          <b className="hull-verdict">
            {done
              ? 'Level and steady. Well loaded!'
              : !all
                ? 'Pick a thing, then tap a place.'
                : r.gm < s.goal.gm
                  ? `Too tippy: GM should be at least ${num(s.goal.gm, 0)} cm.`
                  : `${r.trim > 0 ? 'Bow' : 'Stern'} down by ${num(Math.abs(r.trim), 1)} cm. Get it within ${num(s.goal.trim, 0)}.`}
          </b>
        </div>
      </div>
    </div>
  )
}
