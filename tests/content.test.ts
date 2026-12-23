import { describe, expect, it } from 'vitest'
import { content, buildIndex, moduleLessons, examPool, isScored, Module } from '../src/content'
import catalog from '../content/catalog.json'
import m0 from '../content/modules/m0.json'

describe('content files', () => {
  it('load without validation errors', () => {
    expect(content.errors).toEqual([])
  })

  it('catalog lists 14 modules in order and marks the ones that are open', () => {
    expect(content.catalog.modules).toHaveLength(14)
    const orders = content.catalog.modules.map((m) => m.order)
    expect(orders).toEqual([...orders].sort((a, b) => a - b))
    expect(content.catalog.modules.filter((m) => m.status === 'live').map((m) => m.id)).toEqual(['m0', 'math', 'm1', 'nutr'])
  })

  it('M0 has 6 units, 13 lessons and about 35 cards', () => {
    const m = content.modules.get('m0')!
    expect(m.units).toHaveLength(6)
    expect(moduleLessons(m)).toHaveLength(13)
    const cards = moduleLessons(m).flatMap((l) => l.cards)
    expect(cards.length).toBeGreaterThanOrEqual(30)
    expect(cards.length).toBeLessThanOrEqual(40)
  })

  it('every M0 lesson is 5–10 minutes with 6–10 steps, a pretest, a recall and 3+ scored steps', () => {
    for (const l of moduleLessons(content.modules.get('m0')!)) {
      expect(l.minutes, l.id).toBeGreaterThanOrEqual(5)
      expect(l.minutes, l.id).toBeLessThanOrEqual(10)
      expect(l.steps.length, l.id).toBeGreaterThanOrEqual(6)
      expect(l.steps.length, l.id).toBeLessThanOrEqual(10)
      expect(l.steps[0].type).toBe('pretest')
      expect(l.steps.at(-1)!.type).toBe('recall')
      expect(l.steps.filter(isScored).length, l.id).toBeGreaterThanOrEqual(3)
    }
  })

  it('M0 exam pool can fill a 20-question exam', () => {
    const m = content.modules.get('m0')!
    expect(examPool(m).length).toBeGreaterThanOrEqual(m.exam.draw)
  })

  it('every catalog module has a description and hour budget', () => {
    for (const e of content.catalog.modules) {
      expect(e.description.length).toBeGreaterThan(10)
      expect(e.hours.core).toBeGreaterThan(0)
    }
  })

  it('rejects a module with duplicate IDs and shows the error', () => {
    const bad = structuredClone(m0) as { units: { lessons: { steps: { id: string }[] }[] }[] }
    bad.units[0].lessons[0].steps[1].id = bad.units[0].lessons[0].steps[0].id
    const idx = buildIndex(catalog, { 'content/modules/bad.json': bad })
    expect(idx.modules.size).toBe(0)
    expect(idx.errors[0].messages.join(' ')).toMatch(/Duplicate ID/)
  })

  it('rejects a module that fails the schema', () => {
    const idx = buildIndex(catalog, { 'content/modules/broken.json': { id: 'x', title: 3 } })
    expect(idx.modules.size).toBe(0)
    expect(idx.errors).toHaveLength(1)
    expect(Module.safeParse({}).success).toBe(false)
  })
})
