const ABSOLUTE_SRC_RE = /^(https?:)?\/\//i

export function resolveContentImage(src: string, documentPath: string) {
  if (!src || ABSOLUTE_SRC_RE.test(src) || src.startsWith('data:') || src.startsWith('/'))
    return src
  const dir = documentPath.replace(/\/$/, '').replace(/\/[^/]+$/, '')
  return `/_files${dir}/${src}`
}
