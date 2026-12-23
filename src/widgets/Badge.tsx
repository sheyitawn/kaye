import { useMemo, useState } from 'react'
import { badgeAt, type BadgeSetup } from '../engine/seeMore'
import { Water } from './Bottle'
import { Readout } from './Readout'
import { COLORS } from './Square'
import { startValues, type Slider } from './Sliders'
import { useFilm } from './useFilm'

export type BadgeParams = Omit<BadgeSetup, 'sliders'> & { sliders?: Slider[] }
const K = 3.4

/** A film from the boat: the detector sees dots, the tracker gives them numbers. Does every bottle keep its own? */
export function Badge({ params: p }: { params: BadgeParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), { film, out } = useMemo(() => badgeAt(p, vals), [p, vals]), T = p.frames - 1, [t, controls] = useFilm(T, 5, 0, 'pictures'), at = Math.round(t), f = film[at], ink = (id: number) => COLORS[(id - 1) % COLORS.length]
  return (
    <div className="plot">
      <svg viewBox="0 0 340 204" role="img" aria-label={`Picture ${at + 1}: ${f.badges.length} numbers in use`}>
        <Water w={340} h={204} shore={0.12} id="badge-water" />
        {film.slice(Math.max(0, at - 14), at + 1).map((g, i) => g.badges.filter((b) => b.now).map((b) => <circle key={`${i} ${b.id}`} cx={b.x * K} cy={b.y * K} r={2} fill={ink(b.id)} fillOpacity={0.55} />))}
        {f.seen.map((q, i) => <circle key={i} cx={q.x * K} cy={q.y * K} r={6} fill="var(--ink)" />)}
        {f.badges.map((b) => <g key={b.id} opacity={b.now ? 1 : 0.55}><rect x={b.x * K - 14} y={b.y * K - 14} width={28} height={28} rx={5} fill="none" stroke={ink(b.id)} strokeWidth={2.6} strokeDasharray={b.now ? undefined : '4 4'} /><text x={b.x * K + 17} y={b.y * K - 6} fontSize={14} fontWeight={800} className="halo" style={{ fill: 'var(--ink)' }}>{b.id}</text></g>)}
      </svg>
      <div className="plot-legend"><span><i style={{ background: 'var(--ink)' }} />seen in this picture</span><span>dashed: only expected</span></div>
      {controls}
      <Readout p={p} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
