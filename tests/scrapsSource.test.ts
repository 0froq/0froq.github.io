import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vite-plus/test'
import { loadScraps } from '../app/utils/loadScraps'
import { buildStacks } from '../app/utils/scrapsModel'
import {
  buildScrapsData,
  parseScrapsMarkdown,
  parseScrapsToml,
  toScrapList,
} from '../app/utils/scrapsSource'

const MARKDOWN = `# scraps

ignored intro

## 2026-10-12 {#right-click}

do you know that you can right-click to give a reaction?

> More about it.

## contact {#contact pinned}

Feel free to [contact](/contact) me out of nowhere.
`

describe('parseScrapsMarkdown', () => {
  it('reads dated and undated scraps with detail, pinned and links', () => {
    expect(parseScrapsMarkdown(MARKDOWN)).toEqual([
      {
        id: 'right-click',
        text: 'do you know that you can right-click to give a reaction?',
        detail: 'More about it.',
        date: '2026-10-12',
        to: [],
      },
      {
        id: 'contact',
        text: 'Feel free to [contact](/contact) me out of nowhere.',
        pinned: true,
        to: [],
      },
    ])
  })

  it('reads multiple to targets, a heading label and a date with time', () => {
    const source = `## 2026-10-12 21:30 · later {#b to="a c" pinned}

B

## 2026-10-11 {#a}

A

## 2026-10-10 {#c to=a}

C
`

    const records = parseScrapsMarkdown(source)

    expect(records.map(record => [record.id, record.date, record.pinned, record.to])).toEqual([
      ['b', '2026-10-12 21:30', true, ['a', 'c']],
      ['a', '2026-10-11', undefined, []],
      ['c', '2026-10-10', undefined, ['a']],
    ])
  })

  it('keeps multi-line text and strips the quote marker from detail lines', () => {
    const source = `## {#note}

first line
second line

> detail one
> detail two
`

    expect(parseScrapsMarkdown(source)).toEqual([
      {
        id: 'note',
        text: 'first line\nsecond line',
        detail: 'detail one\ndetail two',
        to: [],
      },
    ])
  })

  it('rejects missing or invalid ids, dates, attributes and text', () => {
    expect(() => parseScrapsMarkdown('## no id\ntext')).toThrow(/id/i)
    expect(() => parseScrapsMarkdown('## {#Bad}\ntext')).toThrow(/id/i)
    expect(() => parseScrapsMarkdown('## {#a}\ntext\n## {#a}\nmore')).toThrow(/duplicate/i)
    expect(() => parseScrapsMarkdown('## 2026-13-01 {#a}\ntext')).toThrow(/date/i)
    expect(() => parseScrapsMarkdown('## {#a foo}\ntext')).toThrow(/attribute/i)
    expect(() => parseScrapsMarkdown('## {#a to=Bad}\ntext')).toThrow(/link/i)
    expect(() => parseScrapsMarkdown('## {#a}')).toThrow(/text/i)
  })
})

describe('parseScrapsToml', () => {
  it('reads the same human fields as Markdown, including to', () => {
    const source = `[[scraps]]
id = "a"
text = "first"
date = "2026-10-11"

[[scraps]]
id = "b"
text = "second"
date = "2026-10-12 21:30"
detail = "more"
pinned = true
to = ["a"]

[[scraps]]
id = "c"
text = "third"
to = "a"
`

    expect(parseScrapsToml(source)).toEqual([
      { id: 'a', text: 'first', date: '2026-10-11', to: [] },
      {
        id: 'b',
        text: 'second',
        detail: 'more',
        date: '2026-10-12 21:30',
        to: ['a'],
        pinned: true,
      },
      { id: 'c', text: 'third', to: ['a'] },
    ])
  })

  it('rejects rows without an id or text', () => {
    expect(() => parseScrapsToml('[[scraps]]\ntext = "hi"')).toThrow(/id/i)
    expect(() => parseScrapsToml('[[scraps]]\nid = "a"')).toThrow(/text/i)
  })
})

