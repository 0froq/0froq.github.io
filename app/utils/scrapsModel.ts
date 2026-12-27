export interface ScrapNote {
  id: string
  content: string
  createdAt: string
  detail?: string
  pinned?: boolean
}

export interface ScrapEdge {
  from: string
  to: string
}

export interface ScrapThread {
  id: string
  createdAt: string
  edges?: ScrapEdge[]
}

export interface ScrapMembership {
  threadId: string
  noteId: string
  addedAt: string
}

export interface ScrapsData {
  notes: ScrapNote[]
  threads: ScrapThread[]
  memberships: ScrapMembership[]
}

export interface ScrapStack {
  id: string
  noteIds: string[]
  createdAt: string
  edges?: ScrapEdge[]
}

export interface NormalizedStacks {
  threads: ScrapThread[]
  memberships: ScrapMembership[]
}

function orderedNoteIds(notes: ScrapNote[]): string[] {
  return notes
    .map((note, index) => ({ note, index }))
    .sort(
      (left, right) =>
        left.note.createdAt.localeCompare(right.note.createdAt) || left.index - right.index,
    )
    .map(item => item.note.id)
}

function normalizeThreadEdges(
  rawEdges: ScrapEdge[] | undefined,
  memberIds: string[],
  order: Map<string, number>,
): ScrapEdge[] {
  const memberSet = new Set(memberIds)
  const parent = new Map(memberIds.map(id => [id, id]))

  const find = (id: string): string => {
    let current = id
    for (;;) {
      const next = parent.get(current)
      if (next === undefined || next === current) break
      current = next
    }
    parent.set(id, current)
    return current
  }

  const union = (first: string, second: string): void => {
    const rootFirst = find(first)
    const rootSecond = find(second)
    if (rootFirst !== rootSecond) parent.set(rootSecond, rootFirst)
  }

  const kept: ScrapEdge[] = []
  if (Array.isArray(rawEdges)) {
    for (const edge of rawEdges) {
      if (!edge || typeof edge.from !== 'string' || typeof edge.to !== 'string') continue
      if (edge.from === edge.to) continue
      if (!memberSet.has(edge.from) || !memberSet.has(edge.to)) continue
      if (find(edge.from) === find(edge.to)) continue
      union(edge.from, edge.to)
      kept.push({ from: edge.from, to: edge.to })
    }
  }

  const ordered = [...memberIds].sort(
    (left, right) => (order.get(left) ?? 0) - (order.get(right) ?? 0),
  )
  for (let index = 0; index < ordered.length - 1; index += 1) {
    const previous = ordered[index]
    const current = ordered[index + 1]
    if (!previous || !current) continue
    if (find(previous) === find(current)) continue
    union(previous, current)
    kept.push({ from: previous, to: current })
  }
  return kept
}

export function normalizeStacks(
  notes: ScrapNote[],
  threads: ScrapThread[],
  memberships: ScrapMembership[],
): NormalizedStacks {
  const noteIds = new Set(notes.map(note => note.id))
  const threadIds = new Set(threads.map(thread => thread.id))
  const order = new Map(orderedNoteIds(notes).map((id, index) => [id, index]))
  const candidates = memberships
    .map((membership, index) => ({ membership, index }))
    .filter(
      ({ membership }) => noteIds.has(membership.noteId) && threadIds.has(membership.threadId),
    )
    .sort(
      (left, right) =>
        left.membership.addedAt.localeCompare(right.membership.addedAt) || left.index - right.index,
    )

  const firstByNote = new Map<string, ScrapMembership>()
  for (const { membership } of candidates) {
    if (!firstByNote.has(membership.noteId)) firstByNote.set(membership.noteId, membership)
  }

  const byThread = new Map<string, ScrapMembership[]>()
  for (const membership of firstByNote.values()) {
    const members = byThread.get(membership.threadId) ?? []
    members.push(membership)
    byThread.set(membership.threadId, members)
  }

  const keptThreads: ScrapThread[] = []
  const keptMemberships: ScrapMembership[] = []
  for (const thread of threads) {
    const members = byThread.get(thread.id)
    if (!members || members.length < 2) continue
    keptThreads.push({
      ...thread,
      edges: normalizeThreadEdges(
        thread.edges,
        members.map(membership => membership.noteId),
        order,
      ),
    })
    keptMemberships.push(...members)
  }

  return { threads: keptThreads, memberships: keptMemberships }
}

export function buildStacks(data: ScrapsData): ScrapStack[] {
  const order = new Map(orderedNoteIds(data.notes).map((id, index) => [id, index]))
  const byThread = new Map<string, string[]>()
  for (const membership of data.memberships) {
    const noteIds = byThread.get(membership.threadId) ?? []
    noteIds.push(membership.noteId)
    byThread.set(membership.threadId, noteIds)
  }

  const stacks: ScrapStack[] = []
  for (const thread of data.threads) {
    const noteIds = byThread.get(thread.id)
    if (!noteIds || noteIds.length < 2) continue
    stacks.push({
      id: thread.id,
      noteIds: [...noteIds].sort((left, right) => (order.get(left) ?? 0) - (order.get(right) ?? 0)),
      createdAt: thread.createdAt,
      edges: (thread.edges ?? []).map(edge => ({ from: edge.from, to: edge.to })),
    })
  }
  return stacks
}
