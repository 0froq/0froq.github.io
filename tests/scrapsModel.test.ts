import { describe, expect, it } from 'vite-plus/test'
import type { ScrapMembership, ScrapNote, ScrapThread } from '../app/utils/scrapsModel'
import { buildStacks, normalizeStacks } from '../app/utils/scrapsModel'

function note(id: string, createdAt: string): ScrapNote {
  return { id, content: `第 ${id} 句碎碎念。`, createdAt }
}

describe('normalizeStacks', () => {
  it('chains thread members in written-time order when no edges are stored', () => {
    const notes = [note('b', '2026-01-02T00:00:00.000Z'), note('a', '2026-01-01T00:00:00.000Z')]
    const threads: ScrapThread[] = [{ id: 't1', createdAt: '2026-01-01T00:00:00.000Z' }]
    const memberships: ScrapMembership[] = [
      { threadId: 't1', noteId: 'b', addedAt: '2026-01-02T00:00:00.000Z' },
      { threadId: 't1', noteId: 'a', addedAt: '2026-01-01T00:00:00.000Z' },
    ]

    const result = normalizeStacks(notes, threads, memberships)

    expect(result.threads).toEqual([
      {
        id: 't1',
        createdAt: '2026-01-01T00:00:00.000Z',
        edges: [{ from: 'a', to: 'b' }],
      },
    ])
    expect(result.memberships.map(item => item.noteId)).toEqual(['a', 'b'])
  })

  it('keeps explicit edges and only bridges what is still separate', () => {
    const notes = [
      note('a', '2026-01-01T00:00:00.000Z'),
      note('b', '2026-01-02T00:00:00.000Z'),
      note('c', '2026-01-03T00:00:00.000Z'),
    ]
    const threads: ScrapThread[] = [
      {
        id: 't1',
        createdAt: '2026-01-01T00:00:00.000Z',
        edges: [{ from: 'c', to: 'a' }],
      },
    ]
    const memberships: ScrapMembership[] = notes.map(item => ({
      threadId: 't1',
      noteId: item.id,
      addedAt: item.createdAt,
    }))

    const result = normalizeStacks(notes, threads, memberships)

    expect(result.threads[0]?.edges).toEqual([
      { from: 'c', to: 'a' },
      { from: 'a', to: 'b' },
    ])
  })

  it('keeps the earliest membership for a note and drops stacks left with one member', () => {
    const notes = [
      note('a', '2026-01-01T00:00:00.000Z'),
      note('b', '2026-01-02T00:00:00.000Z'),
      note('c', '2026-01-03T00:00:00.000Z'),
    ]
    const threads: ScrapThread[] = [
      { id: 't1', createdAt: '2026-01-01T00:00:00.000Z' },
      { id: 't2', createdAt: '2026-01-03T00:00:00.000Z' },
    ]
    const memberships: ScrapMembership[] = [
      { threadId: 't1', noteId: 'a', addedAt: '2026-01-01T00:00:00.000Z' },
      { threadId: 't1', noteId: 'b', addedAt: '2026-01-02T00:00:00.000Z' },
      { threadId: 't2', noteId: 'a', addedAt: '2026-01-03T00:00:00.000Z' },
      { threadId: 't2', noteId: 'c', addedAt: '2026-01-03T00:00:00.000Z' },
    ]

    const result = normalizeStacks(notes, threads, memberships)

    expect(result.threads.map(thread => thread.id)).toEqual(['t1'])
    expect(result.memberships.map(item => [item.threadId, item.noteId])).toEqual([
      ['t1', 'a'],
      ['t1', 'b'],
    ])
  })

  it('drops memberships that point at missing notes or threads', () => {
    const notes = [note('a', '2026-01-01T00:00:00.000Z')]
    const threads: ScrapThread[] = [{ id: 't1', createdAt: '2026-01-01T00:00:00.000Z' }]
    const memberships: ScrapMembership[] = [
      { threadId: 't1', noteId: 'a', addedAt: '2026-01-01T00:00:00.000Z' },
      { threadId: 't1', noteId: 'ghost', addedAt: '2026-01-01T00:00:00.000Z' },
      { threadId: 't9', noteId: 'a', addedAt: '2026-01-01T00:00:00.000Z' },
    ]

    const result = normalizeStacks(notes, threads, memberships)

    expect(result.threads).toEqual([])
    expect(result.memberships).toEqual([])
  })

  it('skips self edges, non-member edges and edges that close a cycle', () => {
    const notes = [
      note('a', '2026-01-01T00:00:00.000Z'),
      note('b', '2026-01-02T00:00:00.000Z'),
      note('c', '2026-01-03T00:00:00.000Z'),
    ]
    const threads: ScrapThread[] = [
      {
        id: 't1',
        createdAt: '2026-01-01T00:00:00.000Z',
        edges: [
          { from: 'a', to: 'a' },
          { from: 'a', to: 'ghost' },
          { from: 'a', to: 'c' },
          { from: 'c', to: 'a' },
          { from: 'a', to: 'b' },
        ],
      },
    ]
    const memberships: ScrapMembership[] = notes.map(item => ({
      threadId: 't1',
      noteId: item.id,
      addedAt: item.createdAt,
    }))

    const result = normalizeStacks(notes, threads, memberships)

    expect(result.threads[0]?.edges).toEqual([
      { from: 'a', to: 'c' },
      { from: 'a', to: 'b' },
    ])
  })
})

describe('buildStacks', () => {
  it('returns stacks sorted by written time and skips single-member threads', () => {
    const data = {
      notes: [
        note('a', '2026-01-02T00:00:00.000Z'),
        note('b', '2026-01-01T00:00:00.000Z'),
        note('c', '2026-01-03T00:00:00.000Z'),
      ],
      threads: [
        {
          id: 't1',
          createdAt: '2026-01-01T00:00:00.000Z',
          edges: [{ from: 'b', to: 'a' }],
        },
        { id: 't2', createdAt: '2026-01-03T00:00:00.000Z' },
      ],
      memberships: [
        { threadId: 't1', noteId: 'a', addedAt: '2026-01-02T00:00:00.000Z' },
        { threadId: 't1', noteId: 'b', addedAt: '2026-01-01T00:00:00.000Z' },
        { threadId: 't2', noteId: 'c', addedAt: '2026-01-03T00:00:00.000Z' },
      ],
    }

    expect(buildStacks(data)).toEqual([
      {
        id: 't1',
        createdAt: '2026-01-01T00:00:00.000Z',
        noteIds: ['b', 'a'],
        edges: [{ from: 'b', to: 'a' }],
      },
    ])
  })
})
