/** A drawn bottle, standing, one unit high, middle at 0,0. */
export function Bottle({ x, y, h, turn = 0, cap = 'var(--red)', body = 'var(--blue)' }: { x: number; y: number; h: number; turn?: number; cap?: string; body?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${-turn}) scale(${h})`}>
      <path d="M-0.06,-0.41H0.06V-0.3L0.17,-0.16V0.46Q0.17,0.5 0.13,0.5H-0.13Q-0.17,0.5 -0.17,0.46V-0.16L-0.06,-0.3Z" fill={body} fillOpacity={0.55} stroke="var(--ink)" strokeWidth={0.025} />
      <rect x={-0.17} y={-0.04} width={0.34} height={0.26} fill="var(--surface)" stroke="var(--ink)" strokeWidth={0.018} />
      <rect x={-0.08} y={-0.5} width={0.16} height={0.1} rx={0.02} fill={cap} stroke="var(--ink)" strokeWidth={0.02} />
    </g>
  )
}

/** Water with a few waves, and a strip of shore on top. */
export function Water({ w, h, shore = 0.2, id }: { w: number; h: number; shore?: number; id: string }) {
  return (
    <>
      <clipPath id={id}><rect width={w} height={h} rx={8} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width={w} height={h} fill="var(--surface-3)" />
        <rect y={h * shore} width={w} height={h * (1 - shore)} fill="var(--plot-2)" fillOpacity={0.2} />
        {Array.from({ length: 16 }, (_, i) => { const y = h * shore + 12 + ((h * (1 - shore) - 16) * ((i * 7) % 16)) / 16, x = (i * 83) % w; return <path key={i} d={`M${x},${y}q8,-5 16,0t16,0`} fill="none" stroke="var(--plot-2)" strokeOpacity={0.35} strokeWidth={1.4} /> })}
      </g>
    </>
  )
}
