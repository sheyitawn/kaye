import { useEffect, useRef, useState, type ReactNode } from 'react'
import { num } from './Sliders'

/** A moment in a run of T seconds: play it, or drag it. `pace`: seconds of the run in one second of yours. The third part starts it from the beginning. */
export function useFilm(T: number, pace = 1, at = 0, unit = 's'): [number, ReactNode, () => void] {
  const [t, setT] = useState(at)
  const [on, setOn] = useState(false)
  const from = useRef(0)
  useEffect(() => {
    if (!on) return
    let frame = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const next = Math.min(T, from.current + ((now - t0) / 1000) * pace)
      setT(next)
      if (next < T) frame = requestAnimationFrame(tick)
      else setOn(false)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [on, T, pace])
  const now = Math.min(t, T)
  const press = () => { from.current = now >= T - 1e-6 ? 0 : now; setOn(!on) }
  return [
    now,
    <div className="film" key="film">
      <button type="button" className="btn small ghost" onClick={press} aria-label={on ? 'Pause' : 'Play'}>{on ? 'Pause' : 'Play'}</button>
      <label className="plot-slider">
        <span className="row between small"><span>Time</span><strong>{num(now, unit === 's' || T < 20 ? 1 : 0)} {unit}</strong></span>
        <input type="range" min={0} max={T} step={T / 200} value={now} onChange={(e) => { setOn(false); setT(Number(e.target.value)) }} />
      </label>
    </div>,
    () => { from.current = 0; setT(0); setOn(true) },
  ]
}
