import raw from '../../docs/scraps.md?raw'
import type { Scrap } from './scraps'
import type { ScrapsData } from './scrapsModel'
import { buildScrapsData, parseScrapsMarkdown, toScrapList } from './scrapsSource'

export function loadScrapsData(): ScrapsData {
  return buildScrapsData(parseScrapsMarkdown(raw))
}

export function loadScraps(): Scrap[] {
  return toScrapList(loadScrapsData())
}
