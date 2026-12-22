import { useEffect, useRef, useState } from 'react'
import { alias } from '../engine/signals'
import { play } from '../ui/sound'
import { Sliders, num, startValues, type Slider } from './Sliders'

export interface WheelParams {
  /** Turns a second, and looks a second. */
  turns?: number
  looks?: number
}

const SLIDERS = (p: WheelParams): Slider[] => [
  { param: 'turns', label: 'Wheel', min: 0, max: 6, step: 0.1, value: p.turns ?? 1, unit: 'turns/s' },
  { param: 'looks', label: 'Camera', min: 1, max: 12, step: 1, value: p.looks ?? 8, unit: 'looks/s' },
]

/** A wheel, and what a camera makes of it when it only looks now and then. */
export function Wheel({ params }: { params: WheelParams }) {
  const sliders = SLIDERS(params)
  const [v, setV] = useState(() => startValues(sliders))
  const [on, setOn] = useState(false)
  const real = useRef<SVGGElement>(null)
  const filmed = useRef<SVGGElement>(null)
  const now = useRef(v)
  now.current = v
  useEffect(() => {
    if (!on) return
    let frame = 0
    let last = performance.now()
    let angle = 0
    let wait = 0
    const tick = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000)
      last = t
      angle += 360 * now.current.turns * dt
      wait += dt
      real.current?.setAttribute('transform', `rotate(${angle % 360})`)
      if (wait >= 1 / now.current.looks) {
        // The angle at the moment of the look, not at the screen's next refresh.
        wait %= 1 / now.current.looks
        filmed.current?.setAttribute('transform', `rotate(${(angle - 360 * now.current.turns * wait) % 360})`)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [on])
  const { seen, backwards } = alias(v.turns, v.looks)
  const still = seen < 0.005
  const verdict = v.turns === 0 ? 'Both stand still.' : still ? 'The film shows a wheel standing still.' : backwards ? 'The film shows it turning backwards.' : seen < v.turns - 0.005 ? 'The film shows it turning too slowly.' : 'The film is right.'
  const spokes = (ref: typeof real, x: number, name: string) => (
    <g transform={`translate(${x} 82)`}>
      <circle r={58} fill="none" stroke="var(--ink-2)" strokeWidth={6} />
      <g ref={ref}>
        <line y1={0} y2={-55} stroke="var(--plot-1)" strokeWidth={6} strokeLinecap="round" />
        <circle cy={-40} r={9} fill="var(--plot-1)" />
      </g>
      <circle r={7} fill="var(--ink-2)" />
      <text y={84} textAnchor="middle" className="svg-text" fontSize={13} fontWeight={700}>
        {name}
      </text>
    </g>
  )
  return (
    <div className="plot wheel">
      <svg viewBox="0 0 340 176" role="img" aria-label={`A wheel turning ${num(v.turns, 1)} times a second. ${verdict}`}>
        {spokes(real, 88, 'The wheel')}
        {spokes(filmed, 252, 'The film')}
      </svg>
      <div className="plot-read" aria-live="polite">
        <div>
          <span className="hull-verdict">{verdict}</span>
        </div>
        <div>
          <span>
            <b>{num(v.looks / 2, 1)}</b> turns/s is the limit
          </span>
          <span>
            <b>{num(seen, 1)}</b> turns/s on film
          </span>
        </div>
      </div>
      <button type="button" className="btn small block" data-sound="none" onClick={() => (play('select'), setOn(!on))}>
        {on ? 'Stop' : 'Start the wheel'}
      </button>
      <Sliders sliders={sliders} values={v} onChange={setV} />
    </div>
  )
}
