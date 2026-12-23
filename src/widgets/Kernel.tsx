import { useState, type PointerEvent } from 'react'
import { cells9, kernelMatch, kernelSolved, mapOf, PHOTOS, type Grid, type KernelSetup } from '../engine/see'
import { Readout } from './Readout'
import { num, startValues, type Slider } from './Sliders'

export type KernelParams = Omit<KernelSetup, 'sliders'> & { sliders?: Slider[] }
const short = (v: number) => num(v, Math.abs(v - Math.round(v)) < 1e-6 ? 0 : Math.abs(v * 10 - Math.round(v * 10)) < 1e-6 ? 1 : 2)

/** Positive numbers in one colour, negative ones in the other; the stronger, the fuller. */
function Map({ m, x, y, size, top, on, onPick, label }: { m: Grid; x: number; y: number; size: number; top: number; on?: { i: number; j: number; k: number }; onPick?: (i: number, j: number) => void; label: string }) {
  const n = Math.max(m.length, m[0]?.length ?? 1), c = size / n
  const pick = (e: PointerEvent<SVGGElement>) => { if (!onPick || (e.type === 'pointermove' && !(e.buttons & 1))) return; const b = e.currentTarget.getBoundingClientRect(); onPick(Math.max(0, Math.min(m.length - 1, Math.floor(((e.clientY - b.top) / b.height) * m.length))), Math.max(0, Math.min(m[0].length - 1, Math.floor(((e.clientX - b.left) / b.width) * m[0].length)))) }
  return (
    <g>
      <g onPointerDown={pick} onPointerMove={pick} style={{ cursor: onPick ? 'pointer' : undefined, touchAction: onPick ? 'none' : undefined }}>
        <rect x={x} y={y} width={c * (m[0]?.length ?? 1)} height={c * m.length} fill="var(--surface)" />
        {m.map((r, i) => r.map((v, j) => <rect key={`${i} ${j}`} x={x + j * c} y={y + i * c} width={c} height={c} fill={v >= 0 ? 'var(--plot-1)' : 'var(--plot-2)'} fillOpacity={Math.min(1, Math.abs(v) / top)} stroke="var(--edge)" strokeWidth={0.5} />))}
      </g>
      {on && <rect x={x + on.j * c} y={y + on.i * c} width={c * on.k} height={c * on.k} fill="none" stroke="var(--ink)" strokeWidth={2.4} pointerEvents="none" />}
      <text x={x} y={y + size + 14} className="svg-text" fontSize={11}>{label}</text>
    </g>
  )
}

/** A small window slides over a picture: multiply, add up, move on. */
export function Kernel({ params: p }: { params: KernelParams }) {
  const [vals, setVals] = useState(() => startValues(p.sliders ?? [])), [kernel, setKernel] = useState(p.kernel), { s, m, out } = mapOf(p, kernel, vals), [at, setAt] = useState<[number, number]>([4, 4]), photo = PHOTOS[p.photo].at, k = cells9(kernel), i = Math.min(at[0], m.length - 1), j = Math.min(at[1], m[0].length - 1), top = Math.max(1, ...m.flat().map(Math.abs)), goal = p.find && mapOf(p, p.find, vals).m
  const under = k.map((r, y) => r.map((_, x) => photo[i * s.stride - s.pad + y]?.[j * s.stride - s.pad + x] ?? 0)), sum = k.reduce((a, r, y) => a + r.reduce((b, v, x) => b + v * under[y][x], 0), 0), cell = 32
  const tap = (q: number) => p.edit && setKernel(kernel.map((v, n) => (n === q ? (v === 0 ? 1 : v === 1 ? -1 : 0) : v)))
  return (
    <div className="plot">
      {p.pick && <div className="chips" style={{ margin: '8px 0' }}>{p.pick.map((q) => <button key={q.name} type="button" className="chip" aria-pressed={q.kernel.join() === kernel.join()} onClick={() => setKernel(q.kernel)}>{q.name}</button>)}</div>}
      <svg viewBox="0 0 340 182" role="group" aria-label={`The picture, and the map the window makes: ${m.length} by ${m[0].length}`}>
        <Map m={photo} x={2} y={2} size={162} top={1.15} on={{ i: i * s.stride - s.pad, j: j * s.stride - s.pad, k: k.length }} onPick={(a, b) => { const c = (k.length - 1) / 2; setAt([Math.max(0, Math.min(m.length - 1, Math.round((a - c + s.pad) / s.stride))), Math.max(0, Math.min(m[0].length - 1, Math.round((b - c + s.pad) / s.stride)))]) }} label={PHOTOS[p.photo].name} />
        <Map m={m} x={176} y={2} size={162} top={top} on={{ i, j, k: 1 }} onPick={(a, b) => setAt([a, b])} label={`the map: ${m.length} × ${m[0].length}`} />
      </svg>
      <div className="row" style={{ gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <svg viewBox={`0 0 ${cell * k.length + 4} ${cell * k.length + 4}`} style={{ width: cell * k.length + 4, flex: 'none' }} role="group" aria-label="The numbers of the window">
          {k.map((r, y) => r.map((v, x) => { const q = y * k.length + x; return <g key={q} role={p.edit ? 'button' : undefined} tabIndex={p.edit ? 0 : undefined} aria-label={p.edit ? `Row ${y + 1}, column ${x + 1}: ${short(v)}. Tap to change.` : undefined} style={{ cursor: p.edit ? 'pointer' : undefined }} onClick={() => tap(q)} onKeyDown={(e) => { if (p.edit && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tap(q) } }}><rect x={2 + x * cell} y={2 + y * cell} width={cell} height={cell} fill={v > 0 ? 'var(--plot-1)' : v < 0 ? 'var(--plot-2)' : 'var(--surface-2)'} fillOpacity={v ? 0.35 : 1} stroke="var(--ink-3)" /><text x={2 + (x + 0.5) * cell} y={7 + (y + 0.5) * cell} textAnchor="middle" fontSize={14} fontWeight={800} style={{ fill: 'var(--ink)' }}>{short(v)}</text></g> }))}
        </svg>
        {goal ? <svg viewBox="0 0 104 118" style={{ width: 104, flex: 'none' }} role="img" aria-label="The map you should get"><Map m={goal} x={2} y={2} size={100} top={Math.max(1, ...goal.flat().map(Math.abs))} label="wanted" /></svg> : null}
        <div className="small" style={{ flex: '1 1 110px' }}>{p.edit && <div>Tap a number to change it.</div>}<div>Here the window gives <b>{short(p.by ? sum / p.by : sum)}</b>{p.cut && sum < 0 ? ', cut to 0' : ''}.</div></div>
      </div>
      <Readout p={p} out={{ ...out, ...(p.find && { same: kernelMatch(p, kernel, vals) }) }} vals={vals} onVals={setVals} solved={p.goal ? kernelSolved(p as KernelSetup, kernel, vals) : undefined} />
    </div>
  )
}
