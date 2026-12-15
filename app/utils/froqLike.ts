/** Answer of `POST /likes` on the froq-api worker. */
export interface LikeResult {
  ok: boolean
  likes: number
  siteLikes: number
  pagePath?: string
  /** Likes left in the current rate window. Present on every rated reply. */
  remaining?: number
  /** Wait before the next like is accepted. Set when `ok` is false for rate limiting. */
  retryAfterMs?: number
}

/**
 * A rate-limited like answers 429, which ofetch throws on, but the body still carries the
 * counters and the wait time. Recover it so the button can say why nothing happened
 * instead of failing as silently as a network error.
 */
export function likeResultFromError(error: unknown): LikeResult | null {
  if (!error || typeof error !== 'object') return null
  const carrier = error as { data?: unknown; response?: { _data?: unknown } }
  const body = (carrier.data ?? carrier.response?._data) as Partial<LikeResult> | undefined
  if (!body || typeof body !== 'object' || typeof body.siteLikes !== 'number') return null
  return {
    ok: false,
    likes: typeof body.likes === 'number' ? body.likes : body.siteLikes,
    siteLikes: body.siteLikes,
    pagePath: body.pagePath,
    remaining: typeof body.remaining === 'number' ? body.remaining : 0,
    retryAfterMs: typeof body.retryAfterMs === 'number' ? body.retryAfterMs : 0,
  }
}
