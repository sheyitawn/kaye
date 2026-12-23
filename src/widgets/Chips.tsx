import type { Slider } from './Sliders'

/** Settings that have names, as buttons to tap instead of a slider. */
export function Chips({ sliders = [], vals, onVals }: { sliders?: Slider[]; vals: Record<string, number>; onVals: (v: Record<string, number>) => void }) {
  return sliders.filter((s) => s.names).map((s) => (
    <div key={s.param} role="group" aria-label={s.label} style={{ margin: '8px 0' }}>
      <div className="small" style={{ marginBottom: 5 }}>{s.label}</div>
      <div className="chips">{s.names!.map((n, i) => <button key={n} type="button" className="chip small" aria-pressed={vals[s.param] === s.min + i} onClick={() => onVals({ ...vals, [s.param]: s.min + i })}>{n}</button>)}</div>
    </div>
  ))
}
/** The same setup with only the settings that stay sliders. */
export const plain = <P extends { sliders?: Slider[] }>(p: P): P => ({ ...p, sliders: (p.sliders ?? []).filter((s) => !s.names) })
