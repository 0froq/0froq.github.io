import { describe, expect, it } from 'vitest'
import { issueArticleBackTo, labelForArticleBack } from '../app/composables/useIssueArticleReturn'

describe('article back target', () => {
  it('returns to a saved publication room or tag listing', () => {
    expect(issueArticleBackTo('/essays/foo', '/manuscript')).toBe('/manuscript')
    expect(issueArticleBackTo('/manuscript/foo', '/tags/life')).toBe('/tags/life')
    expect(labelForArticleBack('/tags/life')).toBe('Tags')
  })

  it('falls back to the current article section when nothing usable was saved', () => {
    expect(issueArticleBackTo('/cabinet/absurdity', null)).toBe('/cabinet')
    expect(issueArticleBackTo('/cabinet/absurdity', '/lab')).toBe('/cabinet')
  })
})
