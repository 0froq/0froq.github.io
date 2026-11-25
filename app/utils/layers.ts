export type PublicationRoom = 'essays' | 'manuscript' | 'cabinet'

export interface SiteLayer {
  slug: PublicationRoom
  label: string
  note: string
  ink: 'underline' | 'mark'
}

export const publicationSections: SiteLayer[] = [
  {
    slug: 'essays',
    label: 'Essays',
    note: 'Arguments, technical writing, and finished pieces',
    ink: 'underline',
  },
  {
    slug: 'manuscript',
    label: 'Manuscript',
    note: 'Time-bound personal writing',
    ink: 'underline',
  },
  {
    slug: 'cabinet',
    label: 'Cabinet',
    note: 'Found and made materials',
    ink: 'underline',
  },
]

export function findPublicationSection(slug: string) {
  return publicationSections.find(section => section.slug === slug)
}

export function isPublicationRoom(slug: string): slug is PublicationRoom {
  return slug === 'essays' || slug === 'manuscript' || slug === 'cabinet'
}

/** A public section index is exactly one path segment. */
export function publicationRoot(path: string): string | null {
  const parts = path.split('/').filter(Boolean)
  if (parts.length !== 1) return null
  return findPublicationSection(parts[0]!)?.slug ?? null
}

export function isHubListingNav(toPath: string, fromPath: string) {
  const to = publicationRoot(toPath)
  const from = publicationRoot(fromPath)
  return Boolean(to && to === from)
}

/** Index and article routes share one parent page, so it stays mounted. */
export function samePublicationSection(toPath: string, fromPath: string) {
  const to = toPath.split('/').filter(Boolean)[0]
  const from = fromPath.split('/').filter(Boolean)[0]
  return Boolean(to && to === from && isPublicationRoom(to))
}

export function isPublicationEntry(path: string, section: string) {
  return path.startsWith(`/${section}/`)
}
