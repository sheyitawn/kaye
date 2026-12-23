import { useState } from 'react'
import { noiseAt, SHOTS, type NoiseSetup } from '../engine/seeMore'
import { Readout } from './Readout'
import { Shot } from './Shot'
import { num, startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type NoiseParams = Omit<NoiseSetup, 'sliders'> & { sliders?: Slider[] }

/** A picture drowns in noise, or a new one climbs out of it. The bars say what the network takes it for. */
export function Noise({ params: p }: { params: NoiseParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), [seed, setSeed] = useState(1), back = p.of === undefined, [t, film, run] = useFilm(100, 22, 0, '%'), q = noiseAt({ ...p, set: { ...p.set, seed } }, back ? { ...vals, part: t } : vals), library = SHOTS.slice(0, 5)
  return (
    <div className="plot">
      <svg viewBox="0 0 340 172" role="img" aria-label="The noisy picture, and what it is taken for">
        <Shot at={q.x} size={150} x={3} y={3} low={-1.6} high={1.6} />
        <text x={3} y={167} className="svg-text" fontSize={11}>{back ? 'what the network has drawn so far' : 'the picture with its noise'}</text>
        {library.map((s, i) => <g key={s.name}><Shot at={s.at} size={26} x={166} y={4 + 30 * i} /><rect x={198} y={9 + 30 * i} width={Math.max(1, 100 * q.w[i])} height={16} rx={3} fill="var(--plot-2)" /><text x={336} y={21 + 30 * i} textAnchor="end" fontSize={12} fontWeight={700} className="halo" style={{ fill: 'var(--ink)' }}>{num(100 * q.w[i], 0)}%</text></g>)}
      </svg>
      {back && film}
      <div className="row" style={{ gap: 8 }}><button type="button" className="btn small primary" onClick={() => { setSeed(seed + 1); if (back) run() }}>{back ? 'New noise, new picture' : 'Other noise'}</button></div>
      <Readout p={p} out={q.out} vals={vals} onVals={setVals} />
    </div>
  )
}
