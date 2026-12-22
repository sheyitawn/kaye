import { useState } from 'react'
import { shadowAt, shadowSolved, type ShadowSetup } from '../engine/nearest'
import { dot, scale, size, type Vec } from '../engine/plane'
import { Arrow, Board, mapper, pair } from './Board'
import { num, Sliders } from './Sliders'
import { useWon } from './useWon'

const A = 'var(--plot-1)'
const T = 'var(--plot-2)'
const P = 'var(--plot-3)'

/** The nearest point on a line: walk along it, or drag the arrows and let the shadow follow. */
export function Shadow({ params }: { params: ShadowSetup }) {
  const r = params.r ?? 5
  const [a, setA] = useState<Vec>(params.a)
  const [b, setB] = useState<Vec>(params.b)
  const [set, setSet] = useState<Record<string, number>>({ x: params.slider?.value ?? 0 })
  const x = params.slider ? set.x : undefined
  const { p, e, mirror } = shadowAt(a, b, x)
  const solved = shadowSolved(params, a, b, x)
  useWon(solved)
  const can = params.slider ? [] : (params.drag ?? ['b'])
  const m = mapper(r)
  const far = size(a) ? scale((3 * r) / size(a), a) : a
  const ae = dot(a, e)
  // A small square at the foot, when the gap really is at a right angle.
  const foot = Math.abs(ae) < 0.02 && size(e) > 0.4 && size(a) > 0
  const u = foot ? scale((r * 0.07) / size(a), a) : a
  const v = foot ? scale((r * 0.07) / size(e), e) : e
  const at = (q: Vec) => `${m.x(q[0])},${m.y(q[1])}`
  return (
    <div className="plot">
      <Board
        r={r}
        snap={params.snap ?? 0.5}
        label="A line, a target, and the nearest point"
        handles={[...(can.includes('a') ? [{ name: 'a', at: a, color: A, move: setA }] : []), ...(can.includes('b') ? [{ name: 'b', at: b, color: T, move: setB }] : [])]}
      >
        <path d={`M${at(scale(-1, far))}L${at(far)}`} stroke={A} strokeOpacity={0.35} strokeWidth={5} />
        {foot && <path d={`M${at([p[0] + u[0], p[1] + u[1]])}L${at([p[0] + u[0] + v[0], p[1] + u[1] + v[1]])}L${at([p[0] + v[0], p[1] + v[1]])}`} fill="none" stroke="var(--ink-2)" strokeWidth={1.6} />}
        <Arrow r={r} to={a} color={A} name="a" />
        <Arrow r={r} to={b} color={T} name="b" />
        {params.mirror && <Arrow r={r} from={p} to={mirror} color="var(--ink-3)" dashed />}
        {params.mirror && <Arrow r={r} to={mirror} color="var(--ink-2)" name="mirror" />}
        <Arrow r={r} from={p} to={b} color="var(--ink-2)" dashed name={params.mirror ? undefined : 'e'} beside />
        <circle cx={m.x(p[0])} cy={m.y(p[1])} r={7} fill={P} stroke="var(--surface)" strokeWidth={2} />
        {params.goal?.p && !solved && <circle cx={m.x(params.goal.p[0])} cy={m.y(params.goal.p[1])} r={11} fill="none" stroke="var(--ink)" strokeWidth={2} strokeDasharray="4 3" />}
        {params.goal?.mirror && !solved && <circle cx={m.x(params.goal.mirror[0])} cy={m.y(params.goal.mirror[1])} r={11} fill="none" stroke="var(--ink)" strokeWidth={2} strokeDasharray="4 3" />}
      </Board>
      {params.slider && <Sliders sliders={[params.slider]} values={set} onChange={setSet} />}
      <div className="plot-read" aria-live="polite">
        {params.goal && (
          <div>
            <span className="hull-verdict">{solved ? 'That’s it.' : params.goal.text}</span>
          </div>
        )}
        <div>
          <span>
            a = <b style={{ color: A }}>{pair(a)}</b>
          </span>
          <span>
            b = <b style={{ color: T }}>{pair(b)}</b>
          </span>
          <span>
            p = <b style={{ color: P }}>{pair(p, 2)}</b>
          </span>
        </div>
        <div>
          {params.mirror ? (
            <span>
              mirror image <b>{pair(mirror, 2)}</b>
            </span>
          ) : (
            <>
              <span>
                e = <b>{pair(e, 2)}</b>, length <b>{num(size(e))}</b>
              </span>
              <span>
                a · e = <b>{num(ae, 1)}</b>
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
