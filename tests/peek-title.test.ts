import { describe, expect, it } from 'vitest'
import { titleFitsOneLine, titleUnits } from '../app/utils/peekTitle'

describe('titleUnits', () => {
  it('counts a Latin letter as one and a wide glyph as two', () => {
    expect(titleUnits('abc')).toBe(3)
    expect(titleUnits('细雨')).toBe(4)
    expect(titleUnits('Hola 你好')).toBe(9)
  })

  it('treats kana, hangul and fullwidth punctuation as wide', () => {
    expect(titleUnits('こんにちは')).toBe(10)
    expect(titleUnits('안녕')).toBe(4)
    expect(titleUnits('！')).toBe(2)
  })

  it('counts an astral glyph once', () => {
    expect(titleUnits('a😀')).toBe(2)
  })
})

describe('titleFitsOneLine', () => {
  it('keeps a date, which is every manuscript title, on one line', () => {
    expect(titleFitsOneLine('261107')).toBe(true)
  })

  it('keeps a short essay title on one line', () => {
    expect(titleFitsOneLine('in-the-trunk')).toBe(true)
    expect(titleFitsOneLine('Sunday dream')).toBe(true)
  })

  it('sends a long Latin title to two lines', () => {
    expect(titleFitsOneLine('Against the grain of days')).toBe(false)
  })

  it('sets seven wide glyphs on one line and eight on two', () => {
    expect(titleFitsOneLine('透明溞不是老鼠')).toBe(true)
    expect(titleFitsOneLine('透明溞不是老鼠吗')).toBe(false)
  })

  it('gives the dialog, a wider card, a longer line', () => {
    expect(titleFitsOneLine('Against the grain of days')).toBe(false)
    expect(titleFitsOneLine('Against the grain of days', true)).toBe(false)
    expect(titleFitsOneLine('Against the grain', true)).toBe(true)
    expect(titleFitsOneLine('Against the grain')).toBe(false)
  })

  it('ignores the whitespace around a title', () => {
    expect(titleFitsOneLine('  261107  ')).toBe(true)
  })
})
