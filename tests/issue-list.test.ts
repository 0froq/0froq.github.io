import { describe, expect, it } from 'vitest'
import { issueExcerpt, issueGatheringNote, issueSlip } from '../app/utils/issueList'

/** A manuscript entry whose only body paragraph is the tag line: the content layer then
 * derives that tag line as `description`, which the card used to print as the summary. */
const tagsOnly = { type: 'minimark', value: [['p', {}, '#life #workflow #coding']] }

describe('issue summary fallbacks', () => {
  it('rejects a tag line that the content layer derived as the description', () => {
    expect(issueExcerpt(tagsOnly, '#life #workflow #coding')).toBe('')
    expect(issueSlip(tagsOnly, '#life #workflow #coding')).toBe('')
    expect(issueGatheringNote(tagsOnly, '#life #workflow #coding')).toBe('')
  })

  it('keeps a real description', () => {
    expect(issueExcerpt(undefined, '期末和背书。')).toBe('期末和背书。')
    expect(issueSlip(undefined, '期末和背书。')).toBe('期末和背书。')
  })

  it('still reads prose out of the body before the break', () => {
    const body = {
      type: 'minimark',
      value: [
        ['p', {}, '期末和背书。'],
        ['hr', {}],
        ['p', {}, '#life'],
      ],
    }
    expect(issueExcerpt(body)).toBe('期末和背书。')
    expect(issueSlip(body)).toBe('期末和背书。')
  })

  it('keeps authored line breaks in a slip', () => {
    const body = {
      type: 'minimark',
      value: [['p', {}, '阳光怎么看 /\n都在强人所难 /\n外面再温暖 /']],
    }
    expect(issueSlip(body)).toBe('阳光怎么看 /\n都在强人所难 /\n外面再温暖 /')
  })

  it('falls back to list items when the note has no prose paragraphs', () => {
    const body = {
      type: 'minimark',
      value: [
        ['hr', {}],
        ['p', {}, '#work'],
        ['ul', {}, ['li', {}, 'nvim 配置尝试弄完'], ['li', {}, '快捷键（VS Code）可能需要调整']],
      ],
    }
    expect(issueSlip(body)).toBe('nvim 配置尝试弄完\n快捷键（VS Code）可能需要调整')
  })

  it('keeps prose paragraphs ahead of lists', () => {
    const body = {
      type: 'minimark',
      value: [
        ['p', {}, '先写一段正文。'],
        ['ul', {}, ['li', {}, '列表项']],
      ],
    }
    expect(issueSlip(body)).toBe('先写一段正文。')
  })

  it('keeps line breaks between blockquote paragraphs', () => {
    const body = {
      type: 'minimark',
      value: [['blockquote', {}, ['p', {}, '第一行\n第二行'], ['p', {}, '第三行']]],
    }
    expect(issueSlip(body)).toBe('第一行\n第二行\n第三行')
  })
})
