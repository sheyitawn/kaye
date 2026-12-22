import { useState } from 'react'
import { best, cloudAt, onTheWay, pairAt, ray, svdSolved, type SvdSetup } from '../engine/stay'
import { angleBetween, apply, dot, I2, scale, size, type Vec } from '../engine/plane'
import { Arrow, Board, mapper, pair } from './Board'
import { num } from './Sliders'
import { useWon } from './useWon'

const ONE = 'var(--plot-1)'
const TWO = 'var(--plot-2)'
const P = 'var(--plot-3)'
const round = Array.from({ length: 121 }, (_, i): Vec => ray(i * 3))
const whole = (v: number) => num(v, Math.abs(v - Math.round(v)) < 1e-6 ? 0 : 2)

/** A circle becomes an ellipse. Which two square arrows land on its axes? And: any matrix as turn, stretch, turn. */
export function Svd({ params }: { params: SvdSetup }) {
  const r = params.r ?? 5
  const [deg, setDeg] = useState(params.start ?? 0)
  const [t, setT] = useState(0)
  const m = mapper(r)
  const at = (q: Vec) => `${m.x(q[0]).toFixed(1)},${m.y(q[1]).toFixed(1)}`
  const solved = !!params.goal && svdSolved(params, deg)
  useWon(solved)
  const verdict = params.goal && (
    <div>
      <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
    </div>
  )

  if (params.mode === 'steps') {
    const now = onTheWay(params.m, t)
    const b = best(params.m)
    const [v1, v2] = [apply(now, ray(b.angle)), apply(now, ray(b.angle + 90))]
    const flag = ([[0, 0], [0, 1.4], [1, 1.1], [0.2, 0.75], [0.2, 0]] as Vec[]).map((q) => apply(now, q))
    return (
      <div className="plot">
        <Board r={r} snap={1} label="A circle on its way through turn, stretch, turn" handles={[]}>
          <path d={`M${round.map((q) => at(apply(I2, q))).join('L')}`} fill="none" stroke="var(--ink-3)" strokeDasharray="4 4" />
          <path d={`M${round.map((q) => at(apply(now, q))).join('L')}Z`} fill={P} fillOpacity={0.12} stroke={P} strokeWidth={2} />
          <path d={`M${flag.map(at).join('L')}Z`} fill="var(--ink-3)" fillOpacity={0.55} />
          <Arrow r={r} to={v1} color={ONE} name={t < 2 ? 'v₁' : 'σ₁u₁'} />
          <Arrow r={r} to={v2} color={TWO} name={t < 2 ? 'v₂' : 'σ₂u₂'} />
        </Board>
        <label className="plot-slider">
          <span className="row between small">
            <span>{t === 0 ? 'Move the slider' : t <= 1 ? '1. Turn the special pair onto the axes' : t <= 2 ? '2. Stretch along the axes' : '3. Turn into place'}</span>
          </span>
          <input type="range" min={0} max={3} step={0.02} value={t} onChange={(e) => setT(Number(e.target.value))} />
        </label>
        <div className="plot-read" aria-live="polite">
          <div>
            <span>
              stretches <b style={{ color: ONE }}>{whole(b.s[0])}</b> and <b style={{ color: TWO }}>{whole(b.s[1])}</b>
            </span>
          </div>
        </div>
      </div>
    )
  }

  if (params.mode === 'cloud') {
    const pts = params.points ?? []
    const c = cloudAt(pts, deg)
    const u = c.hit ? ray(c.angle) : ray(deg)
    const share = c.along / (c.along + c.across)
    return (
      <div className="plot">
        <Board r={r} snap={0.1} label="Points and a line through their middle" handles={[{ name: 'the line', at: scale(r * 0.8, u), color: ONE, move: (v) => size(v) && setDeg((Math.round((Math.atan2(v[1], v[0]) * 180) / Math.PI) + 360) % 180) }]}>
          <path d={`M${at(scale(-3 * r, u))}L${at(scale(3 * r, u))}`} stroke={ONE} strokeWidth={3} />
          {pts.map((q, i) => {
            const foot = scale(dot(q, u), u)
            return (
              <g key={i}>
                <path d={`M${at(q)}L${at(foot)}`} stroke={TWO} strokeWidth={1.8} />
                <circle cx={m.x(q[0])} cy={m.y(q[1])} r={5} fill={P} stroke="var(--surface)" strokeWidth={1.5} />
              </g>
            )
          })}
        </Board>
        <Turn deg={deg} setDeg={setDeg} most={179} name="Turn the line" />
        <div className="plot-read" aria-live="polite">
          {verdict}
          <div>
            <span>
              squares along <b style={{ color: ONE }}>{num(c.along, 1)}</b>
            </span>
            <span>
              across <b style={{ color: TWO }}>{num(c.across, 1)}</b>
            </span>
          </div>
          <div>
            <span>
              the line holds <b>{num(100 * share, 0)}%</b>
            </span>
          </div>
        </div>
      </div>
    )
  }

  const s = pairAt(params.m, deg)
  return (
    <div className="plot">
      <Board r={r} snap={0.01} label="A square pair of arrows and their images" handles={[{ name: 'x', at: s.x, color: ONE, move: (v) => size(v) && setDeg((Math.round((Math.atan2(v[1], v[0]) * 180) / Math.PI) + 360) % 360) }]}>
        <path d={`M${round.map(at).join('L')}`} fill="none" stroke="var(--ink-3)" strokeDasharray="4 4" />
        <path d={`M${round.map((q) => at(apply(params.m, q))).join('L')}Z`} fill={P} fillOpacity={0.1} stroke={P} strokeWidth={1.8} />
        <Arrow r={r} to={s.ax} color={ONE} name="Ax" />
        <Arrow r={r} to={s.ay} color={TWO} name="Ay" />
        <Arrow r={r} to={s.y} color={TWO} wide={2} />
        <Arrow r={r} to={s.x} color={ONE} wide={2} />
      </Board>
      <Turn deg={deg} setDeg={setDeg} most={359} name="Turn the pair" />
      <div className="plot-read" aria-live="polite">
        {verdict}
        <div>
          <span>
            Ax = <b style={{ color: ONE }}>{pair(s.ax, 2)}</b>, length <b>{whole(size(s.ax))}</b>
          </span>
        </div>
        <div>
          <span>
            Ay = <b style={{ color: TWO }}>{pair(s.ay, 2)}</b>, length <b>{whole(size(s.ay))}</b>
          </span>
        </div>
        <div>
          <span>
            angle between them <b>{num(angleBetween(s.ax, s.ay), 0)}°</b>
          </span>
        </div>
      </div>
    </div>
  )
}

function Turn({ deg, setDeg, most, name }: { deg: number; setDeg: (v: number) => void; most: number; name: string }) {
  return (
    <label className="plot-slider">
      <span className="row between small">
        <span>{name}</span>
        <strong>{deg}°</strong>
      </span>
      <input type="range" min={0} max={most} step={1} value={deg} onChange={(e) => setDeg(Number(e.target.value))} />
    </label>
  )
}
