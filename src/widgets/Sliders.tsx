export interface Slider {
  param: string
  label: string
  min: number
  max: number
  step: number
  value: number
  unit?: string
  /** Names for whole-number settings, e.g. ["off", "on"]. */
  names?: string[]
  /** For a slider that plays a move: its number says nothing. */
  plain?: boolean
}

/** A number with a real minus sign, and never "-0". */
export const num = (v: number, digits = 2) => {
  const s = v.toFixed(digits)
  return (Number(s) === 0 ? (0).toFixed(digits) : s).replace('-', '−')
}
/** % and ° sit against the number, other units after a space. */
export const withUnit = (text: string, unit?: string) => (unit ? `${text}${unit === '%' || unit === '°' ? '' : ' '}${unit}` : text)

export const startValues = (sliders: Slider[]) => Object.fromEntries(sliders.map((s) => [s.param, s.value]))

/** The sliders under a live diagram. */
export function Sliders({ sliders, values, onChange }: { sliders: Slider[]; values: Record<string, number>; onChange: (values: Record<string, number>) => void }) {
  return sliders.map((s) => (
    <label key={s.param} className="plot-slider">
      <span className="row between small">
        <span>{s.label}</span>
        <strong>{s.plain ? '' : s.names ? s.names[values[s.param] - s.min] : withUnit(num(values[s.param], s.step < 0.01 ? 3 : s.step < 0.1 ? 2 : s.step < 1 ? 1 : 0), s.unit)}</strong>
      </span>
      <input type="range" min={s.min} max={s.max} step={s.step} value={values[s.param]} onChange={(e) => onChange({ ...values, [s.param]: Number(e.target.value) })} />
    </label>
  ))
}