describe('buildScrapsData', () => {
  it('turns to links into one thread with memberships, edges and a stack', () => {
    const data = buildScrapsData([
      { id: 'a', text: 'A', date: '2026-10-11', to: [] },
      { id: 'b', text: 'B', date: '2026-10-12', to: ['a'] },
      { id: 'c', text: 'C', date: '2026-10-13', to: ['b'] },
      { id: 'd', text: 'D', date: '2026-10-14', to: [] },
    ])

    expect(data.notes.map(note => [note.id, note.createdAt])).toEqual([
      ['a', '2026-10-11T00:00:00.000Z'],
      ['b', '2026-10-12T00:00:00.000Z'],
      ['c', '2026-10-13T00:00:00.000Z'],
      ['d', '2026-10-14T00:00:00.000Z'],
    ])
    expect(data.threads).toEqual([
      {
        id: 'thread-a',
        createdAt: '2026-10-11T00:00:00.000Z',
        edges: [
          { from: 'b', to: 'a' },
          { from: 'c', to: 'b' },
        ],
      },
    ])
    expect(data.memberships).toEqual([
      { threadId: 'thread-a', noteId: 'a', addedAt: '2026-10-11T00:00:00.000Z' },
      { threadId: 'thread-a', noteId: 'b', addedAt: '2026-10-12T00:00:00.000Z' },
      { threadId: 'thread-a', noteId: 'c', addedAt: '2026-10-13T00:00:00.000Z' },
    ])
    expect(buildStacks(data)).toEqual([
      {
        id: 'thread-a',
        createdAt: '2026-10-11T00:00:00.000Z',
        noteIds: ['a', 'b', 'c'],
        edges: [
          { from: 'b', to: 'a' },
          { from: 'c', to: 'b' },
        ],
      },
    ])
  })

  it('merges linked groups and names the thread after its earliest member', () => {
    const data = buildScrapsData([
      { id: 'a', text: 'A', date: '2026-10-05', to: [] },
      { id: 'b', text: 'B', date: '2026-10-04', to: ['a'] },
      { id: 'c', text: 'C', date: '2026-10-06', to: ['b'] },
    ])

    expect(data.threads.map(thread => thread.id)).toEqual(['thread-b'])
    expect(data.threads[0]?.createdAt).toBe('2026-10-04T00:00:00.000Z')
    expect(buildStacks(data)[0]?.noteIds).toEqual(['b', 'a', 'c'])
  })

  it('sorts undated scraps first with an empty written time', () => {
    const data = buildScrapsData([
      { id: 'contact', text: 'Contact.', to: [] },
      { id: 'dated', text: 'Dated.', date: '2026-10-12', to: ['contact'] },
    ])

    expect(data.notes.map(note => note.createdAt)).toEqual(['', '2026-10-12T00:00:00.000Z'])
    expect(data.threads[0]).toMatchObject({ id: 'thread-contact', createdAt: '' })
    expect(buildStacks(data)[0]?.noteIds).toEqual(['contact', 'dated'])
  })

  it('keeps an undated scrap loose and gives pinned/detail notes no threads', () => {
    const data = buildScrapsData([{ id: 'a', text: 'A', detail: 'more', pinned: true, to: [] }])

    expect(data.threads).toEqual([])
    expect(data.memberships).toEqual([])
    expect(data.notes[0]).toEqual({
      id: 'a',
      content: 'A',
      createdAt: '',
      detail: 'more',
      pinned: true,
    })
  })

  it('rejects duplicate ids, unknown targets and self links', () => {
    expect(() =>
      buildScrapsData([
        { id: 'a', text: 'A', to: [] },
        { id: 'a', text: 'B', to: [] },
      ]),
    ).toThrow(/duplicate/i)
    expect(() => buildScrapsData([{ id: 'a', text: 'A', to: ['missing'] }])).toThrow(/missing/)
    expect(() => buildScrapsData([{ id: 'a', text: 'A', to: ['a'] }])).toThrow(/itself/)
  })
})

describe('toScrapList', () => {
  it('projects normalized notes into pinned-first scraps', () => {
    const data = buildScrapsData([
      { id: 'loose', text: 'Loose.', date: '2026-10-12', to: [] },
      { id: 'pin', text: 'Pinned.', pinned: true, detail: 'More.', to: [] },
    ])

    expect(toScrapList(data)).toEqual([
      { id: 'pin', text: 'Pinned.', detail: 'More.', pinned: true },
      { id: 'loose', text: 'Loose.', date: '2026-10-12' },
    ])
  })
})

describe('docs/scraps.md', () => {
  it('keeps the five existing scraps with their ids and dates', () => {
    const source = readFileSync(new URL('../docs/scraps.md', import.meta.url), 'utf8')
    const records = parseScrapsMarkdown(source)
    const byId = new Map(records.map(record => [record.id, record]))

    expect(byId.get('contact')).toEqual({
      id: 'contact',
      text: 'Feel free to [contact](/contact) me out of nowhere.',
      pinned: true,
      to: [],
    })
    expect(byId.get('stack')).toEqual({
      id: 'stack',
      text: 'languages, frameworks, workflows, software and hardware, etc. See the [stack](/stack).',
      pinned: true,
      to: [],
    })
    expect(byId.get('hyalina')).toEqual({
      id: 'hyalina',
      text: '[透明溞不是老鼠](/essays/d-hyalina-is-not-rat)',
      detail: 'A Chinese prose from 2024. Take a look if you can read Chinese.',
      date: '2024-08-04',
      pinned: true,
      to: [],
    })
    expect(byId.get('building-this-site')).toEqual({
      id: 'building-this-site',
      text: "no clue why i'm so into refactoring everything",
      detail: 'BT how do you know you can unfold and see this?',
      date: '2026-08-25',
      to: [],
    })
    expect(byId.get('right-click')).toEqual({
      id: 'right-click',
      text: 'do you know that you can right-click to give a reaction?',
      date: '2026-10-12',
      to: [],
    })

    const scraps = loadScraps()
    const scrapById = new Map(scraps.map(scrap => [scrap.id, scrap]))
    expect(scrapById.get('contact')).toEqual({
      id: 'contact',
      text: 'Feel free to [contact](/contact) me out of nowhere.',
      pinned: true,
    })
    expect(scrapById.get('hyalina')).toEqual({
      id: 'hyalina',
      text: '[透明溞不是老鼠](/essays/d-hyalina-is-not-rat)',
      detail: 'A Chinese prose from 2024. Take a look if you can read Chinese.',
      date: '2024-08-04',
      pinned: true,
    })
    expect(scrapById.get('right-click')).toEqual({
      id: 'right-click',
      text: 'do you know that you can right-click to give a reaction?',
      date: '2026-10-12',
    })
    expect(scraps.slice(0, 3).map(scrap => scrap.id)).toEqual(['contact', 'stack', 'hyalina'])
  })
})
