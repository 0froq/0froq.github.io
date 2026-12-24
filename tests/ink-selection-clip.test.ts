import { describe, expect, it } from 'vitest'
import { clipRectsTo } from '../app/utils/inkCursor'

const box = { left: 0, top: 0, right: 100, bottom: 100 }

describe('clipRectsTo', () => {
  it('trims a rect that partially overlaps the box', () => {
    expect(clipRectsTo([{ left: -20, top: 10, right: 120, bottom: 60 }], box)).toEqual([
      { left: 0, top: 10, right: 100, bottom: 60 },
    ])
  })

  it('drops a rect that is fully outside the box', () => {
    expect(clipRectsTo([{ left: -40, top: 10, right: -2, bottom: 60 }], box)).toEqual([])
    expect(clipRectsTo([{ left: 10, top: 101, right: 60, bottom: 140 }], box)).toEqual([])
  })

  it('leaves a rect that is fully inside the box unchanged', () => {
    expect(clipRectsTo([{ left: 10, top: 20, right: 80, bottom: 90 }], box)).toEqual([
      { left: 10, top: 20, right: 80, bottom: 90 },
    ])
  })

  it('drops a rect that leaves only a sliver of 1px or less', () => {
    expect(clipRectsTo([{ left: -40, top: 10, right: 1, bottom: 60 }], box)).toEqual([])
    expect(clipRectsTo([{ left: 10, top: -40, right: 60, bottom: 1 }], box)).toEqual([])
  })
})
