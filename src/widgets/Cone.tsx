import { useState } from 'react'
import { coneAt, type ConeSetup, type Threat } from '../engine/road'
import type { Pt } from '../engine/plotModels'
import { Arrow, Board, mapper, SIZE } from './Board'
import { Craft } from './Quays'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type ConeParams = Omit<ConeSetup, 'sliders'> & { sliders?: Slider[] }
const [YOU, HER, SIDE] = ['var(--plot-1)', 'var(--plot-2)', 'var(--plot-3)']

/** Every velocity you could choose. Drag yours: inside a cone it ends in a collision. */
export function Cone({ params }: { params: ConeParams }) {
  const { v, snap = 0.1, map } = params, [vals, setVals] = useState(() => startValues(params.sliders ?? [])), [own, setOwn] = useState<Pt>(params.own), q = coneAt(params, own, vals), { s, hers, plan, out } = q, m = mapper(v)
  const best = s.best && plan.best ? plan.best.v : null, mine = best ?? own, far = 6 * v, at = (h: Threat, x: number, y: number): Pt => { const l = Math.hypot(...h.p), [ux, uy] = [h.p[0] / l, h.p[1] / l]; return [h.v[0] + x * ux - y * uy, h.v[1] + x * uy + y * ux] }, P = (p: Pt) => `${m.x(p[0]).toFixed(1)},${m.y(p[1]).toFixed(1)}`
  // Without a time limit the cone starts at her velocity; with one, its tip is cut off by a circle.
  const cone = (h: Threat, k: { th: number }) => { const l = Math.hypot(...h.p), cut = s.soon < 1e6, x = cut ? ((l / s.soon) * Math.cos(k.th) ** 2) : 0, y = x * Math.tan(k.th), [c, d] = [far, far * Math.tan(k.th)]; return `M${P(at(h, c, d))}L${P(at(h, x, y))}${cut ? `A${((h.R / s.soon) * m.k).toFixed(1)},${((h.R / s.soon) * m.k).toFixed(1)} 0 0 0 ${P(at(h, x, -y))}` : ''}L${P(at(h, c, -d))}Z` }
  const reach = Math.max(...hers.map((h) => Math.hypot(...h.p) + h.R)) * 1.05, M = mapper(reach), T = Math.max(0, Math.min(out.t || 0, 1e4)), clip = 'cone-clip'
  const plane = (
    <Board r={v} snap={snap} half={map} label={`Your velocity: ${num(out.u, 1)} metres per second on course ${num(out.c, 0)} degrees`} handles={best ? [] : [{ name: 'your velocity', at: own, color: YOU, move: (p) => setOwn([p[0], p[1]]) }]}>
      <clipPath id={clip}><rect x={8} y={8} width={SIZE - 16} height={SIZE - 16} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        {hers.map((h, i) => plan.no[i] && <path key={`n${i}`} d={`M${P(at(h, -s.wv, 0))}L${P(at(h, -s.wv, far))}L${P(at(h, far, far))}L${P(at(h, far, 0))}Z`} fill={SIDE} fillOpacity={0.2} />)}
        {hers.map((h, i) => <g key={i}>{s.wv > 0 && <path d={cone(h, q.q[i])} fill="none" stroke={HER} strokeOpacity={0.25} strokeWidth={2 * s.wv * m.k} strokeLinejoin="round" />}<path d={cone(h, q.q[i])} fill={HER} fillOpacity={0.4} stroke={HER} strokeWidth={1.6} /></g>)}
      </g>
      {hers.map((h, i) => <circle key={i} cx={m.x(h.v[0])} cy={m.y(h.v[1])} r={map ? 8 : 4.5} fill={HER} stroke="var(--surface)" strokeWidth={1.5} />)}
      {(!!s.rule || !!s.best) && <circle cx={m.x(plan.wish[0])} cy={m.y(plan.wish[1])} r={map ? 13 : 8} fill="none" stroke="var(--ink)" strokeWidth={map ? 3 : 2} strokeDasharray="4 3" />}
      <Arrow r={v} to={mine} color={YOU} half={map} />
      {best && <circle cx={m.x(best[0])} cy={m.y(best[1])} r={map ? 10 : 6} fill={YOU} stroke="var(--surface)" strokeWidth={1.5} />}
    </Board>
  )
  return (
    <div className="plot">
      {map ? (
        <div className="inout">
          <div>
            <span className="small muted">On the water</span>
            <Board r={reach} snap={1} bare half handles={[]} label={`She is ${num(Math.hypot(...hers[0].p), 0)} metres away`}>
              {hers.map((h, i) => { const run = Math.min(T || 60, 120), [a, b]: Pt[] = [[mine[0] * run, mine[1] * run], [h.p[0] + h.v[0] * run, h.p[1] + h.v[1] * run]], keep = (p: Pt) => `${M.x(Math.max(-reach, Math.min(reach, p[0])))},${M.y(Math.max(-reach, Math.min(reach, p[1])))}`; return <g key={i}><path d={`M${M.x(0)},${M.y(0)}L${keep(a)}`} stroke={YOU} strokeWidth={5} strokeOpacity={0.6} /><path d={`M${keep(h.p)}L${keep(b)}`} stroke={HER} strokeWidth={5} strokeOpacity={0.6} /><circle cx={M.x(h.p[0])} cy={M.y(h.p[1])} r={h.R * M.k} fill={HER} fillOpacity={0.2} stroke={HER} strokeWidth={2.5} /><Craft at={[h.p[0], h.p[1], Math.atan2(h.v[0], h.v[1])]} m={M} color={HER} size={2.6} /></g> })}
              <Craft at={[0, 0, Math.atan2(mine[0], mine[1])]} m={M} color={YOU} size={2.2} />
            </Board>
          </div>
          <div><span className="small muted">Velocities, m/s</span>{plane}</div>
        </div>
      ) : plane}
      <div className="plot-legend">
        <span><i style={{ background: YOU }} />{best ? 'the best velocity it finds' : 'your velocity (drag it)'}</span>
        <span><i style={{ background: HER }} />ends in a collision{s.wv > 0 && ' (paler: perhaps)'}</span>
        {plan.no.some(Boolean) && <span><i style={{ background: SIDE }} />forbidden by the rule</span>}
        {(!!s.rule || !!s.best) && <span>dashed ring: the velocity she wants</span>}
      </div>
      <Readout p={params} out={out} vals={vals} onVals={setVals} />
    </div>
  )
}
