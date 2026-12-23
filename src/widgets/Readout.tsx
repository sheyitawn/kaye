import { met, type Pic } from '../engine/sea'
import { Goal } from './Goal'
import { num, Sliders, withUnit, type Slider } from './Sliders'

/** Under a picture: its sliders, what to reach, and its numbers. */
export function Readout({ p, out, vals, onVals, solved }: { p: Omit<Pic, 'sliders'> & { sliders?: Slider[] }; out: Record<string, number>; vals: Record<string, number>; onVals: (v: Record<string, number>) => void; /** For pictures that judge themselves. */ solved?: boolean }) {
  return (
    <>
      <Sliders sliders={p.sliders ?? []} values={vals} onChange={onVals} />
      <div className="plot-read" aria-live="polite">
        <Goal goal={p.goal} solved={solved ?? met(p.goal, out, { ...p.set, ...vals })} />
        {p.read && <div>{p.read.map((r) => <span key={r.out}>{r.label} <b>{Number.isFinite(out[r.out]) && out[r.out] !== 9999 ? withUnit(num(out[r.out], r.digits ?? 1), r.unit) : '–'}</b></span>)}</div>}
      </div>
    </>
  )
}
