import { describe, expect, it } from 'vitest'
import { resolveContentImage } from '../app/utils/contentImage'

describe('content image path', () => {
  it('resolves a relative image against the document folder, not the page route', () => {
    expect(
      resolveContentImage(
        'manuscript-20261226-assets/2026-12-26-05-36-11.png',
        '/manuscript/manuscript-20261226',
      ),
    ).toBe('/_files/manuscript/manuscript-20261226-assets/2026-12-26-05-36-11.png')
  })

  it('keeps the essay image path used by article pages', () => {
    expect(
      resolveContentImage(
        'an-obsidian-theme-assets/ATTCH-20240924171000008.png',
        '/essays/an-obsidian-theme',
      ),
    ).toBe('/_files/essays/an-obsidian-theme-assets/ATTCH-20240924171000008.png')
  })

  it('leaves absolute, remote, and data sources unchanged', () => {
    expect(resolveContentImage('/_files/manuscript/shot.png', '/manuscript/note')).toBe(
      '/_files/manuscript/shot.png',
    )
    expect(resolveContentImage('https://example.com/shot.png', '/manuscript/note')).toBe(
      'https://example.com/shot.png',
    )
    expect(resolveContentImage('data:image/png;base64,abc', '/manuscript/note')).toBe(
      'data:image/png;base64,abc',
    )
  })
})
