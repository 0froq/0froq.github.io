import { describe, expect, it } from 'vitest'
import {
  clampTagCloudOffset,
  layoutTagCloud,
  tagAttraction,
  tagCloudMotion,
  tagDragLimit,
} from '../app/utils/tagCloud'

const sample = [
  { tag: 'life', count: 30 },
  { tag: 'book', count: 21 },
  { tag: 'literature', count: 10 },
  { tag: 'shitiesheng', count: 9 },
  { tag: 'workflow', count: 8 },
  { tag: 'thought', count: 7 },
  { tag: 'camus', count: 6 },
  { tag: 'coding', count: 6 },
  { tag: 'consciousness', count: 4 },
  { tag: 'philosophy', count: 3 },
  { tag: 'greek', count: 2 },
  { tag: 'nvim', count: 2 },
  { tag: 'keyboard', count: 1 },
  { tag: 'psychoanalysis', count: 1 },
  { tag: 'zhouguoping', count: 1 },
]

describe('tag cloud layout', () => {
  it('places every tag deterministically inside the circle without overlaps', () => {
    const first = layoutTagCloud(sample)
    const second = layoutTagCloud([...sample].reverse())
    expect(first).toHaveLength(sample.length)
    expect(first).toEqual(second)

    for (const item of first) {
      expect(
        Math.hypot(Math.abs(item.x) + item.width / 2, Math.abs(item.y) + item.height / 2),
      ).toBeLessThanOrEqual(390.01)
    }

    for (let i = 0; i < first.length; i += 1) {
      for (let j = i + 1; j < first.length; j += 1) {
        const a = first[i]!
        const b = first[j]!
        const apart =
          Math.abs(a.x - b.x) >= (a.width + b.width) / 2 ||
          Math.abs(a.y - b.y) >= (a.height + b.height) / 2
        expect(apart).toBe(true)
      }
    }
  })

  it('returns nothing for an empty list', () => {
    expect(layoutTagCloud([])).toEqual([])
  })
})

describe('tag cloud motion', () => {
  it('is deterministic and stays subtle', () => {
    const a = tagCloudMotion('life')
    const b = tagCloudMotion('life')
    expect(a).toEqual(b)
    expect(a.x).toBeGreaterThanOrEqual(0.24)
    expect(a.x).toBeLessThanOrEqual(0.52)
    expect(a.y).toBeGreaterThanOrEqual(0.18)
    expect(a.y).toBeLessThanOrEqual(0.4)
    expect(a.rotate).toBeGreaterThanOrEqual(0.18)
    expect(a.rotate).toBeLessThanOrEqual(0.46)
    expect(a.duration).toBeGreaterThanOrEqual(7.5)
    expect(a.duration).toBeLessThanOrEqual(13)
    expect(a.delay).toBeLessThanOrEqual(0)
  })
})

describe('tag drag helpers', () => {
  it('clamps the offset to a circle', () => {
    expect(clampTagCloudOffset(3, 4, 10)).toEqual({ x: 3, y: 4 })
    const clamped = clampTagCloudOffset(30, 40, 10)
    expect(Math.hypot(clamped.x, clamped.y)).toBeCloseTo(10)
    expect(clamped).toEqual({ x: 6, y: 8 })
  })

  it('keeps the drag radius small across stage widths', () => {
    expect(tagDragLimit(342)).toBeCloseTo(18.81)
    expect(tagDragLimit(512)).toBeCloseTo(28.16)
    expect(tagDragLimit(2000)).toBe(36)
    expect(tagDragLimit(100)).toBe(16)
  })
})

describe('tag attraction', () => {
  it('pulls neighbours towards the dragged tag and stops at contact', () => {
    const pull = tagAttraction(40, 0, 30, 20, 120, 12)
    expect(pull.x).toBeGreaterThan(0)
    expect(pull.x).toBeLessThanOrEqual(12)
    expect(pull.y).toBe(0)

    const atContact = tagAttraction(30, 0, 30, 20, 120, 12)
    expect(atContact).toEqual({ x: 0, y: 0 })

    const far = tagAttraction(200, 0, 30, 20, 120, 12)
    expect(far).toEqual({ x: 0, y: 0 })
  })
})
