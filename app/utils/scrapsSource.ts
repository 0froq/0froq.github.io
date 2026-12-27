import { parse as parseToml } from 'smol-toml'
import type { Scrap } from './scraps'
import type { ScrapEdge, ScrapMembership, ScrapNote, ScrapsData, ScrapThread } from './scrapsModel'
import { normalizeStacks } from './scrapsModel'

export interface ScrapRecord {
  id: string
  text: string
  detail?: string
  date?: string
  pinned?: boolean
  to: string[]
}

const SCRAP_ID = /^[a-z0-9][a-z0-9-]*$/
const SCRAP_DATE = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?$/
const H2_HEADING = /^##[ \t]+(.+?)\s*$/
const QUOTE_LINE = /^\s*>\s?(.*)$/
const TRAILING_ATTRS = /^(.*?)\s*\{([^{}]*)\}\s*$/
const DATED_HEADING = /^(\d{4})-(\d{2})-(\d{2})/
const LEADING_DATE = /^(\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2})?)(?:\s|$)/

function normalizeDate(raw: string): string {
  const value = raw.trim()
  const match = SCRAP_DATE.exec(value)
  if (!match) throw new Error(`Invalid scrap date "${value}". Use YYYY-MM-DD or YYYY-MM-DD HH:mm.`)
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = match[4] ? Number(match[4]) : 0
  const minute = match[5] ? Number(match[5]) : 0
  const probe = new Date(Date.UTC(year, month - 1, day, hour, minute))
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day ||
    probe.getUTCHours() !== hour ||
    probe.getUTCMinutes() !== minute
  ) {
    throw new Error(`Invalid scrap date "${value}".`)
  }
  return match[4] ? `${match[1]}-${match[2]}-${match[3]} ${match[4]}:${match[5]}` : value
}

function scrapCreatedAt(date: string | undefined): string {
  if (!date) return ''
  const [day, time = '00:00'] = date.split(' ')
  return `${day}T${time}:00.000Z`
}

function readAttrTokens(raw: string): string[] {
  const tokens: string[] = []
  let token = ''
  let quote = ''
  for (const char of raw) {
    if (quote) {
      if (char === quote) {
        quote = ''
        continue
      }
      token += char
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      continue
    }
    if (/\s/.test(char)) {
      if (token) {
        tokens.push(token)
        token = ''
      }
      continue
    }
    token += char
  }
  if (quote) throw new Error(`Unclosed quote in scrap attributes {${raw}}.`)
  if (token) tokens.push(token)
  return tokens
}

interface HeadingAttrs {
  id?: string
  pinned: boolean
  to: string[]
}

function parseHeadingAttrs(raw: string | undefined): HeadingAttrs {
  const attrs: HeadingAttrs = { pinned: false, to: [] }
  if (raw === undefined) return attrs
  for (const token of readAttrTokens(raw)) {
    if (token.startsWith('#')) {
      if (attrs.id !== undefined) throw new Error('Scrap heading has more than one id.')
      attrs.id = token.slice(1)
      continue
    }
    if (token === 'pinned') {
      attrs.pinned = true
      continue
    }
    if (token.startsWith('to=')) {
      for (const target of token.slice(3).split(/[\s,]+/)) {
        if (target) attrs.to.push(target)
      }
      continue
    }
    throw new Error(`Unknown scrap attribute "${token}".`)
  }
  return attrs
}

function parseHeadingTitle(title: string): string | undefined {
  if (!DATED_HEADING.test(title)) return undefined
  const match = LEADING_DATE.exec(title)
  if (!match?.[1]) throw new Error(`Invalid scrap date in heading "${title}".`)
  return normalizeDate(match[1])
}

interface MarkdownSection {
  heading: string
  line: number
  body: string[]
}

