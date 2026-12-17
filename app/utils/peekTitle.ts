/** Glyphs set a full em wide: CJK, kana, hangul, and the fullwidth forms. */
const WIDE =
  /[\u1100-\u115F\u2E80-\u303E\u3041-\u33FF\u3400-\u4DBF\u4E00-\u9FFF\uA000-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE6F\uFF00-\uFF60\uFFE0-\uFFE6]/

/** Width of a title in Latin-letter units: a wide glyph counts for two. */
export function titleUnits(title: string): number {
  let units = 0
  for (const glyph of title) units += WIDE.test(glyph) ? 2 : 1
  return units
}

/** Units one line of the peek card's title holds at its large size, by card width. A letter of
 * the serif at 30px runs about 12 to 13px, and the text box is 216px on the 16rem card and
 * 344px in the dialog, so these sit a little under what fits. */
const ONE_LINE = 14
const ONE_LINE_DIALOG = 22

/**
 * Whether a title very likely sets on one line at the large size. The card gives a title that
 * will wrap a smaller size so its summary still has room. A wrong guess only costs the summary
 * (it hides when no line is left), never the title.
 */
export function titleFitsOneLine(title: string, dialog = false): boolean {
  return titleUnits(title.trim()) <= (dialog ? ONE_LINE_DIALOG : ONE_LINE)
}
