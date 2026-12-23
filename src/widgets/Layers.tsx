import { useState } from 'react'
import { layersAt, layersSolved, pieceName, type LayersSetup } from '../engine/see'
import { Goal } from './Goal'
import { num } from './Sliders'

const big = (v: number) => (v >= 1e9 ? `${num(v / 1e9, v >= 1e10 ? 0 : 1)} bn` : v >= 1e6 ? `${num(v / 1e6, v >= 1e7 ? 0 : 1)} M` : v >= 1e4 ? `${num(v / 1e3, 0)} k` : v.toLocaleString('en-GB'))

/** Put layers on top of each other and watch the shape, the weights and the work. */
export function Layers({ params: p }: { params: LayersSetup }) {
  const [picks, setPicks] = useState(p.start ?? []), { rows, out } = layersAt(p, picks), show = p.show ?? ['weights'], h = 30, wide = Math.max(...rows.map((r) => r.shape[2])), deep = Math.max(...rows.map((r) => r.shape[0]))
  return (
    <div className="plot">
      <svg viewBox={`0 0 340 ${h * rows.length + 22}`} role="img" aria-label={`${rows.length - 1} layers, ${out.weights} weights`}>
        <text x={4} y={12} className="svg-text" fontSize={11}>layer</text><text x={150} y={12} className="svg-text" fontSize={11}>maps × high × wide</text>{show.slice(0, 1).map((c) => <text key={c} x={336} y={12} textAnchor="end" className="svg-text" fontSize={11}>{c === 'weights' ? 'weights' : c === 'mults' ? 'multiplications' : c === 'memory' ? 'numbers kept' : 'sees'}</text>)}
        {rows.map((r, i) => { const y = 18 + i * h, w = 24 + 116 * Math.sqrt(r.shape[2] / wide), t = 9 + 13 * Math.sqrt(r.shape[0] / deep), v = show[0] === 'mults' ? big(r.mults) : show[0] === 'memory' ? big(r.shape[0] * r.shape[1] * r.shape[2]) : show[0] === 'sight' ? (r.sight >= 9999 ? 'all' : `${r.sight} × ${r.sight}`) : big(r.weights); return <g key={i}><rect x={4} y={y + (h - t) / 2 - 1} width={w} height={t} rx={3} fill={i ? 'var(--plot-2)' : 'var(--ink-3)'} fillOpacity={0.35} /><text x={9} y={y + h / 2 + 3} fontSize={11.5} fontWeight={700} className="halo" style={{ fill: 'var(--ink)' }}>{i ? pieceName(p.pieces[picks[i - 1]]) : 'the picture'}</text><text x={186} y={y + h / 2 + 3} fontSize={12} style={{ fill: 'var(--ink)' }}>{r.flat ? r.shape[0] : r.shape.join(' × ')}</text><text x={336} y={y + h / 2 + 3} textAnchor="end" fontSize={12} fontWeight={700} style={{ fill: 'var(--ink)' }}>{i || show[0] === 'memory' ? v : ''}</text></g> })}
      </svg>
      {!p.look && <>
        <div className="chips" style={{ margin: '8px 0' }}>{p.pieces.map((q, i) => <button key={i} type="button" className="chip" disabled={picks.length >= p.most || !layersAt(p, [...picks, i]).ok} onClick={() => setPicks([...picks, i])}>+ {pieceName(q)}</button>)}</div>
        <div className="row" style={{ gap: 8, marginTop: 6 }}><button type="button" className="btn small ghost" disabled={!picks.length} onClick={() => setPicks(picks.slice(0, -1))}>Take the last one off</button>{picks.length > 1 && <button type="button" className="btn small ghost" onClick={() => setPicks([])}>All off</button>}</div>
      </>}
      <div className="plot-read" aria-live="polite"><Goal goal={p.goal} solved={layersSolved(p, picks)} /><div>{!p.look && <span>layers <b>{picks.length} of {p.most}</b></span>}{show.includes('weights') && <span>weights <b>{big(out.weights)}</b></span>}{show.includes('mults') && <span>multiplications <b>{big(out.mults * 1e6)}</b></span>}{show.includes('memory') && <span>memory for one picture <b>{num(out.memory, out.memory < 1 ? 2 : 1)} MB</b></span>}{show.includes('sight') && <span>one output sees <b>{out.sight >= 9999 ? 'everything' : `${out.sight} × ${out.sight}`}</b></span>}</div></div>
    </div>
  )
}
