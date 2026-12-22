/*
 * A boat seen from above. Angles are in degrees, clockwise from north; positions are north and
 * east; body coordinates are ahead (x) and to starboard (y). Kept apart from the drawing so the
 * answers in lessons can be tested against it.
 */
const RAD = Math.PI / 180

/** The smallest signed angle: always from -180 up to 180. */
export const wrap180 = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180
/** A compass angle: from 0 up to 360. */
export const wrap360 = (deg: number) => ((deg % 360) + 360) % 360

/** Something seen from the boat, in metres ahead and to starboard, as north and east of the boat. */
export function toNorthEast(heading: number, ahead: number, right: number) {
  const c = Math.cos(heading * RAD)
  const s = Math.sin(heading * RAD)
  return { north: ahead * c - right * s, east: ahead * s + right * c }
}

/** The way back: north and east of the boat, as ahead and to starboard. */
export function toBody(heading: number, north: number, east: number) {
  const c = Math.cos(heading * RAD)
  const s = Math.sin(heading * RAD)
  return { ahead: north * c + east * s, right: -north * s + east * c }
}

export interface Motion {
  heading: number
  /** Speed through the water, straight ahead. */
  speed: number
  /** Speed of the current and the direction it flows towards. */
  current: number
  toward: number
}

/** Motion over the ground: the boat's own motion through the water plus the current. */
export function overGround({ heading, speed, current, toward }: Motion) {
  const own = toNorthEast(heading, speed, 0)
  const drift = toNorthEast(toward, current, 0)
  const north = own.north + drift.north
  const east = own.east + drift.east
  const sog = Math.hypot(north, east)
  const course = sog < 1e-9 ? heading : wrap360(Math.atan2(east, north) / RAD)
  return { own, drift, north, east, sog, course, crab: wrap180(course - heading) }
}
