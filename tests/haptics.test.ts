import { describe, expect, it } from 'vitest'
import { hapticsAvailable, patternFor } from '../src/ui/haptics'

const total = (p: number[] | null) => (p ?? []).reduce((a, b) => a + b, 0)

describe('haptics', () => {
  it('keeps taps faint and makes wins longer', () => {
    expect(total(patternFor('tap'))).toBeLessThanOrEqual(12)
    expect(total(patternFor('correct'))).toBeLessThan(total(patternFor('goal')))
    expect(total(patternFor('finish'))).toBeLessThan(600)
  })

  it('adds a stronger last beat for answers in a row, and only then', () => {
    expect(patternFor('correct', 2)).toEqual(patternFor('correct'))
    expect(patternFor('correct', 3)!.length).toBe(patternFor('correct')!.length + 2)
    expect(patternFor('correct', 50)!.at(-1)).toBeLessThanOrEqual(60)
    expect(patternFor('tap', 5)).toEqual(patternFor('tap'))
  })

  it('does nothing for the XP count-up, or where there is no vibration', () => {
    expect(patternFor('xp')).toBeNull()
    expect(hapticsAvailable()).toBe(false)
  })
})
