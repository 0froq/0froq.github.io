<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import { FROQ_LOGO_RUNS, FROQ_LOGO_SAMPLES, FROQ_LOGO_VIEW } from '~/utils/froqLogoSignature'

const props = withDefaults(
  defineProps<{
    animated?: boolean
    /** CSS width; height stays proportional to the viewBox */
    width?: string
  }>(),
  {
    animated: false,
    width: '80px',
  },
)

const reduceMotion = usePreferredReducedMotion()
const canvasEl = ref<HTMLCanvasElement | null>(null)

interface Vertex {
  x: number
  y: number
  w: number
  /** position along the signature, 0-1 */
  t: number
  inX: number
  inY: number
  outX: number
  outY: number
}

const vertices: Vertex[] = []
for (let i = 0; i + 3 < FROQ_LOGO_SAMPLES.length; i += 4) {
  vertices.push({
    x: FROQ_LOGO_SAMPLES[i]!,
    y: FROQ_LOGO_SAMPLES[i + 1]!,
    w: FROQ_LOGO_SAMPLES[i + 2]!,
    t: FROQ_LOGO_SAMPLES[i + 3]!,
    inX: 0,
    inY: 0,
    outX: 0,
    outY: 0,
  })
}

function segmentNormal(a: Vertex, b: Vertex) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  return { x: -dy / len, y: dx / len }
}

// A vertex whose direction nearly reverses gets two normals, so the outline does
// not fold over itself there.
const REVERSAL = (100 * Math.PI) / 180
for (let i = 0; i < vertices.length; i++) {
  const v = vertices[i]!
  const prev = vertices[Math.max(0, i - 1)]!
  const next = vertices[Math.min(vertices.length - 1, i + 1)]!
  const incoming = i > 0 ? segmentNormal(prev, v) : segmentNormal(v, next)
  const outgoing = i < vertices.length - 1 ? segmentNormal(v, next) : incoming
  const dot = incoming.x * outgoing.x + incoming.y * outgoing.y
  if (i > 0 && i < vertices.length - 1 && dot < Math.cos(REVERSAL)) {
    v.inX = incoming.x
    v.inY = incoming.y
    v.outX = outgoing.x
    v.outY = outgoing.y
    continue
  }
  let nx = incoming.x + outgoing.x
  let ny = incoming.y + outgoing.y
  const len = Math.hypot(nx, ny)
  if (len < 1e-6) {
    nx = outgoing.x
    ny = outgoing.y
  } else {
    nx /= len
    ny /= len
  }
  v.inX = nx
  v.inY = ny
  v.outX = nx
  v.outY = ny
}

/** First index whose t is at or past `t`. */
function indexAt(t: number) {
  for (let i = 0; i < vertices.length; i++) if (vertices[i]!.t >= t) return i
  return vertices.length - 1
}

interface Slice {
  start: number
  end: number
  alpha: number
  /** a slice may reach one sample past its own ends to hide a joint */
  extended: boolean
}

const slices: Slice[] = []
for (const run of FROQ_LOGO_RUNS) {
  const from = indexAt(run.from)
  const to = Math.max(from + 1, indexAt(run.to))
  if (run.alphaTo === undefined) {
    slices.push({
      start: Math.max(0, from - 1),
      end: Math.min(vertices.length - 1, to + 1),
      alpha: run.alpha,
      extended: true,
    })
    continue
  }
  // A ramping stroke is cut one sample at a time, so every sample carries its
  // own ink and no slice is left without geometry.
  for (let i = from; i < to; i++) {
    const k = (i - from) / Math.max(1, to - from)
    slices.push({
      start: i,
      end: i + 1,
      alpha: Math.round((run.alpha + (run.alphaTo - run.alpha) * k) * 100) / 100,
      extended: false,
    })
  }
}

// One fill per ink level, lightest first, so a denser stroke painted later
// covers the boundary it shares with a lighter one. Subpaths inside a single
// fill merge, which is why overlapping joins cannot stack into dark seams.
const groups = [...new Set(slices.map(slice => slice.alpha))]
  .sort((a, b) => a - b)
  .map(alpha => ({ alpha, slices: slices.filter(slice => slice.alpha === alpha) }))

