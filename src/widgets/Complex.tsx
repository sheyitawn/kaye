import { useState } from 'react'
import { angleOf, complexSolved, powers, product, spokes, zAt, type ComplexSetup } from '../engine/stay'
import { size, type Vec } from '../engine/plane'
import { Arrow, Board, mapper } from './Board'
import { num, Sliders, startValues, type Slider } from './Sliders'
import { useWon } from './useWon'

export type ComplexParams = Omit<ComplexSetup, 'sliders'> & { sliders?: Slider[] }

const Z = 'var(--plot-1)'
const W = 'var(--plot-2)'
const P = 'var(--plot-3)'

/** "3 + 2i", with whole numbers left whole. */
export function complexText([a, b]: Vec, digits = 2) {
  const n = (v: number) => num(v, Math.abs(v - Math.round(v)) < 0.005 ? 0 : digits)
  if (Math.abs(b) < 0.005) return n(a)
  const i = Math.abs(Math.abs(b) - 1) < 0.005 ? 'i' : `${n(Math.abs(b))}i`
  if (Math.abs(a) < 0.005) return `${b < 0 ? '−' : ''}${i}`
  return `${n(a)} ${b < 0 ? '−' : '+'} ${i}`
}
const polar = (z: Vec) => (size(z) < 0.005 ? 'length 0' : `length ${num(size(z))}, ${num(angleOf(z) > 359.95 ? 0 : angleOf(z), 0)}°`)

/** Numbers with an i, as arrows: multiplying turns and stretches. */
export function Complex({ params }: { params: ComplexParams }) {
  const r = params.r ?? (params.mode === 'roots' ? 1.5 : 5)
  const sliders = params.sliders ?? []
  const [z0, setZ] = useState<Vec>(params.z ?? [1, 0])
  const [set, setSet] = useState(() => startValues(sliders))
  const n = params.n ?? 8
  const z = params.mode === 'power' ? zAt(params, set) : z0
  const w = params.w ?? [1, 0]
  const solved = complexSolved(params, z, set)
  useWon(solved)
  const m = mapper(r)
  const list = params.mode === 'power' ? powers(z, n) : []
  const fan = params.mode === 'roots' ? spokes(n, set.k ?? 0) : null
  const zw = product(z, w)
  const goal = params.goal?.at
  const inside = (q: Vec) => Math.max(Math.abs(q[0]), Math.abs(q[1])) < r * 1.03
  return (
    <div className="plot">
      <Board r={r} snap={params.snap ?? 0.5} label="Complex numbers as arrows" handles={params.mode === 'times' ? [{ name: 'z', at: z, color: Z, move: setZ }] : []}>
        <circle cx={m.x(0)} cy={m.y(0)} r={m.k} fill="none" stroke="var(--ink-3)" strokeWidth={1.4} strokeDasharray="4 4" />
        <text x={m.x(0) + 7} y={m.y(r) + 12} className="svg-text" fontSize={11} fontWeight={700}>
          i
        </text>
        {params.mode === 'times' && (
          <>
            <Arrow r={r} to={w} color={W} name="w" />
            <Arrow r={r} to={zw} color={P} name="zw" />
            <Arrow r={r} to={z} color={Z} name="z" />
          </>
        )}
        {params.mode === 'power' && (
          <>
            <path d={`M${[[1, 0] as Vec, ...list].map((q) => `${m.x(Math.max(-60, Math.min(60, q[0])))},${m.y(Math.max(-60, Math.min(60, q[1])))}`).join('L')}`} fill="none" stroke={P} strokeOpacity={0.5} strokeWidth={1.5} />
            {list.map((q, i) => inside(q) && i > 0 && <circle key={i} cx={m.x(q[0])} cy={m.y(q[1])} r={i === n - 1 ? 7 : 4.5} fill={P} stroke="var(--surface)" strokeWidth={1.5} />)}
            <Arrow r={r} to={z} color={Z} name="z" />
          </>
        )}
        {fan && (
          <>
            {fan.list.map((q, i) => (
              <Arrow key={i} r={r} to={q} color={Z} />
            ))}
            {size(fan.sum) > 0.01 && <Arrow r={r} to={[Math.min(r, fan.sum[0]), 0]} color={P} name={`sum ${num(fan.sum[0], 0)}`} />}
          </>
        )}
        {goal && !solved && <circle cx={m.x(goal[0])} cy={m.y(goal[1])} r={11} fill="none" stroke="var(--ink)" strokeWidth={2} strokeDasharray="4 3" />}
      </Board>
      {!!sliders.length && <Sliders sliders={sliders} values={set} onChange={setSet} />}
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        {params.mode === 'times' && (
          <>
            <div>
              <span>
                z = <b style={{ color: Z }}>{complexText(z)}</b> ({polar(z)})
              </span>
            </div>
            <div>
              <span>
                w = <b style={{ color: W }}>{complexText(w)}</b> ({polar(w)})
              </span>
            </div>
            <div>
              <span>
                zw = <b style={{ color: P }}>{complexText(zw)}</b> ({polar(zw)})
              </span>
            </div>
          </>
        )}
        {params.mode === 'power' && (
          <div>
            <span>
              z = <b style={{ color: Z }}>{complexText(z)}</b>
            </span>
            <span>
              z<sup>{n}</sup> = <b style={{ color: P }}>{size(list[n - 1]) > 9999 ? 'far away' : complexText(list[n - 1])}</b>
            </span>
          </div>
        )}
        {fan && (
          <div>
            <span>
              {n} arrows, each {num((360 * (set.k ?? 0)) / n, 360 % n ? 1 : 0)}° further. Sum <b style={{ color: P }}>{complexText(fan.sum)}</b>
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
