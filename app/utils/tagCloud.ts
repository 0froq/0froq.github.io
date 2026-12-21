export interface TagCloudInput {
  tag: string
  count: number
}

export interface TagCloudPlacement extends TagCloudInput {
  x: number
  y: number
  /** Footprint including the padding kept around the word. */
  width: number
  height: number
  fontSize: number
}

export const TAG_CLOUD_CANVAS = 800
const TAG_CLOUD_RADIUS = 390

const COUNT_SIZE = 15
const PAD_X = 10
const PAD_Y = 6
const GOLDEN_ANGLE = 2.399963229728653

/** EB Garamond italic advances (em) for the characters tags are made of. */
const CHAR_WIDTHS: Record<string, number> = {
  'a': 0.491,
  'b': 0.449,
  'c': 0.313,
  'd': 0.516,
  'e': 0.341,
  'f': 0.321,
  'g': 0.415,
  'h': 0.488,
  'i': 0.294,
  'j': 0.259,
  'k': 0.455,
  'l': 0.286,
  'm': 0.789,
  'n': 0.527,
  'o': 0.38,
  'p': 0.439,
  'q': 0.473,
  'r': 0.379,
  's': 0.276,
  't': 0.292,
  'u': 0.509,
  'v': 0.41,
  'w': 0.623,
  'x': 0.438,
  'y': 0.405,
  'z': 0.407,
  '/': 0.276,
  '-': 0.268,
}

function wordWidth(tag: string, fontSize: number) {
  let advance = 0
  for (const ch of tag) advance += CHAR_WIDTHS[ch] ?? 0.45
  return Math.max(0, advance * fontSize - 0.015 * Math.max(0, tag.length - 1) * fontSize)
}

function fontSizeFor(count: number, scale: number) {
  return (18.9 + Math.sqrt(count) * 17.3) * scale
}

function createRng(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pack(tags: TagCloudInput[], scale: number): TagCloudPlacement[] | null {
  const rng = createRng(0x9e3779b9)
  const placements: TagCloudPlacement[] = []
  const boxes: { x: number; y: number; width: number; height: number }[] = []
  const fits = (x: number, y: number, width: number, height: number) => {
    if (Math.hypot(Math.abs(x) + width / 2, Math.abs(y) + height / 2) > TAG_CLOUD_RADIUS)
      return false
    return !boxes.some(
      box =>
        Math.abs(x - box.x) < (width + box.width) / 2 &&
        Math.abs(y - box.y) < (height + box.height) / 2,
    )
  }

  for (const [index, { tag, count }] of tags.entries()) {
    const fontSize = fontSizeFor(count, scale)
    const word = wordWidth(tag, fontSize)
    const countText = String(count)
    const countWidth = (countText.length * 0.52 + 0.25) * COUNT_SIZE
    const innerWidth = word + countWidth
    const innerHeight = fontSize * 0.82 + 6 * scale
    const width = innerWidth + PAD_X * 2
    const height = innerHeight + PAD_Y * 2

    let spot: { x: number; y: number } | null = null
    if (index === 0) {
      const x = (rng() - 0.5) * 44
      const y = (rng() - 0.5) * 44
      if (fits(x, y, width, height)) spot = { x, y }
    }

    if (!spot) {
      const progress = index / Math.max(1, tags.length - 1)
      const limit = Math.min(1, 0.38 + progress * 0.8)
      for (let attempt = 0; attempt < 4000; attempt += 1) {
        const angle = rng() * Math.PI * 2
        const radius = Math.sqrt(rng()) * TAG_CLOUD_RADIUS * limit
        const x = radius * Math.cos(angle)
        const y = radius * Math.sin(angle)
        if (!fits(x, y, width, height)) continue
        spot = { x, y }
        break
      }
    }

    if (!spot) {
      const phase = rng() * Math.PI * 2
      for (let step = 0; step < 60_000; step += 1) {
        const radius = 2.2 * Math.sqrt(step)
        if (radius > TAG_CLOUD_RADIUS) break
        const angle = phase + step * GOLDEN_ANGLE
        const x = radius * Math.cos(angle)
        const y = radius * Math.sin(angle)
        if (!fits(x, y, width, height)) continue
        spot = { x, y }
        break
      }
    }

    if (!spot) return null
    boxes.push({ x: spot.x, y: spot.y, width, height })
    placements.push({
      tag,
      count,
      x: spot.x,
      y: spot.y,
      width,
      height,
      fontSize,
    })
  }

  return placements
}

export function tagDragLimit(stageWidth: number) {
  return Math.max(16, Math.min(36, stageWidth * 0.055))
}

export function clampTagCloudOffset(x: number, y: number, limit: number) {
  const length = Math.hypot(x, y)
  if (length <= limit || length === 0) return { x, y }
  const ratio = limit / length
  return { x: x * ratio, y: y * ratio }
}

export function tagAttractRange(stageWidth: number) {
  return Math.max(110, Math.min(220, stageWidth * 0.34))
}

export function tagAttractPull(stageWidth: number) {
  return Math.max(10, Math.min(22, stageWidth * 0.04))
}

/** Pull vector for a neighbour box towards a dragged box. */
export function tagAttraction(
  dx: number,
  dy: number,
  halfWidth: number,
  halfHeight: number,
  range: number,
  maxPull: number,
) {
  const distance = Math.hypot(dx, dy)
  if (distance === 0 || distance > range) return { x: 0, y: 0 }
  const ux = dx / distance
  const uy = dy / distance
  const ax = Math.abs(ux)
  const ay = Math.abs(uy)
  const contact = Math.min(
    ax > 1e-6 ? halfWidth / ax : Infinity,
    ay > 1e-6 ? halfHeight / ay : Infinity,
  )
  const falloff = (1 - distance / range) ** 1.25
  const reach = Math.min(maxPull * falloff, Math.max(0, distance - contact))
  return { x: ux * reach, y: uy * reach }
}

export interface TagCloudMotion {
  /** Drift amplitudes in container-width units (cqw). */
  x: number
  y: number
  rotate: number
  duration: number
  delay: number
}

function tagSeed(tag: string) {
  let hash = 2166136261
  for (let i = 0; i < tag.length; i += 1) {
    hash ^= tag.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function tagCloudMotion(tag: string): TagCloudMotion {
  const rng = createRng(tagSeed(tag) ^ 0x9e3779b9)
  const duration = 7.5 + rng() * 5.5
  return {
    x: 0.24 + rng() * 0.28,
    y: 0.18 + rng() * 0.22,
    rotate: 0.18 + rng() * 0.28,
    duration,
    delay: -rng() * duration,
  }
}

export function layoutTagCloud(tags: TagCloudInput[]): TagCloudPlacement[] {
  const ordered = [...tags].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
  for (let scale = 0.98; scale >= 0.5; scale -= 0.02) {
    const placed = pack(ordered, scale)
    if (placed) return placed
  }
  return []
}
