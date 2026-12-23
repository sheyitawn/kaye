import { TINY } from '../engine/seeMore'

/** A little picture of 12 by 12 dots; `low` and `high` are the darkest and brightest value. */
export function Shot({ at, x = 0, y = 0, size, low = 0, high = 1 }: { at: number[]; x?: number; y?: number; size: number; low?: number; high?: number }) {
  const c = size / TINY
  return <g><rect x={x} y={y} width={size} height={size} fill="var(--surface-3)" />{at.map((v, i) => <rect key={i} x={x + (i % TINY) * c} y={y + Math.floor(i / TINY) * c} width={c + 0.2} height={c + 0.2} fill="var(--plot-1)" fillOpacity={Math.max(0, Math.min(1, (v - low) / (high - low)))} />)}<rect x={x} y={y} width={size} height={size} fill="none" stroke="var(--edge)" /></g>
}
