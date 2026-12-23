import { useMemo, useState } from 'react'
import { phi } from '../engine/curves'
import { sumOf, sumsSolved, type PieceName, type SumsSetup } from '../engine/longrun'
import { Goal } from './Goal'
import { Graph, trace } from './Graph'
import { num, Sliders } from './Sliders'

export type SumsParams = SumsSetup & {
  /** What the pieces are called on the buttons. */
  names?: Partial<Record<PieceName, string>>
}
const NAMES: Record<PieceName, string> = { coin: 'coin', die: 'die', rare: 'rare', humps: 'two humps', lopsided: 'lopsided' }
const [ON, DOT] = ['var(--plot-1)', 'var(--plot-2)']

/** Add up n pieces of the same kind, exactly, and lay the bell with the same average and spread over it. */
export function Sums({ params }: { params: SumsParams }) {
  const [kind, setKind] = useState(params.kinds[0])
  const [n, setN] = useState(params.n.value)
  const s = useMemo(() => sumOf(kind, n), [kind, n])
  const far = Math.max(3.6 * s.sd, 2.2)
  const [a, b] = [Math.max(-0.6, s.mean - far), Math.min(s.p.length - 0.4, s.mean + far)]
  const top = Math.max(...s.p, phi(0) / s.sd) * 1.08
  const slot = 296 / (b - a)
  const names = { ...NAMES, ...params.names }
  return (
    <div className="plot">
      {params.kinds.length > 1 && (
        <div className="segmented" role="group" style={{ marginBottom: 8 }}>
          {params.kinds.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
              {names[k]}
            </button>
          ))}
        </div>
      )}
      <Graph whole x={[a, b]} y={[0, top]} h={196} yLabel="chance" label={`The sum of ${n}: ${names[kind]}`}>
        {(g) => (
          <g>
            {s.p.map((v, i) => i >= a - 1 && i <= b + 1 && <rect key={i} x={g.x(i) - slot * 0.42} y={g.y(v)} width={Math.max(0.8, slot * 0.84)} height={Math.max(0, g.y(0) - g.y(v))} rx={Math.min(3, slot * 0.2)} fill={ON} fillOpacity={0.6} />)}
            <path d={g.path(trace((x) => phi((x - s.mean) / s.sd) / s.sd, a, b, 160))} fill="none" stroke={DOT} strokeWidth={2.4} />
          </g>
        )}
      </Graph>
      <div className="plot-x">{n === 1 ? 'one of them' : `sum of ${n}`}</div>
      <Sliders sliders={[{ param: 'n', label: 'How many are added', step: 1, ...params.n }]} values={{ n }} onChange={(v) => setN(v.n)} />
      <div className="plot-legend">
        <span>
          <i style={{ background: ON }} />
          the sum, exactly
        </span>
        <span>
          <i style={{ background: DOT }} />
          the bell
        </span>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={sumsSolved(params, kind, n)} />
        <div>
          <span>
            average <b>{num(s.mean, 2)}</b>
          </span>
          <span>
            spread <b>{num(s.sd, 2)}</b>
          </span>
          <span>
            the bell is off by up to <b style={{ color: DOT }}>{num(100 * s.gap, 2)}%</b>
          </span>
        </div>
      </div>
    </div>
  )
}
