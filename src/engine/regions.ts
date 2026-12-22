/** The points of the hull diagram that a label question can ask for. */
export const HULL_REGIONS: Record<string, string> = { k: 'K, keel', b: 'B, buoyancy', g: 'G, gravity', m: 'M, metacentre', z: 'Z, the foot of the lever' }

const CORNELL: Record<string, string> = { header: 'Top strip', cue: 'Left column', notes: 'Right column', summary: 'Bottom strip' }

interface Named {
  id?: string
  name?: string
  label?: string
}

/** Region ID → readable name, for label steps. */
export function regionNames(diagram: { widget: string; params: Record<string, unknown> }): Record<string, string> {
  if (diagram.widget === 'hull') return HULL_REGIONS
  if (diagram.widget !== 'block-diagram') return CORNELL
  const parts = [...((diagram.params.nodes as Named[]) ?? []), ...((diagram.params.edges as Named[]) ?? [])]
  return Object.fromEntries(parts.filter((p) => p.id).map((p) => [p.id!, p.name ?? p.label?.replace(/\n/g, ' ') ?? p.id!]))
}
