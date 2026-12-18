import { describe, expect, it } from 'vitest'
import type { LayerEntry } from '../app/utils/issueList'
import { buildTagSummaries, entriesForTag, tagPath } from '../app/utils/tags'

function entry(path: string, tags: string[]): LayerEntry {
  return { path, title: path, tags }
}

describe('tag index', () => {
  it('counts entries and sections, sorted by count then tag', () => {
    const entries = [
      entry('/manuscript/a', ['life', 'workflow']),
      entry('/essays/b', ['life']),
      entry('/cabinet/c', ['book', 'life']),
      entry('/essays/d', ['book']),
    ]
    expect(buildTagSummaries(entries)).toEqual([
      {
        tag: 'life',
        count: 3,
        sections: [
          { slug: 'essays', label: 'Essays', count: 1 },
          { slug: 'manuscript', label: 'Manuscript', count: 1 },
          { slug: 'cabinet', label: 'Cabinet', count: 1 },
        ],
      },
      {
        tag: 'book',
        count: 2,
        sections: [
          { slug: 'essays', label: 'Essays', count: 1 },
          { slug: 'cabinet', label: 'Cabinet', count: 1 },
        ],
      },
      {
        tag: 'workflow',
        count: 1,
        sections: [{ slug: 'manuscript', label: 'Manuscript', count: 1 }],
      },
    ])
  })

  it('counts a repeated tag once and ignores non-publication paths', () => {
    const entries = [entry('/manuscript/a', ['life', 'life']), entry('/lab/b', ['life'])]
    expect(buildTagSummaries(entries)).toEqual([
      {
        tag: 'life',
        count: 1,
        sections: [{ slug: 'manuscript', label: 'Manuscript', count: 1 }],
      },
    ])
  })

  it('filters entries for one tag and keeps their order', () => {
    const entries = [
      entry('/manuscript/a', ['life']),
      entry('/essays/b', ['life', 'book']),
      entry('/cabinet/c', ['book']),
    ]
    expect(entriesForTag(entries, 'life').map(item => item.entry.path)).toEqual([
      '/manuscript/a',
      '/essays/b',
    ])
    expect(entriesForTag(entries, 'book').map(item => item.label)).toEqual(['Essays', 'Cabinet'])
    expect(entriesForTag(entries, 'missing')).toEqual([])
  })

  it('encodes tag links', () => {
    expect(tagPath('life')).toBe('/tags/life')
    expect(tagPath('life/work')).toBe('/tags/life%2Fwork')
  })
})
