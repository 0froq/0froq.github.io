import type { ScrapEdge, ScrapStack } from './scrapsModel'

const SCRAP_BOARD_NARROW_WIDTH = 600

const CARD_MIN_WIDTH = 208
const CARD_MAX_WIDTH = 240
const CARD_ROTATIONS = [-0.024, -0.012, 0.008, 0.016, 0.022, 0.03] as const
const WIDE_GUTTER = 106
const WIDE_AXIS_X = 50
const NARROW_GUTTER = 36
const NARROW_AXIS_X = 14
const WIDE_MARGIN = 12
const NARROW_MARGIN = 8
const PINNED_GAP_X = 28
const PINNED_GAP_Y = 30
const TIMELINE_JITTER = 8
const TIMELINE_MIN_STEP = 80
const TIMELINE_TIME_STEP_PER_HOUR = 120
const TIMELINE_TIME_STEP_MAX = 220
const PLACEMENT_PAD = 14
const PLACEMENT_TRIES = 8
const BOTTOM_PAD = 64
const TIMELINE_TOP_PAD = 36
const SCRAP_VERTICAL_RANGE = 24
const RESIST_SOFTNESS = 10
const COLUMN_LINE_CLEARANCE = 18
const COLUMN_AVOID_PENALTY = 180
const AXIS_WAVE_AMPLITUDE = 5
const AXIS_WAVE_PERIOD = 280
const AXIS_SAMPLE_STEP = 24
const LANE_MIN_OFFSET = 12
const LANE_MAX_OFFSET = 46
const LANE_SAMPLE_STEP = 6
const THREAD_STRAIGHT_DISTANCE = 150
const THREAD_TONE_COUNT = 3

export interface ScrapBoardCardInput {
  id: string
  height: number
  createdAt?: string
  pinned?: boolean
}

export interface ScrapAnchor {
  x: number
  y: number
}

interface ScrapBoardPlacement {
  x: number
  y: number
  width: number
  height: number
  rotation: number
  slotY: number
}

interface ScrapBoardTick {
  key: string
  label: string
  x: number
  y: number
}

interface ScrapBoardAxisDot {
  noteId: string
  x: number
  y: number
}

interface ScrapBoardLaneDot {
  noteId: string
  x: number
  y: number
}

interface ScrapBoardLane {
  id: string
  tone: number
  path: string
  dots: ScrapBoardLaneDot[]
}

export interface ScrapBoardThreadPath {
  key: string
  stackId: string
  tone: number
  fromId: string
  toId: string
  d: string
}

export interface ScrapBoardLayout {
  order: string[]
  placements: Record<string, ScrapBoardPlacement>
  pinnedHeight: number
  timelineHeight: number
  axis: {
    wide: boolean
    path: string
    ticks: ScrapBoardTick[]
    dots: ScrapBoardAxisDot[]
  }
  lanes: ScrapBoardLane[]
  pinnedThreads: ScrapBoardThreadPath[]
  timelineThreads: ScrapBoardThreadPath[]
  tones: Record<string, number>
}

interface Point {
  x: number
  y: number
}

interface PlacedRect {
  x1: number
  y1: number
  x2: number
  y2: number
}

