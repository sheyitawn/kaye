import type { Net } from '../engine/net'

const W = 340
/** Where neuron j of layer l stands. */
export const place = (sizes: number[], l: number, j: number, h: number): [number, number] => [22 + (l * (W - 44)) / (sizes.length - 1), h / 2 + (j - (sizes[l] - 1) / 2) * Math.min(30, (h - 26) / Math.max(1, Math.max(...sizes) - 1))]

/** Neurons and the lines between them. Thick lines count more; neurons that sit out are hollow, with a cross. */
export function NetDraw({ sizes, net, keep, h = 150 }: { sizes: number[]; net?: Net; keep?: (Float64Array | null)[]; h?: number }) {
  const off = (l: number, j: number) => keep?.[l]?.[j] === 0, top = net ? Math.max(...net.w.flatMap((w) => Array.from(w, Math.abs)), 1e-6) : 1, r = Math.min(9, (h - 20) / (2.4 * Math.max(...sizes)))
  return (
    <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={`A network with ${sizes.join(', ')} neurons`}>
      {sizes.slice(1).map((n, l) => Array.from({ length: sizes[l] * n }, (_, q) => { const i = Math.floor(q / n), j = q % n; if (off(l, i) || off(l + 1, j)) return null; const [x1, y1] = place(sizes, l, i, h), [x2, y2] = place(sizes, l + 1, j, h), v = net ? net.w[l][q] / top : 0.4; return <line key={`${l} ${q}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={net ? (v > 0 ? 'var(--plot-1)' : 'var(--plot-2)') : 'var(--ink-3)'} strokeWidth={net ? 0.4 + 3 * Math.abs(v) : 0.8} strokeOpacity={net ? 0.75 : 0.5} /> }))}
      {sizes.map((n, l) => Array.from({ length: n }, (_, j) => { const [x, y] = place(sizes, l, j, h), out = off(l, j); return <g key={`${l} ${j}`}><circle cx={x} cy={y} r={r} fill={out ? 'var(--surface)' : l === 0 ? 'var(--ink-3)' : l === sizes.length - 1 ? 'var(--plot-1)' : 'var(--plot-2)'} stroke={out ? 'var(--edge)' : 'var(--surface)'} strokeWidth={1.6} />{out && <path d={`M${x - r / 2},${y - r / 2}l${r},${r}m0,${-r}l${-r},${r}`} stroke="var(--ink-3)" strokeWidth={1.8} />}</g> }))}
    </svg>
  )
}
