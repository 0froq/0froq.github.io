import { describe, expect, it } from 'vitest'
import { introParagraphs } from '../app/utils/introText'

describe('introParagraphs', () => {
  it('drops the frontmatter the parse hook still sees', () => {
    expect(introParagraphs('---\nhome: true\nlocale: en\n---\n\nHola! I am froQ.')).toEqual([
      'Hola! I am froQ.',
    ])
  })

  it('keeps one string per paragraph, in order', () => {
    expect(introParagraphs('One.\n\nTwo two.\n\nThree three three.')).toEqual([
      'One.',
      'Two two.',
      'Three three three.',
    ])
  })

  it('keeps the text of MDC components and links, and drops their attributes', () => {
    const body = [
      'Hola! I am :ink-gloss{note="frog (maybe)"}[froQ].',
      'Sponsor me with your :doodle-like{doodle="heart" draw boil}[love].',
      '<!-- hidden -->',
    ].join('\n\n')
    expect(introParagraphs(body)).toEqual(['Hola! I am froQ.', 'Sponsor me with your love.'])
  })

  it('leaves no stray spaces where a `.font-mono` link loses its attribute suffix', () => {
    const body =
      'Core team of [void](https://github.com/voidzero-dev/void){.font-mono}, maintaining [:icon-link{to="https://github.com/x18n-dev/x18n" icon="x18n"}[x18n]]{.font-mono} and [ghfs](https://github.com/antfu/ghfs){.font-mono}.'
    expect(introParagraphs(body)).toEqual(['Core team of void, maintaining x18n and ghfs.'])
  })

  it('keeps Han and CJK punctuation intact', () => {
    const body = '一次没有事故、没有回滚、diff 极短的上线复盘。我们承诺周五前交付点什么。'
    expect(introParagraphs(body)).toEqual([body])
  })

  it('stops before a paragraph would overrun the budget', () => {
    const body = 'Aaaa aaaa aaaa.\n\nBbbb bbbb bbbb.\n\nCccc cccc cccc.'
    expect(introParagraphs(body, 40)).toEqual(['Aaaa aaaa aaaa.', 'Bbbb bbbb bbbb.'])
  })

  it('stops after the paragraph that names the end, whatever the budget allows', () => {
    const body = 'One.\n\nTwo core.\n\nThree three.'
    expect(introParagraphs(body, 500, 'core')).toEqual(['One.', 'Two core.'])
    expect(introParagraphs(body, 500)).toEqual(['One.', 'Two core.', 'Three three.'])
  })

  it('cuts a single long paragraph at a sentence end, or with an ellipsis', () => {
    expect(introParagraphs('One. Two two two. Three three three three four four.', 30)).toEqual([
      'One. Two two two.',
    ])
    expect(introParagraphs('word '.repeat(20).trim(), 20)).toEqual(['word word word word…'])
  })
})
