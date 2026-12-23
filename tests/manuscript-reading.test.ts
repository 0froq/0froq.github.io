import { describe, expect, it } from 'vitest'
import { manuscriptReadingNeighbors, manuscriptReadingOrder } from '../app/utils/manuscriptHeat'

const entry = (path: string, created: string) => ({ path, title: path, created })

describe('manuscript reading order', () => {
  it('sorts entries oldest first with the path as a stable tie breaker', () => {
    const items = [
      entry('/manuscript/b', '2026-01-02'),
      entry('/manuscript/c', '2025-12-31'),
      entry('/manuscript/a', '2026-01-02'),
    ]
    expect(manuscriptReadingOrder(items).map(item => item.path)).toEqual([
      '/manuscript/c',
      '/manuscript/a',
      '/manuscript/b',
    ])
  })

  it('returns the older and newer neighbours around the reading entry', () => {
    const items = [
      entry('/manuscript/old', '2025-01-01'),
      entry('/manuscript/mid', '2025-06-01'),
      entry('/manuscript/new', '2026-01-01'),
    ]
    expect(manuscriptReadingNeighbors(items, '/manuscript/mid')).toEqual({
      prev: items[0],
      next: items[2],
    })
    expect(manuscriptReadingNeighbors(items, '/manuscript/old').prev).toBeNull()
    expect(manuscriptReadingNeighbors(items, '/manuscript/new').next).toBeNull()
    expect(manuscriptReadingNeighbors(items, '/manuscript/missing')).toEqual({
      prev: null,
      next: null,
    })
  })
})