/**
 * Closed outline of the centreline between two samples: one side out, the other
 * back. Filled nonzero, so a run is a single shape with no interior edges, and
 * the width is free to change continuously along it.
 */
function ringPoints(from: number, to: number) {
  const points: { x: number; y: number }[] = []
  for (let i = from; i <= to; i++) {
    const v = vertices[i]!
    const h = v.w / 2
    points.push({ x: v.x + v.outX * h, y: v.y + v.outY * h })
  }
  for (let i = to; i >= from; i--) {
    const v = vertices[i]!
    const h = v.w / 2
    points.push({ x: v.x - v.inX * h, y: v.y - v.inY * h })
  }
  return points
}

/** Round caps belong to the two ends of the whole pen stroke, not to every run. */
function capIndices(from: number, to: number) {
  const caps: number[] = []
  if (from === 0) caps.push(from)
  if (to === vertices.length - 1) caps.push(to)
  return caps
}

function ringPath(from: number, to: number) {
  const body = ringPoints(from, to)
    .map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join('')
  const caps = capIndices(from, to).map(index => {
    const v = vertices[index]!
    const r = (v.w / 2).toFixed(2)
    const d = v.w.toFixed(2)
    return (
      `M${(v.x - v.w / 2).toFixed(2)} ${v.y.toFixed(2)}` +
      `a${r} ${r} 0 1 0 ${d} 0` +
      `a${r} ${r} 0 1 0 -${d} 0Z`
    )
  })
  return `${body}Z${caps.join('')}`
}

const staticPaths = computed(() =>
  groups
    .map(group => ({
      alpha: group.alpha,
      d: group.slices.map(slice => ringPath(slice.start, slice.end)).join(''),
    }))
    .filter(group => group.d),
)

// Pen cycle. The window is [a, b] in signature order: it opens from the start
// while writing, then closes from the far end while the ink lifts.
const CYCLE_MS = 10_000
const WRITE_START = 0.02
const WRITE_END = 0.32
const ERASE_START = 0.42
const ERASE_END = 0.87

const VIEW = FROQ_LOGO_VIEW

let ctx: CanvasRenderingContext2D | null = null
let frame = 0
let timer = 0
let scale = 1
/** Resolved once per theme change: getComputedStyle every frame forces a style pass. */
let inkColor = ''

function fit() {
  const el = canvasEl.value
  if (!el) return
  // Past 2x there is nothing to see on a 140px mark, only pixels to fill.
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const css = el.getBoundingClientRect().width || Number.parseFloat(props.width) || 80
  const width = Math.max(1, Math.round(css * dpr))
  const height = Math.max(1, Math.round((css * VIEW.height * dpr) / VIEW.width))
  if (el.width !== width || el.height !== height) {
    el.width = width
    el.height = height
  }
  scale = width / VIEW.width
}

function windowAt(now: number) {
  const p = (now % CYCLE_MS) / CYCLE_MS
  if (p < WRITE_START) return { a: 0, b: 0 }
  if (p < WRITE_END) return { a: 0, b: (p - WRITE_START) / (WRITE_END - WRITE_START) }
  if (p < ERASE_START) return { a: 0, b: 1 }
  if (p < ERASE_END) return { a: 0, b: 1 - (p - ERASE_START) / (ERASE_END - ERASE_START) }
  return { a: 0, b: 0 }
}

function addRing(context: CanvasRenderingContext2D, from: number, to: number) {
  const points = ringPoints(from, to)
  const first = points[0]
  if (!first) return
  context.moveTo(first.x, first.y)
  for (let i = 1; i < points.length; i++) context.lineTo(points[i]!.x, points[i]!.y)
  context.closePath()
  for (const index of capIndices(from, to)) {
    const v = vertices[index]!
    const r = v.w / 2
    context.moveTo(v.x + r, v.y)
    context.arc(v.x, v.y, r, 0, Math.PI * 2, true)
  }
}