function hashId(id: string): number {
  let hash = 2166136261
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function fract(value: number): number {
  return value - Math.floor(value)
}

function round(value: number): number {
  return Math.round(value * 10) / 10
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function scrapTimelineBounds(
  canvasWidth: number,
  cardWidth: number,
): { left: number; right: number } {
  const width = Math.max(120, Math.round(canvasWidth))
  const narrow = width < SCRAP_BOARD_NARROW_WIDTH
  const gutter = narrow ? NARROW_GUTTER : WIDE_GUTTER
  const margin = narrow ? NARROW_MARGIN : WIDE_MARGIN
  const right = Math.max(margin, width - cardWidth - margin)
  return { left: Math.min(gutter, right), right }
}

export function resistScrapVerticalDrag(
  cardY: number,
  slotY: number,
  deltaY: number,
  range = SCRAP_VERTICAL_RANGE,
): { y: number; resisted: number } {
  const desired = cardY + deltaY
  const min = slotY - range
  const max = slotY + range
  if (desired >= min && desired <= max) {
    return { y: desired, resisted: 0 }
  }
  const direction = desired > max ? 1 : -1
  const boundary = direction > 0 ? max : min
  const over = Math.abs(desired - boundary)
  const moved = RESIST_SOFTNESS * Math.log1p(over / RESIST_SOFTNESS)
  return {
    y: boundary + direction * moved,
    resisted: Math.max(0, Math.min(1, 1 - moved / Math.max(over, 0.001))),
  }
}

export function settleScrapVerticalPosition(
  y: number,
  slotY: number,
  range = SCRAP_VERTICAL_RANGE,
): number {
  return clamp(y, slotY - range, slotY + range)
}

export function scrapCardSeed(id: string): { width: number; rotation: number } {
  const hash = hashId(id)
  return {
    width: CARD_MIN_WIDTH + ((hash >>> 3) % (CARD_MAX_WIDTH - CARD_MIN_WIDTH + 1)),
    rotation: CARD_ROTATIONS[hash % CARD_ROTATIONS.length] ?? 0,
  }
}

export function orderScrapsForBoard<T extends { id: string; createdAt?: string; pinned?: boolean }>(
  items: T[],
): T[] {
  const pinned = items.filter(item => item.pinned)
  const rest = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => !item.pinned)
    .sort(
      (left, right) =>
        (right.item.createdAt ?? '').localeCompare(left.item.createdAt ?? '') ||
        left.index - right.index,
    )
    .map(({ item }) => item)
  return [...pinned, ...rest]
}

function timeStep(newerAt: string | undefined, olderAt: string | undefined): number {
  if (!newerAt || !olderAt) return TIMELINE_MIN_STEP
  const newer = Date.parse(newerAt)
  const older = Date.parse(olderAt)
  if (!Number.isFinite(newer) || !Number.isFinite(older)) return TIMELINE_MIN_STEP
  const hours = Math.max(0, newer - older) / 3_600_000
  return Math.min(
    TIMELINE_TIME_STEP_MAX,
    Math.max(TIMELINE_MIN_STEP, hours * TIMELINE_TIME_STEP_PER_HOUR),
  )
}

function axisXAt(y: number, axisX: number): number {
  return axisX + Math.sin(y / AXIS_WAVE_PERIOD) * AXIS_WAVE_AMPLITUDE
}

function buildAxisPath(height: number, startY: number, axisX: number): string {
  if (!(height > 0)) return ''
  const start = Math.max(0, Math.min(startY, height))
  if (start >= height) return ''
  const parts = [`M${axisXAt(start, axisX).toFixed(1)} ${start.toFixed(1)}`]
  for (let y = start + AXIS_SAMPLE_STEP; y <= height; y += AXIS_SAMPLE_STEP) {
    parts.push(`L${axisXAt(y, axisX).toFixed(1)} ${y.toFixed(1)}`)
  }
  parts.push(`L${axisXAt(height, axisX).toFixed(1)} ${height.toFixed(1)}`)
  return parts.join(' ')
}

function axisDateLabel(createdAt: string | undefined): { key: string; label: string } | null {
  if (!createdAt) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(createdAt)
  if (!match) return null
  return { key: `${match[1]}-${match[2]}-${match[3]}`, label: `${match[2]}·${match[3]}` }
}

function scatterCandidates(index: number, hash: number, left: number, maxX: number): number[] {
  const base = (index + 1) * 0.618033988749895 + ((hash % 1000) / 1000) * 0.12
  const span = Math.max(0, maxX - left)
  return Array.from({ length: PLACEMENT_TRIES }, (_, attempt) => {
    const fraction = fract(base + attempt * 0.3183098861837907)
    return left + fraction * span
  })
}

function buildLaneLinePath(top: number, bottom: number, offset: number, axisX: number): string {
  if (!(bottom > top)) return ''
  const ys = new Set<number>([top, bottom])
  for (
    let y = Math.ceil((top + 1) / LANE_SAMPLE_STEP) * LANE_SAMPLE_STEP;
    y < bottom;
    y += LANE_SAMPLE_STEP
  ) {
    ys.add(y)
  }
  return [...ys]
    .sort((left, right) => left - right)
    .map((y, index) => {
      const x = axisXAt(y, axisX) + offset
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')
}

function assignStackTones(stacks: ScrapStack[]): Map<string, number> {
  const ordered = [...stacks].sort(
    (left, right) =>
      (left.createdAt ?? '').localeCompare(right.createdAt ?? '') ||
      left.id.localeCompare(right.id),
  )
  const counts = Array.from({ length: THREAD_TONE_COUNT }, () => 0)
  const tones = new Map<string, number>()
  for (const stack of ordered) {
    const preferred = hashId(stack.id) % THREAD_TONE_COUNT
    let choice = preferred
    for (let offset = 0; offset < THREAD_TONE_COUNT; offset += 1) {
      const candidate = (preferred + offset) % THREAD_TONE_COUNT
      if ((counts[candidate] ?? 0) < (counts[choice] ?? 0)) choice = candidate
    }
    counts[choice] = (counts[choice] ?? 0) + 1
    tones.set(stack.id, choice + 1)
  }
  return tones
}

export function projectionCurve(
  originX: number,
  originY: number,
  tipX: number,
  tipY: number,
): string {
  const dx = Math.max(0, tipX - originX)
  const c1x = originX + dx * 0.45
  const c2x = originX + dx * 0.55
  return `M ${round(originX)} ${round(originY)} C ${round(c1x)} ${round(originY)}, ${round(c2x)} ${round(tipY)}, ${round(tipX)} ${round(tipY)}`
}

export function buildScrapThreadSegment(from: Point, to: Point): string {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const distance = Math.hypot(dx, dy)
  if (distance < 1) return ''
  if (distance < THREAD_STRAIGHT_DISTANCE) {
    return `M ${round(from.x)} ${round(from.y)} L ${round(to.x)} ${round(to.y)}`
  }
  const middleY = (from.y + to.y) / 2
  return `M ${round(from.x)} ${round(from.y)} C ${round(from.x)} ${round(middleY)}, ${round(to.x)} ${round(middleY)}, ${round(to.x)} ${round(to.y)}`
}

function collideY(x: number, width: number, y: number, placedRects: PlacedRect[]): number {
  let nextY = y
  for (const rect of placedRects) {
    if (x + width + PLACEMENT_PAD <= rect.x1) continue
    if (x >= rect.x2 + PLACEMENT_PAD) continue
    nextY = Math.max(nextY, rect.y2 + PLACEMENT_PAD)
  }
  return nextY
}

function placeScatteredCard(
  index: number,
  hash: number,
  width: number,
  desiredY: number,
  bounds: { left: number; right: number },
  placedRects: PlacedRect[],
  columnCenters: number[],
): { x: number; y: number } {
  let bestX = bounds.left
  let bestCost = Number.POSITIVE_INFINITY
  let bestY = Number.POSITIVE_INFINITY
  for (const candidate of scatterCandidates(index, hash, bounds.left, bounds.right)) {
    const neededY = collideY(candidate, width, desiredY, placedRects)
    const crossesColumn = columnCenters.some(
      center =>
        center > candidate - COLUMN_LINE_CLEARANCE &&
        center < candidate + width + COLUMN_LINE_CLEARANCE,
    )
    const cost = neededY + (crossesColumn ? COLUMN_AVOID_PENALTY : 0)
    if (cost < bestCost) {
      bestCost = cost
      bestX = candidate
      bestY = neededY
    }
    if (!crossesColumn && neededY <= desiredY) break
  }
  return { x: bestX, y: bestY }
}

export function layoutScrapBoard(input: {
  cards: ScrapBoardCardInput[]
  stacks: ScrapStack[]
  canvasWidth: number
  anchors?: Record<string, ScrapAnchor>
}): ScrapBoardLayout {
  const canvasWidth = Math.max(120, Math.round(input.canvasWidth))
  const narrow = canvasWidth < SCRAP_BOARD_NARROW_WIDTH
  const axisX = narrow ? NARROW_AXIS_X : WIDE_AXIS_X
  const gutter = narrow ? NARROW_GUTTER : WIDE_GUTTER
  const margin = narrow ? NARROW_MARGIN : WIDE_MARGIN

  const ordered = orderScrapsForBoard(input.cards)
  const pinned = ordered.filter(item => item.pinned)
  const timeline = ordered.filter(item => !item.pinned)
  const placements: Record<string, ScrapBoardPlacement> = {}

  let rowX = gutter
  let rowY = 0
  let rowHeight = 0
  for (const item of pinned) {
    const seed = scrapCardSeed(item.id)
    if (rowX > gutter && rowX + seed.width > canvasWidth - margin) {
      rowX = gutter
      rowY += rowHeight + PINNED_GAP_Y
      rowHeight = 0
    }
    placements[item.id] = {
      x: round(rowX),
      y: round(rowY),
      width: seed.width,
      height: item.height,
      rotation: seed.rotation,
      slotY: round(rowY),
    }
    rowX += seed.width + PINNED_GAP_X
    rowHeight = Math.max(rowHeight, item.height)
  }
  const pinnedHeight = pinned.length > 0 ? round(rowY + rowHeight) : 0

  const timeYById = new Map<string, number>()
  const placedRects: PlacedRect[] = []
  let cursor = TIMELINE_TOP_PAD
  let contentBottom = 0

  const pinnedIds = new Set(input.cards.filter(card => card.pinned).map(card => card.id))
  const columnStacks = input.stacks
    .map(stack => ({
      id: stack.id,
      createdAt: stack.createdAt,
      memberIds: stack.noteIds.filter(noteId => !pinnedIds.has(noteId)),
    }))
    .filter(stack => stack.memberIds.length >= 2)
    .sort(
      (left, right) =>
        (left.createdAt ?? '').localeCompare(right.createdAt ?? '') ||
        left.id.localeCompare(right.id),
    )
  const centerBounds = scrapTimelineBounds(canvasWidth, CARD_MAX_WIDTH)
  const minCenter = centerBounds.left + CARD_MAX_WIDTH / 2
  const maxCenter = centerBounds.right + CARD_MAX_WIDTH / 2
  const centerSpan = maxCenter - minCenter
  const columnCenters: number[] = []
  const noteColumnCenter = new Map<string, number>()
  const columnSpacing =
    columnStacks.length > 1 ? Math.abs(centerSpan) / columnStacks.length : CARD_MAX_WIDTH
  const columnDrift = clamp(columnSpacing * 0.08, 3, 8)
  for (let index = 0; index < columnStacks.length; index += 1) {
    const stack = columnStacks[index]
    if (!stack) continue
    const fraction = (index + 0.5) / columnStacks.length
    const center = minCenter + centerSpan * fraction
    columnCenters.push(center)
    for (const noteId of stack.memberIds) noteColumnCenter.set(noteId, center)
  }
  for (let index = 0; index < timeline.length; index += 1) {
    const item = timeline[index]
    if (!item) continue
    if (index > 0) cursor += timeStep(timeline[index - 1]?.createdAt, item.createdAt)
    const baseY = cursor
    timeYById.set(item.id, baseY)
    const seed = scrapCardSeed(item.id)
    const width = seed.width
    const bounds = scrapTimelineBounds(canvasWidth, width)
    const anchor = input.anchors?.[item.id]
    let x: number
    let y: number
    if (anchor) {
      x = clamp(anchor.x, bounds.left, bounds.right)
      y = Math.max(0, clamp(anchor.y, baseY - SCRAP_VERTICAL_RANGE, baseY + SCRAP_VERTICAL_RANGE))
    } else {
      const hash = hashId(item.id)
      const jiggle = (hash % (TIMELINE_JITTER * 2 + 1)) - TIMELINE_JITTER
      const desiredY = baseY + jiggle
      const columnCenter = noteColumnCenter.get(item.id)
      if (columnCenter !== undefined) {
        const drift = (((hash >>> 7) % 2001) / 1000 - 1) * columnDrift
        x = clamp(columnCenter + drift - width / 2, bounds.left, bounds.right)
        y = collideY(x, width, desiredY, placedRects)
      } else {
        const placed = placeScatteredCard(
          index,
          hash,
          width,
          desiredY,
          bounds,
          placedRects,
          columnCenters,
        )
        x = placed.x
        y = placed.y
      }
    }
    const roundedX = round(x)
    const roundedY = round(y)
    placements[item.id] = {
      x: roundedX,
      y: roundedY,
      width,
      height: item.height,
      rotation: seed.rotation,
      slotY: round(baseY),
    }
    placedRects.push({
      x1: roundedX,
      y1: roundedY,
      x2: roundedX + width,
      y2: roundedY + item.height,
    })
    contentBottom = Math.max(contentBottom, roundedY + item.height)
  }

  const timelineHeight = timeline.length > 0 ? round(Math.max(160, contentBottom + BOTTOM_PAD)) : 0

  const stackTones = assignStackTones(input.stacks)
  const noteStackId = new Map<string, string>()
  for (const stack of input.stacks) {
    for (const noteId of stack.noteIds) noteStackId.set(noteId, stack.id)
  }

  const axisPath = timeline.length > 0 ? buildAxisPath(timelineHeight, 0, axisX) : ''

  const ticks: ScrapBoardTick[] = []
  const seenDays = new Set<string>()
  for (const item of timeline) {
    const y = timeYById.get(item.id)
    if (y === undefined) continue
    const label = axisDateLabel(item.createdAt)
    if (!label || seenDays.has(label.key)) continue
    seenDays.add(label.key)
    ticks.push({
      key: label.key,
      label: label.label,
      x: round(axisXAt(y, axisX)),
      y: round(y),
    })
  }

  const dots: ScrapBoardAxisDot[] = []
  for (const item of timeline) {
    if (noteStackId.has(item.id)) continue
    const y = timeYById.get(item.id)
    if (y === undefined) continue
    dots.push({ noteId: item.id, x: round(axisXAt(y, axisX)), y: round(y) })
  }

  const laneStacks = input.stacks
    .map(stack => ({
      id: stack.id,
      createdAt: stack.createdAt,
      memberIds: stack.noteIds.filter(noteId => !pinnedIds.has(noteId)),
    }))
    .filter(stack => stack.memberIds.length >= 2)
    .sort(
      (left, right) =>
        (left.createdAt ?? '').localeCompare(right.createdAt ?? '') ||
        left.id.localeCompare(right.id),
    )
  const laneOffsetById = new Map<string, number>()
  for (let index = 0; index < laneStacks.length; index += 1) {
    const stack = laneStacks[index]
    if (!stack) continue
    const fraction = laneStacks.length === 1 ? 0 : index / (laneStacks.length - 1)
    laneOffsetById.set(stack.id, LANE_MIN_OFFSET + (LANE_MAX_OFFSET - LANE_MIN_OFFSET) * fraction)
  }
  const lanes: ScrapBoardLane[] = []
  for (const stack of laneStacks) {
    const members = stack.memberIds
      .map(noteId => ({ noteId, y: timeYById.get(noteId) }))
      .filter((member): member is { noteId: string; y: number } => member.y !== undefined)
      .sort((left, right) => left.y - right.y)
    if (members.length < 2) continue
    const top = members[0]?.y ?? 0
    const bottom = members[members.length - 1]?.y ?? 0
    const offset = laneOffsetById.get(stack.id) ?? LANE_MIN_OFFSET
    const path = buildLaneLinePath(top, bottom, offset, axisX)
    if (!path) continue
    lanes.push({
      id: stack.id,
      tone: stackTones.get(stack.id) ?? 1,
      path,
      dots: members.map(member => ({
        noteId: member.noteId,
        x: round(axisXAt(member.y, axisX) + offset),
        y: round(member.y),
      })),
    })
  }

  const sectionOf = new Map<string, 'pinned' | 'timeline'>()
  for (const item of pinned) sectionOf.set(item.id, 'pinned')
  for (const item of timeline) sectionOf.set(item.id, 'timeline')

  const pinnedThreads: ScrapBoardThreadPath[] = []
  const timelineThreads: ScrapBoardThreadPath[] = []
  for (const stack of input.stacks) {
    const tone = stackTones.get(stack.id) ?? 1
    for (const edge of (stack.edges ?? []) as ScrapEdge[]) {
      const fromSection = sectionOf.get(edge.from)
      const toSection = sectionOf.get(edge.to)
      if (!fromSection || fromSection !== toSection) continue
      const from = placements[edge.from]
      const to = placements[edge.to]
      if (!from || !to) continue
      const d = buildScrapThreadSegment(
        { x: from.x + from.width / 2, y: from.y },
        { x: to.x + to.width / 2, y: to.y },
      )
      if (!d) continue
      const path: ScrapBoardThreadPath = {
        key: `${stack.id}:${edge.from}:${edge.to}`,
        stackId: stack.id,
        tone,
        fromId: edge.from,
        toId: edge.to,
        d,
      }
      if (fromSection === 'pinned') pinnedThreads.push(path)
      else timelineThreads.push(path)
    }
  }

  return {
    order: ordered.map(item => item.id),
    placements,
    pinnedHeight,
    timelineHeight,
    axis: {
      wide: !narrow,
      path: axisPath,
      ticks,
      dots,
    },
    lanes,
    pinnedThreads,
    timelineThreads,
    tones: Object.fromEntries(stackTones),
  }
}
