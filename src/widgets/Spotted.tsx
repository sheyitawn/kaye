import { useMemo, useState } from 'react'
import { spottedAt } from '../engine/trust'
import type { Pic } from '../engine/sea'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type SpottedParams = Omit<Pic, 'sliders'> & { sliders?: Slider[] }
/** Four degrees of the view, as somebody at the wheel sees it: is there a boat between the waves? */
export function Spotted({ params: p }: { params: SpottedParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { s, hidden, up, out } = spottedAt(p, vals), [t, film] = useFilm(12, 1), k = 340 / 240, turn = t / 4, arc = (m: number) => (Math.atan(m / s.d) / (Math.PI / 180)) * 60
  // The horizon lies as high as the eye; the water at her place a little under it.
  const sea = 70, low = sea + arc(s.eye) * k, scale = (m: number) => arc(m) * k, base = Math.min(low, 165), foot = base - scale(up(turn)), top = foot - scale(s.h), wide = scale(4.8), crest = base - scale(hidden)
  const waves = useMemo(() => Array.from({ length: 9 }, (_, i) => i), [])
  return (
    <div className="plot">
      <svg viewBox="0 0 340 190" role="img" aria-label={`${num(out.arc, 1)} minutes of arc high, ${num(out.time, 0)} seconds away`}>
        <clipPath id="spot-view"><rect width={340} height={190} rx={8} /></clipPath>
        <g clipPath="url(#spot-view)">
          <rect width={340} height={sea} fill="var(--surface-3)" />
          <rect y={sea} width={340} height={120} fill="color-mix(in srgb, var(--plot-2) 28%, var(--surface))" />
          <path d={`M${170 - wide / 2},${foot - scale(0.12)}h${wide}l${-wide * 0.1},${scale(0.12)}h${-wide * 0.8}z`} fill="var(--gold)" stroke="var(--ink)" strokeWidth={0.6} />
          <rect x={170 - wide * 0.32} y={foot - scale(Math.min(s.h, 0.3))} width={wide * 0.64} height={Math.max(0.6, scale(Math.min(s.h, 0.3) - 0.12))} fill="var(--ink)" />
          {s.h > 0.35 && <><path d={`M170,${foot - scale(0.2)}V${top}`} stroke="var(--ink)" strokeWidth={Math.max(1, scale(0.05))} /><path d={`M170,${top}l${Math.max(5, scale(0.7))},${Math.max(2.5, scale(0.2))}l${-Math.max(5, scale(0.7))},${Math.max(2.5, scale(0.2))}z`} fill="var(--red)" /></>}
          <path d={`M0,190V${crest}q42,${-scale(s.w * 0.12)} 85,0t85,0t85,0t85,0V190z`} fill="color-mix(in srgb, var(--plot-2) 42%, var(--surface))" stroke="var(--surface)" strokeWidth={1.2} />
          {waves.map((i) => <path key={i} d={`M${(i * 97) % 330},${crest + 14 + ((i * 31) % 60)}q10,-5 20,0t20,0`} stroke="var(--surface)" strokeOpacity={0.6} fill="none" strokeWidth={1.4} />)}
        </g>
        <path d="M8,182h85" stroke="var(--ink)" strokeWidth={2} /><text x={8} y={176} className="svg-text halo" fontSize={11}>one degree</text>
      </svg>
      {film}
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
