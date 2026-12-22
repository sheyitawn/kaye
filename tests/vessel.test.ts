import { describe, expect, it } from 'vitest'
import { overGround, toBody, toNorthEast, wrap180, wrap360 } from '../src/engine/vessel'
import { flatEarth, odometry, stretch } from '../src/engine/plotModels'
import { MOVES, fewestTaps, parked, roll } from '../src/engine/drive'

describe('the boat from above', () => {
  it('turns what the boat sees into north and east', () => {
    // Heading east: ahead is east, starboard is south.
    expect(toNorthEast(90, 10, 0)).toMatchObject({ north: expect.closeTo(0), east: expect.closeTo(10) })
    expect(toNorthEast(90, 0, 10)).toMatchObject({ north: expect.closeTo(-10), east: expect.closeTo(0) })
    for (const h of [0, 37, 180, 291]) {
      const w = toNorthEast(h, 12, -5)
      expect(toBody(h, w.north, w.east)).toMatchObject({ ahead: expect.closeTo(12), right: expect.closeTo(-5) })
      expect(Math.hypot(w.north, w.east)).toBeCloseTo(13)
    }
  })

  it('wraps angles the short way round', () => {
    expect([181, 179, -350, 540, 0].map(wrap180)).toEqual([-179, 179, 10, -180, 0])
    expect(wrap180(10 - 350)).toBe(20)
    expect(wrap360(-10)).toBe(350)
  })

  it('course is heading plus crab angle', () => {
    expect(overGround({ heading: 40, speed: 1.5, current: 0, toward: 90 })).toMatchObject({ course: expect.closeTo(40), crab: expect.closeTo(0), sog: expect.closeTo(1.5) })
    const g = overGround({ heading: 0, speed: 1.2, current: 0.5, toward: 90 })
    expect(g.sog).toBeCloseTo(1.3)
    expect(g.course).toBeCloseTo(22.62, 1)
    // A crab angle never comes out as 340 degrees.
    expect(overGround({ heading: 10, speed: 1, current: 0.5, toward: 270 }).crab).toBeLessThan(0)
  })
})

describe('new curves', () => {
  it('odometry error grows with the square of the distance, at first', () => {
    const e = (d: number) => odometry({ off: 1, track: 0.5, d }).out.error
    expect(e(5)).toBeCloseTo(0.25, 2)
    expect(e(10) / e(5)).toBeCloseTo(4, 1)
    expect(odometry({ off: 0 }).out.error).toBe(0)
  })

  it('a flat Earth is worse further from the equator and further from home', () => {
    expect(flatEarth({ lat: 6.45, d: 10 }).out.error).toBeCloseTo(1.79, 1)
    expect(flatEarth({ lat: 60, d: 10 }).out.error).toBeCloseTo(27.2, 0)
    expect(flatEarth({ lat: 6.45, d: 20 }).out.error / flatEarth({ lat: 6.45, d: 10 }).out.error).toBeGreaterThan(3.9)
  })
})

describe('driving from above', () => {
  const start = { x: 0, y: 0, phi: 0 }
  it('rolls along arcs', () => {
    expect(roll(start, 2, 0)).toMatchObject({ x: 2, y: 0, phi: 0 })
    // Half a circle of radius 1 to the left ends 2 m to the left, facing back.
    expect(roll(start, Math.PI, Math.PI)).toMatchObject({ x: expect.closeTo(0), y: expect.closeTo(2), phi: expect.closeTo(Math.PI) })
    // Backing up undoes going ahead.
    const there = roll({ x: 1, y: 2, phi: 0.7 }, 0.8, 0.3)
    expect(roll(there, -0.8, -0.3)).toMatchObject({ x: expect.closeTo(1), y: expect.closeTo(2), phi: expect.closeTo(0.7) })
  })

  it('no single move goes sideways, but a few together do', () => {
    for (const m of MOVES.car) expect(parked(roll(start, m.d, m.turn), { x: 0, y: 0.5, phi: 0 })).toBe(false)
    expect(fewestTaps('diff', { x: 0, y: 1, phi: 0 })).toBe(6)
    expect(fewestTaps('car', { x: 0, y: 0.5, phi: 0 })).toBeLessThanOrEqual(8)
  })

  it('without a reverse gear, a spot just behind takes a long loop', () => {
    expect(fewestTaps('car', { x: -0.5, y: 0, phi: 0 })).toBe(1)
    expect(fewestTaps('car-forward', { x: -0.5, y: 0, phi: 0 })).toBeGreaterThan(10)
  })
})

describe('adding up a gyro with the shortcut', () => {
  it('stretches the axes, less with smaller steps', () => {
    expect(stretch({ t: 60 }).out!.length).toBeCloseTo(1.35, 2)
    expect(stretch({ t: 60, hz: 1000 }).out!.more).toBeCloseTo(3.05, 1)
    expect(stretch({ rate: 0 }).out!.length).toBe(1)
  })
})
