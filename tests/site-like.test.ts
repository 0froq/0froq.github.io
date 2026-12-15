import { describe, expect, it } from 'vitest'
import { likeResultFromError } from '../app/utils/froqLike'

const rateLimited = { ok: false, likes: 42, siteLikes: 42, remaining: 0, retryAfterMs: 720_000 }

describe('likeResultFromError', () => {
  it('reads the body ofetch puts on the error', () => {
    expect(likeResultFromError({ data: rateLimited })).toEqual(rateLimited)
  })

  it('falls back to the raw response body', () => {
    expect(likeResultFromError({ response: { _data: rateLimited } })).toEqual(rateLimited)
  })

  it('drops a network error that carries no counters', () => {
    expect(likeResultFromError(new Error('offline'))).toBeNull()
    expect(likeResultFromError(null)).toBeNull()
    expect(likeResultFromError({ data: { error: 'anonId_required' } })).toBeNull()
  })

  it('fills in what a short body leaves out, and never reports success', () => {
    const partial = likeResultFromError({ data: { ok: true, siteLikes: 7 } })
    expect(partial).toEqual({
      ok: false,
      likes: 7,
      siteLikes: 7,
      remaining: 0,
      retryAfterMs: 0,
    })
  })
})
