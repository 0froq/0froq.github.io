import type { LayerEntry } from './issueList'
import type { PublicationRoom } from './layers'
import { findPublicationSection, isPublicationEntry, publicationSections } from './layers'

export interface TagSectionCount {
  slug: PublicationRoom
  label: string
  count: number
}

export interface TagSummary {
  tag: string
  count: number
  sections: TagSectionCount[]
}

export interface TaggedEntry {
  entry: LayerEntry
  room: PublicationRoom
  label: string
}

export function tagPath(tag: string): string {
  return `/tags/${encodeURIComponent(tag)}`
}

export function tagRoomOf(path: string): PublicationRoom | null {
  for (const section of publicationSections) {
    if (isPublicationEntry(path, section.slug)) return section.slug
  }
  return null
}

export function tagRoomLabel(room: PublicationRoom): string {
  return findPublicationSection(room)?.label ?? room
}

function roomOrder(room: PublicationRoom): number {
  return publicationSections.findIndex(section => section.slug === room)
}

export function taggedEntries(entries: LayerEntry[]): TaggedEntry[] {
  const result: TaggedEntry[] = []
  for (const entry of entries) {
    const room = tagRoomOf(entry.path)
    if (!room) continue
    result.push({ entry, room, label: tagRoomLabel(room) })
  }
  return result
}

export function buildTagSummaries(entries: LayerEntry[]): TagSummary[] {
  const summaries = new Map<string, TagSummary>()
  for (const entry of entries) {
    const room = tagRoomOf(entry.path)
    if (!room) continue
    const label = tagRoomLabel(room)
    for (const raw of new Set(entry.tags ?? [])) {
      const tag = raw.trim()
      if (!tag) continue
      let summary = summaries.get(tag)
      if (!summary) {
        summary = { tag, count: 0, sections: [] }
        summaries.set(tag, summary)
      }
      summary.count += 1
      let section = summary.sections.find(item => item.slug === room)
      if (!section) {
        section = { slug: room, label, count: 0 }
        summary.sections.push(section)
      }
      section.count += 1
    }
  }
  for (const summary of summaries.values()) {
    summary.sections.sort((a, b) => roomOrder(a.slug) - roomOrder(b.slug))
  }
  return [...summaries.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}

export function entriesForTag(entries: LayerEntry[], tag: string): TaggedEntry[] {
  if (!tag) return []
  return taggedEntries(entries).filter(item => item.entry.tags?.includes(tag))
}
