import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { boxesAt, boxesSolved, type Box, type BoxesSetup } from '../engine/see'
import { Bottle, Water } from './Bottle'
import { Readout } from './Readout'

const K = 34, snap = (v: number) => Math.round(v * 4) / 4
/** Draw a box round the bottle, or push one over another: how much do they agree? */
export function Boxes({ params: p }: { params: Omit<BoxesSetup, 'sliders'> }) {
  const [box, setBox] = useState<Box>(p.start), [vals, setVals] = useState({}), { out } = boxesAt(p, box), [a, b, c, d] = box, t = p.truth, clip = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, snap(v))), [grab, setGrab] = useState<[number, number]>([0, 0])
  const both: Box = [Math.max(a, t[0]), Math.max(b, t[1]), Math.min(c, t[2]), Math.min(d, t[3])]
  const act = (kind: 'move' | 'low' | 'high', x: number, y: number) => setBox(kind === 'move' ? (() => { const l = clip(x, 0, 10 - (c - a)), u = clip(y, 0, 7 - (d - b)); return [l, u, l + c - a, u + d - b] })() : kind === 'low' ? [clip(x, 0, c - 0.5), clip(y, 0, d - 0.5), c, d] : [a, b, clip(x, a + 0.5, 10), clip(y, b + 0.5, 7)])
  const at = (e: PointerEvent<SVGGElement>): [number, number] => { const r = e.currentTarget.ownerSVGElement!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 10, ((e.clientY - r.top) / r.height) * 7] }
  const hold = (kind: 'move' | 'low' | 'high', from: [number, number]) => ({
    tabIndex: 0, role: 'slider', className: 'board-handle', 'aria-valuenow': from[0], 'aria-valuetext': `${from[0]}, ${from[1]}`,
    onPointerDown: (e: PointerEvent<SVGGElement>) => { e.currentTarget.setPointerCapture(e.pointerId); const [x, y] = at(e); setGrab([x - from[0], y - from[1]]) },
    onPointerMove: (e: PointerEvent<SVGGElement>) => { if (e.buttons & 1) { const [x, y] = at(e); act(kind, x - grab[0], y - grab[1]) } },
    onKeyDown: (e: KeyboardEvent) => { const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (by) { e.preventDefault(); act(kind, from[0] + by[0] / 4, from[1] + by[1] / 4) } },
  } as const)
  const knob = (x: number, y: number) => <><circle cx={x * K} cy={y * K} r={22} fill="transparent" /><circle cx={x * K} cy={y * K} r={8} fill="var(--plot-1)" stroke="var(--surface)" strokeWidth={2} /></>
  return (
    <div className="plot">
      <svg viewBox="0 0 340 238" role="group" aria-label={`Overlap ${Math.round(100 * out.iou)} percent`}>
        <Water w={340} h={238} id="boxes-water" />
        {p.bottle !== undefined && <Bottle x={((t[0] + t[2]) / 2) * K} y={((t[1] + t[3]) / 2) * K} h={Math.min(((t[3] - t[1]) * K) / Math.max(0.36, Math.abs(Math.cos((p.bottle * Math.PI) / 180)) + 0.34 * Math.abs(Math.sin((p.bottle * Math.PI) / 180))), ((t[2] - t[0]) * K) / Math.max(0.36, Math.abs(Math.sin((p.bottle * Math.PI) / 180)) + 0.34 * Math.abs(Math.cos((p.bottle * Math.PI) / 180))))} turn={p.bottle} />}
        {!p.hide && out.inter > 0 && <rect x={both[0] * K} y={both[1] * K} width={(both[2] - both[0]) * K} height={(both[3] - both[1]) * K} fill="var(--plot-3)" fillOpacity={0.35} />}
        {!p.hide && <rect x={t[0] * K} y={t[1] * K} width={(t[2] - t[0]) * K} height={(t[3] - t[1]) * K} fill="none" stroke="var(--plot-2)" strokeWidth={2.6} strokeDasharray="7 4" />}
        <g {...hold('move', [a, b])} aria-label="The box. Arrow keys move it."><rect x={a * K} y={b * K} width={(c - a) * K} height={(d - b) * K} fill="var(--plot-1)" fillOpacity={0.12} stroke="var(--plot-1)" strokeWidth={2.8} /></g>
        {!p.fixed && <><g {...hold('low', [a, b])} aria-label="Upper left corner. Arrow keys move it.">{knob(a, b)}</g><g {...hold('high', [c, d])} aria-label="Lower right corner. Arrow keys move it.">{knob(c, d)}</g></>}
      </svg>
      <div className="plot-legend">{!p.hide && <span><i style={{ background: 'var(--plot-2)' }} />the true box</span>}<span><i style={{ background: 'var(--plot-1)' }} />your box</span>{!p.hide && <span><i style={{ background: 'var(--plot-3)' }} />both</span>}</div>
      <Readout p={p} out={out} vals={vals} onVals={setVals} solved={p.goal ? boxesSolved(p, box) : undefined} />
    </div>
  )
}
