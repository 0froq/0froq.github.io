/**
 * Opening prose of a markdown body, one string per paragraph: the intro a share card draws
 * when a page has no title worth showing.
 *
 * The card needs this as text, not markdown, so MDC components, links, comments and emphasis
 * are reduced to their words. Paragraphs stay separate, because one wall of sentences reads
 * worse on a card than the page's own line breaks.
 */
export function introParagraphs(body: string, maxChars = 300, stopAfter?: string): string[] {
  const paragraphs = body
    // The parse hook still sees the YAML block.
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    // Comments carry no prose.
    .replace(/<!--[\s\S]*?-->/g, '')
    .split(/\n\s*\n/)
    .map(cleanParagraph)
    .filter(Boolean)

  const kept: string[] = []
  let total = 0
  for (const paragraph of paragraphs) {
    if (kept.length && total + paragraph.length > maxChars) break
    const text = paragraph.length > maxChars ? cut(paragraph, maxChars) : paragraph
    kept.push(text)
    total += text.length
    // A page can name its own last paragraph, so the card follows the writing instead of
    // guessing at a character budget.
    if (stopAfter && paragraph.includes(stopAfter)) break
  }
  return kept
}

function cleanParagraph(text: string): string {
  return (
    text
      .replace(/::[\w-]+(?:[^\n]*)/g, ' ')
      // `:name{attrs}[text]` keeps `text`; `:name{attrs}` alone disappears.
      .replace(
        /:[\w-]+(?:[^\s[{]*)\{[^{}]*\}(?:\[([^\]]*)\])?/g,
        (_, inner: string | undefined) => inner ?? ' ',
      )
      // Link text, then the attribute suffix markdown allows after it.
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]*)\]\{[^{}]*\}/g, '$1')
      .replace(/\{[^{}]*\}/g, ' ')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[*_`]/g, '')
      .replace(/^[ \t]*(?:[#>+-]\s+|\d+\.\s+)/gm, '')
      .replace(/\s+/g, ' ')
      // Stripping a link's attribute suffix can leave a space before its punctuation.
      .replace(/\s+([,.;:!?])/g, '$1')
      .trim()
  )
}

/** Cut at a sentence end near the budget; fall back to a word boundary with an ellipsis. */
function cut(text: string, maxChars: number): string {
  const window = text.slice(0, maxChars)
  const end = Math.max(window.lastIndexOf('. '), window.lastIndexOf('! '), window.lastIndexOf('? '))
  if (end > maxChars * 0.4) return window.slice(0, end + 1)
  const space = window.lastIndexOf(' ')
  return `${window.slice(0, space > 0 ? space : maxChars).trimEnd()}…`
}