/** Draw the visible span: per ink group, the runs the pen has reached. */
function render(a: number, b: number) {
  if (!ctx || !canvasEl.value) return
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.clearRect(0, 0, VIEW.width, VIEW.height)
  if (b <= 0 || b <= a) return

  ctx.fillStyle = inkColor
  for (const group of groups) {
    let touched = false
    ctx.beginPath()
    for (const slice of group.slices) {
      const fromT = vertices[slice.start]!.t
      const toT = vertices[slice.end]!.t
      if (fromT >= b) continue
      const end = toT <= b ? slice.end : indexAt(b)
      if (end <= slice.start) continue
      addRing(ctx, slice.start, Math.max(slice.start + 1, end))
      touched = true
    }
    if (!touched) continue
    ctx.globalAlpha = group.alpha
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

/**
 * Only the write and erase spans change pixels. Through the hold and the blank
 * gap the loop stops and a single timer wakes it for the next edge, so an idle
 * logo costs nothing per frame.
 */
function movingAt(now: number) {
  const p = (now % CYCLE_MS) / CYCLE_MS
  return (p >= WRITE_START && p < WRITE_END) || (p >= ERASE_START && p < ERASE_END)
}

function wakeAt(now: number) {
  const p = (now % CYCLE_MS) / CYCLE_MS
  const edges = [WRITE_START, WRITE_END, ERASE_START, ERASE_END, 1]
  const next = edges.find(edge => edge > p) ?? 1
  timer = window.setTimeout(
    () => {
      frame = requestAnimationFrame(tick)
    },
    Math.max(16, (next - p) * CYCLE_MS),
  )
}

function tick(now: number) {
  const { a, b } = windowAt(now)
  render(a, b)
  if (movingAt(now)) frame = requestAnimationFrame(tick)
  else wakeAt(now)
}

function readInk() {
  const el = canvasEl.value
  inkColor = el ? getComputedStyle(el).color : ''
}

function start() {
  const el = canvasEl.value
  if (!el) return
  ctx = el.getContext('2d')
  if (!ctx) return
  fit()
  readInk()
  if (reduceMotion.value === 'reduce') {
    render(0, 1)
    return
  }
  frame = requestAnimationFrame(tick)
}

function onResize() {
  fit()
  readInk()
  if (!frame && !timer) frame = requestAnimationFrame(tick)
}

// The mark follows the theme colour, which changes by class on <html>.
let themeObserver: MutationObserver | undefined

watch(reduceMotion, () => {
  if (!props.animated) return
  if (frame) cancelAnimationFrame(frame)
  window.clearTimeout(timer)
  frame = 0
  timer = 0
  if (reduceMotion.value === 'reduce') render(0, 1)
  else frame = requestAnimationFrame(tick)
})

onMounted(() => {
  if (!props.animated) return
  start()
  window.addEventListener('resize', onResize)
  themeObserver = new MutationObserver(() => {
    readInk()
    if (reduceMotion.value === 'reduce') render(0, 1)
  })
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'style', 'data-theme'],
  })
})

onBeforeUnmount(() => {
  if (frame) cancelAnimationFrame(frame)
  window.clearTimeout(timer)
  themeObserver?.disconnect()
  window.removeEventListener('resize', onResize)
})
</script>

<template>
  <canvas
    v-if="animated"
    ref="canvasEl"
    class="froq-logo froq-logo--canvas"
    :style="{ width }"
    aria-hidden="true"
  />
  <svg
    v-else
    class="froq-logo"
    :style="{ width }"
    :viewBox="`0 0 ${VIEW.width} ${VIEW.height}`"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      v-for="(layer, index) in staticPaths"
      :key="index"
      :d="layer.d"
      :fill-opacity="layer.alpha"
      fill="currentColor"
    />
  </svg>
</template>

<style scoped>
.froq-logo {
  display: block;
  overflow: visible;
}

.froq-logo--canvas {
  aspect-ratio: 204 / 134;
  height: auto;
}

.froq-logo path {
  transition: fill 0.2s ease;
}
</style>
