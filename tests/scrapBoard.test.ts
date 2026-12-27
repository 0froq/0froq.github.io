import { describe, expect, it } from 'vite-plus/test'
import {
  buildScrapThreadSegment,
  layoutScrapBoard,
  orderScrapsForBoard,
  projectionCurve,
  resistScrapVerticalDrag,
  scrapCardSeed,
  scrapTimelineBounds,
  settleScrapVerticalPosition,
} from '../app/utils/scrapBoard'
import { buildStacks } from '../app/utils/scrapsModel'
import { buildScrapsData } from '../app/utils/scrapsSource'

const WIDE = 960

function card(id: string, createdAt: string | undefined, height = 96, pinned = false) {
  return { id, createdAt, height, pinned }
}

describe('orderScrapsForBoard', () => {
  it('keeps pinned scraps first and sorts the rest newest first', () => {
    const ordered = orderScrapsForBoard([
      { id: 'old', createdAt: '2024-08-04T00:00:00.000Z' },
      { id: 'pin', createdAt: '2024-08-04T00:00:00.000Z', pinned: true },
      { id: 'new', createdAt: '2026-10-12T00:00:00.000Z' },
      { id: 'mid', createdAt: '2026-08-25T00:00:00.000Z' },
    ])

    expect(ordered.map(item => item.id)).toEqual(['pin', 'new', 'mid', 'old'])
  })
})

describe('scrapCardSeed', () => {
  it('returns a stable width in range and a slight rotation', () => {
    const seed = scrapCardSeed('contact')

    expect(scrapCardSeed('contact')).toEqual(seed)
    expect(seed.width).toBeGreaterThanOrEqual(208)
    expect(seed.width).toBeLessThanOrEqual(240)
    expect(seed.rotation).toBeGreaterThanOrEqual(-0.03)
    expect(seed.rotation).toBeLessThanOrEqual(0.03)
  })
})

