/* Loading a box-shaped boat: how deep it floats, how far the bow dips, and how much stability is left. */
export interface Item {
  name: string
  kg: number
  /** Only fits on deck, e.g. a mast. */
  deck?: boolean
  /** Its own centre above whatever it stands on, in metres. */
  up?: number
}
export interface StowSpec {
  length: number
  beam: number
  /** Everything already on board: kg, metres ahead of the middle, metres above the keel. */
  bare: { kg: number; x: number; z: number }
  /** Places: metres ahead of the middle. */
  places: number[]
  /** Height of the floor and of the deck. */
  floor: number
  deck: number
  items: Item[]
  /** Bow and stern may differ by this much, in cm, and GM must be at least this, in cm. */
  goal: { trim: number; gm: number }
}
/** Where each item stands: place and level, or not on board yet. */
export type Spot = { place: number; deck: boolean } | null

export const BARGE: StowSpec = {
  length: 1.5,
  beam: 0.4,
  bare: { kg: 30, x: -0.12, z: 0.1 },
  places: [-0.6, -0.3, 0, 0.3, 0.6],
  floor: 0.02,
  deck: 0.3,
  items: [
    { name: 'Battery', kg: 16, up: 0.06 },
    { name: 'Litter bin', kg: 8, deck: true, up: 0.08 },
    { name: 'Computer', kg: 4, up: 0.05 },
    { name: 'Camera mast', kg: 2, deck: true, up: 0.3 },
  ],
  goal: { trim: 1, gm: 3 },
}

export function load(s: StowSpec, spots: Spot[]) {
  let [m, mx, mz] = [s.bare.kg, s.bare.kg * s.bare.x, s.bare.kg * s.bare.z]
  spots.forEach((spot, i) => {
    if (!spot) return
    const item = s.items[i]
    m += item.kg
    mx += item.kg * s.places[spot.place]
    mz += item.kg * ((spot.deck ? s.deck : s.floor) + (item.up ?? 0))
  })
  const draught = m / (1000 * s.length * s.beam)
  // The water plane is a rectangle, so its centre is the middle and MCT is rho·L²·B/12 per metre.
  const trim = mx / ((1000 * s.length ** 2 * s.beam) / 12)
  const gm = draught / 2 + s.beam ** 2 / (12 * draught) - mz / m
  return {
    kg: m,
    draught: draught * 100,
    trim: trim * 100,
    bow: (draught + trim / 2) * 100,
    stern: (draught - trim / 2) * 100,
    gm: gm * 100,
    kgHeight: (mz / m) * 100,
  }
}

export const loaded = (s: StowSpec, spots: Spot[]) => {
  const r = load(s, spots)
  return spots.every(Boolean) && Math.abs(r.trim) <= s.goal.trim && r.gm >= s.goal.gm
}

/** Every way to load it that meets the goal. A test uses this to check that a puzzle can be solved, but isn't given away. */
export function solutions(s: StowSpec): { good: Spot[][]; tried: number } {
  const good: Spot[][] = []
  let tried = 0
  const put = (spots: Spot[]) => {
    if (spots.length === s.items.length) {
      tried++
      if (loaded(s, spots)) good.push(spots)
      return
    }
    for (const deck of s.items[spots.length].deck ? [true] : [false, true])
      for (let place = 0; place < s.places.length; place++) if (!spots.some((o) => o && o.place === place && o.deck === deck)) put([...spots, { place, deck }])
  }
  put([])
  return { good, tried }
}
