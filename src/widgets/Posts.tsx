import { useState } from 'react'
import { postsDrive, postsLook, postsSolved, postsStart, postsTie, type PostsSetup } from '../engine/drawmap'
import { Goal } from './Goal'
import { num } from './Sliders'

export type PostsParams = PostsSetup & { /** Shows the table of variances instead of how closely the names are tied. */ table?: 'tie' | 'cov' }

/** A boat and posts on one line. Nobody told the boat where the posts are. */
export function Posts({ params }: { params: PostsParams }) {
  const { posts, step, table = 'tie' } = params, [q, setQ] = useState(() => postsStart(params))
  const names = ['boat', ...posts.map((p) => p.name)], known = (i: number) => i === 0 || q.seen.includes(i - 1)
  const [lo, hi] = [-4, Math.max(...posts.map((p) => p.at), 3 * step) + 6], X = (v: number) => 46 + ((v - lo) / (hi - lo)) * 286, row = (i: number) => 26 + i * 34, H = row(names.length) + 14
  const c = 58, sd = (i: number) => Math.sqrt(q.P[i][i])
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${H}`} role="img" aria-label={names.map((n, i) => (known(i) ? `${n} at ${num(q.m[i], 1)} give or take ${num(sd(i), 2)}` : `${n} unknown`)).join('; ')}>
        {[0, 10, 20, 30, 40, 50].filter((v) => v < hi).map((v) => <g key={v}><path d={`M${X(v)},12V${H - 18}`} stroke="var(--line)" /><text x={X(v)} y={H - 5} textAnchor="middle" className="svg-text" fontSize={10}>{v}</text></g>)}
        <text x={334} y={H - 5} textAnchor="end" className="svg-text" fontSize={10}>m</text>
        {names.map((n, i) => {
          const y = row(i), real = i ? posts[i - 1].at : q.at, far = Math.max(2 * sd(i), 0)
          return (
            <g key={n}>
              <text x={6} y={y + 4} className="svg-text" fontSize={12} fontWeight={800}>{n}</text>
              {known(i) ? <rect x={X(q.m[i] - far)} y={y - 7} width={Math.max(3, X(q.m[i] + far) - X(q.m[i] - far))} height={14} rx={4} fill={i ? 'var(--plot-2)' : 'var(--plot-1)'} fillOpacity={0.45} /> : <text x={X(lo) + 6} y={y + 4} className="svg-text" fontSize={11}>not seen yet: could be anywhere</text>}
              {known(i) && (i ? <path d={`M${X(real)},${y - 9}V${y + 9}`} stroke="var(--ink)" strokeWidth={3} strokeLinecap="round" /> : <path d="M-9,-5H4L11,0L4,5H-9Z" fill="var(--ink)" transform={`translate(${X(real)} ${y})`} />)}
            </g>
          )
        })}
      </svg>
      <svg viewBox={`0 0 340 ${names.length * c + 24}`} role="img" aria-label={table === 'tie' ? 'How closely each two are tied' : 'The table of variances'}>
        {names.map((n, i) => <g key={n}><text x={92 + i * c + c / 2} y={14} textAnchor="middle" className="svg-text" fontSize={12} fontWeight={800}>{n}</text><text x={84} y={24 + i * c + c / 2} textAnchor="end" className="svg-text" fontSize={12} fontWeight={800}>{n}</text></g>)}
        {names.flatMap((_, i) => names.map((_, j) => {
          const on = known(i) && known(j), tie = postsTie(q.P, i, j), v = table === 'tie' ? (i === j ? (sd(i) > 0 ? 1 : 0) : tie) : q.P[i][j]
          return (
            <g key={`${i} ${j}`} transform={`translate(${92 + j * c} ${20 + i * c})`}>
              <rect x={1} y={1} width={c - 2} height={c - 2} rx={6} fill={i === j ? 'var(--plot-1)' : 'var(--plot-2)'} fillOpacity={on ? 0.08 + 0.6 * Math.abs(tie) * (i === j ? 0.5 : 1) : 0.04} />
              <text x={c / 2} y={c / 2 + 5} textAnchor="middle" className="svg-text halo" fontSize={13} fontWeight={700}>{on ? num(v, 2) : '?'}</text>
            </g>
          )
        }))}
      </svg>
      <div className="plot-legend">
        <span><i style={{ background: 'var(--ink)' }} />where it really is</span>
        <span>bars reach two spreads each way</span>
        <span>table: {table === 'tie' ? 'how closely two are tied (0 to 1)' : 'variances and covariances, m²'}</span>
      </div>
      <div className="row center" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn small" disabled={q.at + step > hi} onClick={() => setQ(postsDrive(params, q))}>Drive {step} m</button>
        {posts.map((p, k) => <button key={p.name} type="button" className="btn small" onClick={() => setQ(postsLook(params, q, k))}>Look at {p.name}</button>)}
        <button type="button" className="btn small ghost" onClick={() => setQ(postsStart(params))}>From the start</button>
      </div>
      <div className="plot-read" aria-live="polite">
        <Goal goal={params.goal} solved={postsSolved(params, q)} />
        <div>
          <span>pressed <b>{q.n}</b></span>
          {names.map((n, i) => <span key={n}>spread of {n} <b>{known(i) ? `${num(sd(i), 2)} m` : '?'}</b></span>)}
        </div>
      </div>
    </div>
  )
}
