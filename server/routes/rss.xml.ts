import { resolve } from 'node:path'
import process from 'node:process'
import { buildRss } from '../utils/rssFeed'

// Same cwd resolution as the sitemap: `import.meta.url` breaks once bundled.
const docsRoot = resolve(process.cwd(), 'docs')

export default defineEventHandler(event => {
  setHeader(event, 'content-type', 'application/rss+xml; charset=utf-8')
  return buildRss(docsRoot)
})