function splitMarkdownSections(source: string): MarkdownSection[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const sections: MarkdownSection[] = []
  let current: MarkdownSection | null = null
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? ''
    const match = H2_HEADING.exec(line)
    if (match) {
      current = { heading: match[1] ?? '', line: index + 1, body: [] }
      sections.push(current)
      continue
    }
    if (current) current.body.push(line)
  }
  return sections
}

function parseMarkdownSection(section: MarkdownSection): ScrapRecord {
  const headed = TRAILING_ATTRS.exec(section.heading)
  const title = (headed ? (headed[1] ?? '') : section.heading).trim()
  const attrs = parseHeadingAttrs(headed?.[2])
  if (!attrs.id) throw new Error(`Scrap heading on line ${section.line} needs an {#id}.`)
  const id = attrs.id
  if (!SCRAP_ID.test(id)) throw new Error(`Invalid scrap id "${id}" on line ${section.line}.`)
  for (const target of attrs.to) {
    if (!SCRAP_ID.test(target)) throw new Error(`Invalid scrap link "${target}" on scrap "${id}".`)
  }

  const textLines: string[] = []
  const detailLines: string[] = []
  for (const line of section.body) {
    const quote = QUOTE_LINE.exec(line)
    if (quote) detailLines.push(quote[1] ?? '')
    else textLines.push(line)
  }
  const text = textLines.join('\n').trim()
  const detail = detailLines.join('\n').trim()
  if (!text) throw new Error(`Scrap "${id}" on line ${section.line} needs text.`)

  const record: ScrapRecord = { id, text, to: attrs.to }
  if (detail) record.detail = detail
  const date = parseHeadingTitle(title)
  if (date) record.date = date
  if (attrs.pinned) record.pinned = true
  return record
}

function assertUniqueIds(records: ScrapRecord[]): void {
  const seen = new Set<string>()
  for (const record of records) {
    if (seen.has(record.id)) throw new Error(`Duplicate scrap id "${record.id}".`)
    seen.add(record.id)
  }
}

export function parseScrapsMarkdown(source: string): ScrapRecord[] {
  const records = splitMarkdownSections(source).map(parseMarkdownSection)
  assertUniqueIds(records)
  return records
}

function parseTomlRecord(raw: unknown, index: number): ScrapRecord {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new TypeError(`scraps[${index}] must be a table.`)
  }
  const row = raw as Record<string, unknown>
  const id = typeof row.id === 'string' ? row.id.trim() : ''
  if (!id) throw new Error(`scraps[${index}] needs an id.`)
  if (!SCRAP_ID.test(id)) throw new Error(`Invalid scrap id "${id}".`)
  const text = typeof row.text === 'string' ? row.text.trim() : ''
  if (!text) throw new Error(`Scrap "${id}" needs text.`)

  const record: ScrapRecord = { id, text, to: [] }
  if (row.detail !== undefined) {
    if (typeof row.detail !== 'string')
      throw new TypeError(`Scrap "${id}" detail must be a string.`)
    const detail = row.detail.trim()
    if (detail) record.detail = detail
  }
  if (row.date !== undefined) {
    if (typeof row.date !== 'string') throw new TypeError(`Scrap "${id}" date must be a string.`)
    const date = row.date.trim()
    if (date) record.date = normalizeDate(date)
  }
  if (row.pinned !== undefined) {
    if (typeof row.pinned !== 'boolean') {
      throw new TypeError(`Scrap "${id}" pinned must be true or false.`)
    }
    if (row.pinned) record.pinned = true
  }
  if (row.to !== undefined) {
    const targets = typeof row.to === 'string' ? [row.to] : Array.isArray(row.to) ? row.to : null
    if (!targets || targets.some(target => typeof target !== 'string')) {
      throw new TypeError(`Scrap "${id}" to must be an id or a list of ids.`)
    }
    for (const target of targets) {
      const value = String(target).trim()
      if (!SCRAP_ID.test(value)) throw new Error(`Invalid scrap link "${value}" on scrap "${id}".`)
      record.to.push(value)
    }
  }
  return record
}