describe('layoutScrapBoard', () => {
  it('splits pinned cards from a timeline with ticks, dots and heights', () => {
    const layout = layoutScrapBoard({
      cards: [
        card('pin', undefined, 88, true),
        card('site', '2026-08-25T00:00:00.000Z', 96),
        card('click', '2026-10-12T00:00:00.000Z', 92),
      ],
      stacks: [],
      canvasWidth: WIDE,
    })

    expect(layout.order).toEqual(['pin', 'click', 'site'])
    expect(layout.placements.pin?.y).toBe(0)
    expect(layout.placements.pin?.x).toBeGreaterThan(50)
    expect(layout.pinnedHeight).toBeGreaterThanOrEqual(88)
    expect(layout.timelineHeight).toBeGreaterThan(layout.placements.site?.y ?? 0)
    expect(layout.placements.click?.y).toBeGreaterThanOrEqual(0)
    expect(layout.placements.site?.y).toBeGreaterThan(layout.placements.click?.y ?? 0)
    expect(layout.axis.path.startsWith('M')).toBe(true)
    expect(layout.axis.ticks.map(tick => tick.label)).toEqual(['10·12', '08·25'])
    expect(layout.axis.dots.map(dot => dot.noteId)).toEqual(['click', 'site'])
    expect(layout.lanes).toEqual([])
    expect(layout.pinnedThreads).toEqual([])
    expect(layout.timelineThreads).toEqual([])
  })

  it('spaces timeline cards by written time and keeps one tick per day', () => {
    const layout = layoutScrapBoard({
      cards: [
        card('a', '2026-10-12T08:00:00.000Z', 90),
        card('b', '2026-10-12T20:00:00.000Z', 90),
        card('c', '2026-10-11T00:00:00.000Z', 90),
      ],
      stacks: [],
      canvasWidth: WIDE,
    })

    expect(layout.order).toEqual(['b', 'a', 'c'])
    expect(layout.axis.ticks.map(tick => tick.label)).toEqual(['10·12', '10·11'])
    const first = layout.placements.b
    const second = layout.placements.a
    const third = layout.placements.c
    expect(first && second && third).toBeTruthy()
    if (!first || !second || !third) return
    const stepOne = second.slotY - first.slotY
    const stepTwo = third.slotY - second.slotY
    expect(stepOne).toBeGreaterThanOrEqual(80)
    expect(stepOne).toBeLessThanOrEqual(220)
    expect(stepTwo).toBeGreaterThanOrEqual(80)
    expect(stepTwo).toBeLessThanOrEqual(220)
  })

  it('moves stacked cards to a lane and draws strings between their eyelets', () => {
    const layout = layoutScrapBoard({
      cards: [
        card('a', '2026-10-12T00:00:00.000Z', 100),
        card('b', '2026-08-25T00:00:00.000Z', 100),
      ],
      stacks: [
        {
          id: 'thread-a',
          createdAt: '2026-08-25T00:00:00.000Z',
          noteIds: ['b', 'a'],
          edges: [{ from: 'a', to: 'b' }],
        },
      ],
      canvasWidth: WIDE,
    })

    expect(layout.axis.dots).toEqual([])
    expect(layout.lanes).toHaveLength(1)
    const lane = layout.lanes[0]
    expect(lane?.id).toBe('thread-a')
    expect(lane?.dots.map(dot => dot.noteId)).toEqual(['a', 'b'])
    expect(lane?.path.startsWith('M')).toBe(true)
    expect(layout.timelineThreads).toHaveLength(1)
    const thread = layout.timelineThreads[0]
    expect(thread).toMatchObject({
      key: 'thread-a:a:b',
      stackId: 'thread-a',
      fromId: 'a',
      toId: 'b',
    })
    const from = layout.placements.a
    const to = layout.placements.b
    expect(from && to).toBeTruthy()
    if (!from || !to || !thread) return
    const round = (value: number) => Math.round(value * 10) / 10
    expect(thread.d.startsWith(`M ${round(from.x + from.width / 2)} ${round(from.y)}`)).toBe(true)
    expect(thread.d.endsWith(`${round(to.x + to.width / 2)} ${round(to.y)}`)).toBe(true)
  })

  it('keeps pinned and timeline threads in their own sections', () => {
    const layout = layoutScrapBoard({
      cards: [
        card('p1', '2026-01-01T00:00:00.000Z', 80, true),
        card('p2', '2026-01-02T00:00:00.000Z', 80, true),
        card('a', '2026-10-12T00:00:00.000Z', 90),
        card('b', '2026-08-25T00:00:00.000Z', 90),
        card('c', '2026-06-01T00:00:00.000Z', 90),
      ],
      stacks: [
        {
          id: 'thread-p',
          createdAt: '2026-01-01T00:00:00.000Z',
          noteIds: ['p1', 'p2'],
          edges: [{ from: 'p1', to: 'p2' }],
        },
        {
          id: 'thread-a',
          createdAt: '2026-06-01T00:00:00.000Z',
          noteIds: ['a', 'b'],
          edges: [{ from: 'a', to: 'b' }],
        },
        {
          id: 'thread-cross',
          createdAt: '2026-06-01T00:00:00.000Z',
          noteIds: ['p1', 'c', 'a'],
          edges: [
            { from: 'p1', to: 'c' },
            { from: 'a', to: 'c' },
          ],
        },
      ],
      canvasWidth: WIDE,
    })

    expect(layout.pinnedThreads.map(thread => thread.key)).toEqual(['thread-p:p1:p2'])
    expect(layout.timelineThreads.map(thread => thread.key)).toEqual([
      'thread-a:a:b',
      'thread-cross:a:c',
    ])
  })

  it('lays out a linked graph with close and far dates', () => {
    const data = buildScrapsData([
      { id: 'root', text: 'Root', date: '2024-01-01', to: [] },
      { id: 'a', text: 'A', date: '2026-12-24 09:00', to: ['root'] },
      { id: 'b', text: 'B', date: '2026-12-24 09:05', to: ['root'] },
      { id: 'join', text: 'Join', date: '2026-12-24 09:06', to: ['a', 'b'] },
      { id: 'far', text: 'Far', date: '2026-12-25', to: ['root'] },
      { id: 'loose', text: 'Loose', date: '2025-06-01', to: [] },
    ])
    const layout = layoutScrapBoard({
      cards: data.notes.map(note => ({
        id: note.id,
        height: 90,
        createdAt: note.createdAt,
      })),
      stacks: buildStacks(data),
      canvasWidth: WIDE,
    })

    expect(layout.order[0]).toBe('far')
    expect(layout.order.at(-1)).toBe('root')
    expect(layout.lanes).toHaveLength(1)
    expect(layout.lanes[0]?.dots).toHaveLength(5)
    expect(layout.timelineThreads).toHaveLength(4)
    const far = layout.placements.far
    const recent = layout.placements.a
    expect(far && recent).toBeTruthy()
    if (!far || !recent) return
    expect(far.slotY).toBeLessThan(recent.slotY)
    expect(recent.slotY - layout.placements.b!.slotY).toBeLessThanOrEqual(80)
  })

  it('fits narrow canvases inside the board without axis labels', () => {
    const layout = layoutScrapBoard({
      cards: [card('a', '2026-10-12T00:00:00.000Z', 90), card('b', '2026-10-11T00:00:00.000Z', 90)],
      stacks: [],
      canvasWidth: 320,
    })

    expect(layout.axis.wide).toBe(false)
    expect(layout.axis.path.startsWith('M')).toBe(true)
    for (const placement of Object.values(layout.placements)) {
      expect(placement.x).toBeGreaterThanOrEqual(0)
      expect(placement.x + placement.width).toBeLessThanOrEqual(320)
    }
  })

  it('wraps pinned cards into rows on a narrow canvas', () => {
    const layout = layoutScrapBoard({
      cards: [
        card('p1', undefined, 80, true),
        card('p2', undefined, 80, true),
        card('p3', undefined, 80, true),
      ],
      stacks: [],
      canvasWidth: 360,
    })

    const p1 = layout.placements.p1
    const p2 = layout.placements.p2
    const p3 = layout.placements.p3
    expect(p1 && p2 && p3).toBeTruthy()
    if (!p1 || !p2 || !p3) return
    expect(p2.y).toBeGreaterThan(p1.y)
    expect(layout.pinnedHeight).toBeGreaterThanOrEqual(p3.y + 80)
    expect(layout.timelineHeight).toBe(0)
  })

  it('aligns thread members on one column and keeps threads apart', () => {
    const layout = layoutScrapBoard({
      cards: [
        card('a', '2026-01-01T00:00:00.000Z', 90),
        card('b', '2026-06-01T00:00:00.000Z', 90),
        card('c', '2026-02-01T00:00:00.000Z', 90),
        card('d', '2026-07-01T00:00:00.000Z', 90),
        card('loose', '2026-03-01T00:00:00.000Z', 90),
      ],
      stacks: [
        {
          id: 'thread-a',
          createdAt: '2026-01-01T00:00:00.000Z',
          noteIds: ['a', 'b'],
          edges: [{ from: 'b', to: 'a' }],
        },
        {
          id: 'thread-c',
          createdAt: '2026-02-01T00:00:00.000Z',
          noteIds: ['c', 'd'],
          edges: [{ from: 'd', to: 'c' }],
        },
      ],
      canvasWidth: WIDE,
    })

    const center = (id: string): number => {
      const placement = layout.placements[id]
      if (!placement) throw new Error(`missing placement ${id}`)
      return placement.x + placement.width / 2
    }
    const driftAB = Math.abs(center('a') - center('b'))
    const driftCD = Math.abs(center('c') - center('d'))
    expect(driftAB).toBeGreaterThan(0)
    expect(driftAB).toBeLessThan(17)
    expect(driftCD).toBeGreaterThan(0)
    expect(driftCD).toBeLessThan(17)
    expect(Math.abs(center('a') - center('c'))).toBeGreaterThan(100)
    const loose = layout.placements.loose
    expect(loose).toBeTruthy()
    if (!loose) return
    const looseLeft = loose.x
    const looseRight = loose.x + loose.width
    for (const lineX of [center('a'), center('b'), center('c'), center('d')]) {
      expect(lineX > looseLeft && lineX < looseRight).toBe(false)
    }
    let maxSlant = 0
    for (const thread of layout.timelineThreads) {
      const coords = [...thread.d.matchAll(/-?\d+(?:\.\d+)?/g)].map(match => Number(match[0]))
      const firstX = coords[0] ?? 0
      const lastX = coords[coords.length - 2] ?? 0
      const slant = Math.abs(firstX - lastX)
      maxSlant = Math.max(maxSlant, slant)
      expect(slant).toBeLessThan(17)
    }
    expect(maxSlant).toBeGreaterThan(0.1)
  })

  it('keeps same-time cards from overlapping', () => {
    const cards = ['a', 'b', 'c'].map(id => card(id, '2026-10-12T00:00:00.000Z', 90))
    const layout = layoutScrapBoard({ cards, stacks: [], canvasWidth: 640 })
    const rects = cards.map(item => {
      const placement = layout.placements[item.id]
      if (!placement) throw new Error(`missing placement ${item.id}`)
      return {
        x1: placement.x,
        y1: placement.y,
        x2: placement.x + placement.width,
        y2: placement.y + placement.height,
      }
    })

    for (let first = 0; first < rects.length; first += 1) {
      for (let second = first + 1; second < rects.length; second += 1) {
        const a = rects[first]
        const b = rects[second]
        if (!a || !b) continue
        const overlapsX = a.x1 < b.x2 && b.x1 < a.x2
        const overlapsY = a.y1 < b.y2 && b.y1 < a.y2
        expect(overlapsX && overlapsY).toBe(false)
      }
    }
  })

  it('places anchored cards at their saved position near the time slot', () => {
    const cards = [
      card('a', '2026-10-12T00:00:00.000Z', 90),
      card('b', '2026-10-12T00:00:00.000Z', 90),
    ]
    const layout = layoutScrapBoard({
      cards,
      stacks: [],
      canvasWidth: 960,
      anchors: { a: { x: 500, y: 50 } },
    })

    const a = layout.placements.a
    const b = layout.placements.b
    expect(a?.x).toBe(500)
    expect(a?.y).toBe(50)
    expect(a && b).toBeTruthy()
    if (!a || !b) return
    const overlapsX = a.x < b.x + b.width && b.x < a.x + a.width
    const overlapsY = a.y < b.y + b.height && b.y < a.y + a.height
    expect(overlapsX && overlapsY).toBe(false)
  })

  it('clamps anchors into the canvas and the slot range', () => {
    const layout = layoutScrapBoard({
      cards: [card('a', '2026-10-12T00:00:00.000Z', 90), card('b', '2026-08-25T00:00:00.000Z', 90)],
      stacks: [],
      canvasWidth: 960,
      anchors: { a: { x: -500, y: 5000 } },
    })

    const a = layout.placements.a
    expect(a).toBeTruthy()
    if (!a) return
    expect(a.x).toBe(106)
    expect(a.y).toBe(60)
  })
})

