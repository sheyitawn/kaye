import { useState } from 'react'
import { chanceOf, changes, follow, hallSolved, hallStart, hear, rolled, wander, type HallSetup } from '../engine/filters'
import { Goal } from './Goal'
import { num } from './Sliders'

export type HallParams = HallSetup & {
  /** What the sensor says at a door, and without one. */
  words: [string, string]
  /** What a step is called on its button. */
  roll?: string
  /** Multiply first, and divide by the total in a press of its own. */
  split?: boolean
  /** Only steps, no sensor. */
  mute?: boolean
  /** Digits behind the point, for the shares in percent. */
  digits?: number
}
const W = 340
const [TOP, BASE, H] = [16, 122, 176]
const ON = 'var(--plot-1)'

/** A row of places, and how much you believe in each. A sensor's word lifts some and lowers others; a step moves and blurs everything. */
export function Hall({ params }: { params: HallParams }) {
  const { words, split, mode, story = '', build = 0, digits = 0 } = params
  const n = params.map.length
  const fresh = () => ({ belief: hallStart(params), raw: undefined as number[] | undefined, presses: 0, at: (params.at ?? 1) - 1, said: '' })
  const [s, setS] = useState(fresh)
  const [map, setMap] = useState(params.map)
  const [show, setShow] = useState(false)
  const told = mode === 'plan' ? follow(params, map, story) : s.belief
  const belief = s.raw ?? told ?? Array<number>(n).fill(0)
  const total = belief.reduce((a, b) => a + b, 0)
  const solved = mode === 'plan' ? !!told && map !== params.map && hallSolved(params, told, 0) : !s.raw && s.presses > 0 && hallSolved(params, s.belief, s.presses, s.at)
  const used = changes(map, params.map)
  const say = (word: string) => {
    const next = hear(params, params.map, s.belief, word)
    const name = words[word === 'd' ? 0 : 1]
    if (!next) return setS({ ...s, said: `“${name}” can’t happen here.` })
    if (split) setS({ ...s, raw: s.belief.map((b, i) => b * chanceOf(params, params.map[i] === '1', word)), presses: s.presses + 1, said: `The sensor says “${name}”.` })
    else setS({ ...s, belief: next, presses: s.presses + 1, said: `The sensor says “${name}”.` })
  }
  const roll = () => setS({ ...s, belief: rolled(params, s.belief), at: wander(params, s.at, Math.random()), presses: s.presses + 1, said: 'One step on.' })
  const pitch = (W - 16) / n
  const wide = pitch * 0.74
  const top = Math.max(0.3, ...belief)
  const best = belief.indexOf(Math.max(...belief))
  // Several places can share the top. Then none of them may look like the winner.
  const tops = belief.flatMap((b, i) => (total > 0 && b >= belief[best] - 1e-9 ? [i] : []))
  const lead = (i: number) => tops.includes(i)
  const who = tops.length === n ? 'every place' : tops.length > 4 ? `${tops.length} places` : tops.length > 1 ? `places ${tops.slice(0, -1).map((i) => i + 1).join(', ')} and ${tops[tops.length - 1] + 1}` : `place ${best + 1}`
  const tall = (v: number) => (v / top) * (BASE - TOP - 14)
  return (
    <div className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Belief over ${n} places. Highest: ${who} with ${num(100 * belief[best], 1)} percent`}>
        <path d={`M6,${BASE}H${W - 6}`} stroke="var(--ink-3)" strokeWidth={1.4} />
        {belief.map((b, i) => {
          const x = 8 + pitch * (i + 0.5)
          const door = map[i] === '1'
          const flip = () => { const next = map.slice(0, i) + (door ? '0' : '1') + map.slice(i + 1); if (changes(next, params.map) <= build) setMap(next) }
          return (
            <g key={i} {...(mode === 'plan' && { tabIndex: 0, role: 'button', className: 'board-handle', 'aria-pressed': door, 'aria-label': `Place ${i + 1}: ${words[door ? 0 : 1]}`, onClick: flip, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip() } } })}>
              {mode === 'plan' && <rect x={x - pitch / 2} y={BASE - 4} width={pitch} height={H - BASE + 4} fill="transparent" />}
              <rect x={x - wide / 2} y={BASE - tall(b)} width={wide} height={tall(b)} rx={2} fill={s.raw ? 'var(--plot-2)' : ON} fillOpacity={lead(i) || s.raw ? 1 : 0.62} />
              {(n <= 12 || lead(i)) && (
                <text x={x} y={BASE - tall(b) - 4} textAnchor="middle" className="svg-text halo" fontSize={n > 8 ? 9 : 11} fontWeight={lead(i) ? 800 : 500}>
                  {s.raw ? num(b, 3).replace(/^0/, '') : num(100 * b, digits)}
                </text>
              )}
              <path d={door ? `M${x - wide / 2},${BASE + 26}V${BASE + 6}H${x + wide / 2}V${BASE + 26}Z` : `M${x - pitch / 2},${BASE + 26}H${x + pitch / 2}`} fill={door ? 'var(--plot-3)' : 'none'} fillOpacity={0.75} stroke={door ? 'var(--plot-3)' : 'var(--ink-3)'} strokeWidth={door ? 1.4 : 2.4} />
              <text x={x} y={H - 10} textAnchor="middle" className="svg-text" fontSize={10}>
                {i + 1}
              </text>
              {show && s.at === i && <circle cx={x} cy={BASE + 16} r={6} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} />}
            </g>
          )
        })}
      </svg>
      <p className="small center muted" style={{ margin: '0 0 6px' }}>
        {mode === 'plan' ? `What happens: ${[...story].map((c) => (c === '>' ? 'step' : `“${words[c === 'd' ? 0 : 1]}”`)).join(', ')}` : s.said || (s.raw ? '' : 'Bars: how much you believe in each place, in percent.')}
      </p>
      {mode !== 'plan' && (
        <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
          {s.raw ? (
            <button type="button" className="btn small" onClick={() => setS({ ...s, belief: s.raw!.map((v) => v / total), raw: undefined, said: 'Together 1 again.' })}>
              Divide by {num(total, 3)}
            </button>
          ) : params.mute ? null : mode === 'free' ? (
            <>
              <button type="button" className="btn small" onClick={() => say('d')}>It says “{words[0]}”</button>
              <button type="button" className="btn small" onClick={() => say('w')}>It says “{words[1]}”</button>
            </>
          ) : (
            <button type="button" className="btn small" onClick={() => say(Math.random() < chanceOf(params, params.map[s.at] === '1', 'd') ? 'd' : 'w')}>Listen</button>
          )}
          {params.step && !s.raw && <button type="button" className="btn small" onClick={roll}>{params.roll ?? 'One step'}</button>}
          {mode === 'live' && <button type="button" className="btn small ghost" onClick={() => setShow(!show)}>{show ? 'Hide the robot' : 'Show the robot'}</button>}
          <button type="button" className="btn small ghost" disabled={!s.presses} onClick={() => setS(fresh())}>Start again</button>
        </div>
      )}
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={solved} />
        <div>
          {s.raw ? (
            <span>together <b>{num(total, 3)}</b></span>
          ) : told ? (
            <span>{tops.length === n ? '' : 'most likely: '}<b>{who}</b> with <b>{num(100 * belief[best], 1)}%</b>{tops.length > 1 && ' each'}</span>
          ) : (
            <span>This story can’t happen on this map.</span>
          )}
          {mode === 'plan' && <span>changed <b>{used}</b> of {build}</span>}
          {mode !== 'plan' && <span>presses <b>{s.presses}</b></span>}
        </div>
      </div>
    </div>
  )
}