export function parseScrapsToml(source: string): ScrapRecord[] {
  const data = parseToml(source) as { scraps?: unknown }
  if (data.scraps === undefined) return []
  if (!Array.isArray(data.scraps)) throw new TypeError('scraps must be an array of tables.')
  const records = data.scraps.map((row, index) => parseTomlRecord(row, index))
  assertUniqueIds(records)
  return records
}

export function buildScrapsData(records: ScrapRecord[]): ScrapsData {
  assertUniqueIds(records)
  const indexById = new Map(records.map((record, index) => [record.id, index]))
  const parent = records.map((_, index) => index)

  const find = (index: number): number => {
    let current = index
    for (;;) {
      const next = parent[current]
      if (next === undefined || next === current) break
      current = next
    }
    parent[index] = current
    return current
  }

  const union = (first: number, second: number): void => {
    const rootFirst = find(first)
    const rootSecond = find(second)
    if (rootFirst !== rootSecond) parent[rootSecond] = rootFirst
  }

  const edges: ScrapEdge[] = []
  for (const record of records) {
    const fromIndex = indexById.get(record.id)
    if (fromIndex === undefined) continue
    for (const target of new Set(record.to)) {
      if (target === record.id) throw new Error(`Scrap "${record.id}" cannot link to itself.`)
      const toIndex = indexById.get(target)
      if (toIndex === undefined) {
        throw new Error(`Scrap "${record.id}" links to unknown scrap "${target}".`)
      }
      union(fromIndex, toIndex)
      edges.push({ from: record.id, to: target })
    }
  }

  const membersByRoot = new Map<number, ScrapRecord[]>()
  for (let index = 0; index < records.length; index += 1) {
    const record = records[index]
    if (!record) continue
    const root = find(index)
    const members = membersByRoot.get(root) ?? []
    members.push(record)
    membersByRoot.set(root, members)
  }

  const notes: ScrapNote[] = records.map(record => {
    const note: ScrapNote = {
      id: record.id,
      content: record.text,
      createdAt: scrapCreatedAt(record.date),
    }
    if (record.detail) note.detail = record.detail
    if (record.pinned) note.pinned = true
    return note
  })

  const recordOrder = new Map(records.map((record, index) => [record.id, index]))
  const threads: ScrapThread[] = []
  const memberships: ScrapMembership[] = []
  for (const members of membersByRoot.values()) {
    if (members.length < 2) continue
    const ordered = [...members].sort((left, right) => {
      const byDate = scrapCreatedAt(left.date).localeCompare(scrapCreatedAt(right.date))
      if (byDate !== 0) return byDate
      return (recordOrder.get(left.id) ?? 0) - (recordOrder.get(right.id) ?? 0)
    })
    const earliest = ordered[0]
    if (!earliest) continue
    const threadId = `thread-${earliest.id}`
    const memberIds = new Set(ordered.map(member => member.id))
    threads.push({
      id: threadId,
      createdAt: scrapCreatedAt(earliest.date),
      edges: edges.filter(edge => memberIds.has(edge.from) && memberIds.has(edge.to)),
    })
    for (const member of ordered) {
      memberships.push({
        threadId,
        noteId: member.id,
        addedAt: scrapCreatedAt(member.date),
      })
    }
  }

  const normalized = normalizeStacks(notes, threads, memberships)
  return { notes, threads: normalized.threads, memberships: normalized.memberships }
}

export function toScrapList(data: ScrapsData): Scrap[] {
  return data.notes
    .map(note => {
      const scrap: Scrap = { id: note.id, text: note.content }
      if (note.detail) scrap.detail = note.detail
      if (note.createdAt) scrap.date = note.createdAt.slice(0, 10)
      if (note.pinned) scrap.pinned = true
      return scrap
    })
    .sort((left, right) => Number(Boolean(right.pinned)) - Number(Boolean(left.pinned)))
}