describe('scrap drag helpers', () => {
  it('projects a curve from the axis point to the card edge', () => {
    expect(projectionCurve(10, 20, 120, 80)).toBe('M 10 20 C 59.5 20, 70.5 80, 120 80')
  })

  it('draws a straight line for close eyelets and a sagging curve for far ones', () => {
    expect(buildScrapThreadSegment({ x: 10, y: 20 }, { x: 60, y: 70 })).toBe('M 10 20 L 60 70')
    const far = buildScrapThreadSegment({ x: 10, y: 20 }, { x: 10, y: 400 })
    expect(far.startsWith('M 10 20 C 10 210, 10 210, 10 400')).toBe(true)
  })

  it('bounds cards between the axis gutter and the right edge', () => {
    expect(scrapTimelineBounds(960, 240)).toEqual({ left: 106, right: 708 })
    expect(scrapTimelineBounds(320, 240)).toEqual({ left: 36, right: 72 })
  })

  it('resists vertical drag past the slot range and settles back', () => {
    expect(resistScrapVerticalDrag(100, 100, 10)).toEqual({ y: 110, resisted: 0 })
    const beyond = resistScrapVerticalDrag(100, 100, 200)
    expect(beyond.y).toBeGreaterThan(124)
    expect(beyond.y).toBeLessThan(300)
    expect(beyond.resisted).toBeGreaterThan(0)
    expect(beyond.resisted).toBeLessThan(1)
    expect(settleScrapVerticalPosition(beyond.y, 100)).toBe(124)
    expect(settleScrapVerticalPosition(50, 100)).toBe(76)
  })
})
