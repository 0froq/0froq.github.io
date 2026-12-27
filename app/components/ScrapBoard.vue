<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import type { ScrapReactionState } from '../utils/scraps'
import type { ScrapNote, ScrapStack } from '../utils/scrapsModel'
import type {
  ScrapAnchor,
  ScrapBoardCardInput,
  ScrapBoardLayout,
  ScrapBoardThreadPath,
} from '../utils/scrapBoard'
import {
  buildScrapThreadSegment,
  layoutScrapBoard,
  orderScrapsForBoard,
  projectionCurve,
  resistScrapVerticalDrag,
  scrapCardSeed,
  scrapTimelineBounds,
  settleScrapVerticalPosition,
} from '../utils/scrapBoard'
import ScrapCard from './ScrapCard.vue'
import ScrapReactMenu from './ScrapReactMenu.vue'

const ANCHOR_STORAGE_KEY = 'froq-scrap-anchors'
const DRAG_THRESHOLD = 3
const CLICK_SUPPRESS_MS = 400
const ELASTIC_RETURN_MS = 420
const TIMELINE_BATCH = 12
const ENTER_STEP_MS = 38
const ENTER_MAX_INDEX = 14

interface DragSession {
  id: string
  pointerId: number
  element: HTMLElement
  pointerX: number
  pointerY: number
  scrollX: number
  scrollY: number
  cardX: number
  cardY: number
  slotY: number
  minX: number
  maxX: number
  minY: number
  maxY: number
  moved: boolean
}

const props = withDefaults(
  defineProps<{
    notes: ScrapNote[]
    stacks: ScrapStack[]
    reactions: Record<string, ScrapReactionState>
    stickyTop?: number
    wantReactions: (ids: string[]) => void
  }>(),
  {
    stickyTop: 0,
  },
)

const emit = defineEmits<{
  react: [id: string, emoji: string]
}>()

const boardEl = ref<HTMLElement | null>(null)
const timelineCanvasEl = ref<HTMLElement | null>(null)
const sentinelEl = ref<HTMLElement | null>(null)
const layout = shallowRef<ScrapBoardLayout | null>(null)
const visibleTimelineCount = ref(0)
const canvasWidth = ref(0)
const hoveredId = ref<string | null>(null)
const focusedId = ref<string | null>(null)
const focusedStackId = ref<string | null>(null)
const draggingId = ref<string | null>(null)
const draggingOffset = ref<{ x: number; y: number } | null>(null)

const menu = shallowRef<{ id: string; x: number; y: number } | null>(null)
const menuEl = ref<HTMLElement | null>(null)

let anchors: Record<string, ScrapAnchor> = {}
let dragSession: DragSession | null = null
let suppressClickId: string | null = null
let suppressClickUntil = 0
let elasticFrame = 0

const orderedNotes = computed(() => orderScrapsForBoard(props.notes))
const pinnedNotes = computed(() => orderedNotes.value.filter(note => note.pinned))
const timelineNotes = computed(() => orderedNotes.value.filter(note => !note.pinned))
const visibleTimelineNotes = computed(() =>
  timelineNotes.value.slice(0, visibleTimelineCount.value),
)
const visibleNotes = computed(() => [...pinnedNotes.value, ...visibleTimelineNotes.value])
const hasMoreTimeline = computed(
  () => visibleTimelineNotes.value.length < timelineNotes.value.length,
)
const orderIndex = computed(
  () => new Map(orderedNotes.value.map((note, index) => [note.id, index])),
)
const noteById = computed(() => new Map(props.notes.map(note => [note.id, note])))
const stackByNote = computed(() => {
  const map = new Map<string, ScrapStack>()
  for (const stack of props.stacks) {
    for (const noteId of stack.noteIds) map.set(noteId, stack)
  }
  return map
})

const stackOldestIndex = computed(() => {
  const indexById = new Map(timelineNotes.value.map((note, index) => [note.id, index]))
  const oldest = new Map<string, number>()
  for (const note of timelineNotes.value) {
    const stack = stackByNote.value.get(note.id)
    if (!stack) continue
    const index = indexById.get(note.id) ?? 0
    const current = oldest.get(stack.id)
    if (current === undefined || index > current) oldest.set(stack.id, index)
  }
  return oldest
})

function expandTimelineCount(base: number): number {
  const total = timelineNotes.value.length
  let count = Math.min(total, Math.max(0, base))
  let cursor = 0
  while (cursor < count) {
    const note = timelineNotes.value[cursor]
    cursor += 1
    if (!note) continue
    const stack = stackByNote.value.get(note.id)
    const oldest = stack ? stackOldestIndex.value.get(stack.id) : undefined
    if (oldest !== undefined && oldest + 1 > count) count = Math.min(total, oldest + 1)
  }
  return count
}

visibleTimelineCount.value = expandTimelineCount(TIMELINE_BATCH)

const activeNoteIds = computed<Set<string> | null>(() => {
  if (focusedStackId.value) {
    const stack = props.stacks.find(item => item.id === focusedStackId.value)
    return stack ? new Set(stack.noteIds) : null
  }
  const activeNote = focusedId.value ?? hoveredId.value
  if (!activeNote) return null
  const stack = stackByNote.value.get(activeNote)
  return new Set(stack ? stack.noteIds : [activeNote])
})

const activeStackId = computed<string | null>(() => {
  if (focusedStackId.value) return focusedStackId.value
  const activeNote = focusedId.value ?? hoveredId.value
  if (!activeNote) return null
  return stackByNote.value.get(activeNote)?.id ?? null
})

const menuNote = computed(() => {
  const id = menu.value?.id
  return id ? (noteById.value.get(id) ?? null) : null
})

const layoutReady = computed(() => Boolean(layout.value))

const liveTimelineThreads = computed<ScrapBoardThreadPath[]>(() => {
  const current = layout.value
  if (!current) return []
  const offset = draggingOffset.value
  const dragId = draggingId.value
  if (!dragId || !offset) return current.timelineThreads
  return current.timelineThreads.map(thread => {
    if (thread.fromId !== dragId && thread.toId !== dragId) return thread
    const from = current.placements[thread.fromId]
    const to = current.placements[thread.toId]
    if (!from || !to) return thread
    const fromX = from.x + from.width / 2 + (thread.fromId === dragId ? offset.x : 0)
    const fromY = from.y + (thread.fromId === dragId ? offset.y : 0)
    const toX = to.x + to.width / 2 + (thread.toId === dragId ? offset.x : 0)
    const toY = to.y + (thread.toId === dragId ? offset.y : 0)
    const d = buildScrapThreadSegment({ x: fromX, y: fromY }, { x: toX, y: toY })
    return d ? { ...thread, d } : thread
  })
})

const markerNoteId = computed<string | null>(() => {
  if (focusedStackId.value) return null
  return draggingId.value ?? focusedId.value ?? hoveredId.value
})

const axisMarker = computed(() => {
  const current = layout.value
  const id = markerNoteId.value
  if (!current || !id) return null
  const note = noteById.value.get(id)
  const placement = current.placements[id]
  if (!note || note.pinned || !placement) return null
  let origin: { x: number; y: number } | null = null
  for (const lane of current.lanes) {
    const dot = lane.dots.find(item => item.noteId === id)
    if (dot) {
      origin = { x: dot.x, y: dot.y }
      break
    }
  }
  if (!origin) {
    const dot = current.axis.dots.find(item => item.noteId === id)
    if (dot) origin = { x: dot.x, y: dot.y }
  }
  if (!origin) return null
  const offset = draggingId.value === id ? draggingOffset.value : null
  const cardX = placement.x + (offset?.x ?? 0)
  const cardY = placement.y + (offset?.y ?? 0)
  return {
    originX: origin.x,
    originY: origin.y,
    path: projectionCurve(origin.x, origin.y, cardX, cardY + placement.height / 2),
    label: note.createdAt ? `${note.createdAt.slice(0, 10)} ${note.createdAt.slice(11, 16)}` : '',
  }
})

const pinnedCanvasStyle = computed(() =>
  layout.value && layout.value.pinnedHeight
    ? { height: `${layout.value.pinnedHeight}px` }
    : undefined,
)

const timelineCanvasStyle = computed(() =>
  layout.value && layout.value.timelineHeight
    ? { height: `${layout.value.timelineHeight}px` }
    : undefined,
)

const boardStyle = computed(() => ({ '--scrap-sticky-top': `${props.stickyTop}px` }))

let frame = 0
let observedWidth = 0
let mounted = false
let resizeObserver: ResizeObserver | null = null
let sentinelObserver: IntersectionObserver | null = null
let loadingMore = false

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function easeOutBack(progress: number): number {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * (progress - 1) ** 3 + c1 * (progress - 1) ** 2
}

function toneColor(tone: number): string {
  return `var(--scrap-thread-${tone})`
}

function enterDelay(noteIds: string[]): string {
  let max = 0
  for (const noteId of noteIds) {
    const index = Math.min(orderIndex.value.get(noteId) ?? 0, ENTER_MAX_INDEX)
    if (index > max) max = index
  }
  return `${max * ENTER_STEP_MS}ms`
}

function threadDelay(thread: ScrapBoardThreadPath): string {
  return enterDelay([thread.fromId, thread.toId])
}

function laneDelay(dots: Array<{ noteId: string }>): string {
  return enterDelay(dots.map(dot => dot.noteId))
}

function loadAnchors(): void {
  try {
    const raw = window.localStorage.getItem(ANCHOR_STORAGE_KEY)
    if (!raw) return
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return
    const next: Record<string, ScrapAnchor> = {}
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue
      const record = value as Record<string, unknown>
      if (
        typeof record.x === 'number' &&
        Number.isFinite(record.x) &&
        typeof record.y === 'number' &&
        Number.isFinite(record.y)
      ) {
        next[id] = { x: record.x, y: record.y }
      }
    }
    anchors = next
  } catch {
    // Unreadable local anchors are ignored; layout still works for this session.
  }
}

function saveAnchors(): void {
  try {
    window.localStorage.setItem(ANCHOR_STORAGE_KEY, JSON.stringify(anchors))
  } catch {
    // Storage can be unavailable; the drag still holds for this session.
  }
}

function cardStyle(note: ScrapNote): Record<string, string> {
  const seed = scrapCardSeed(note.id)
  const placement = layout.value?.placements[note.id]
  const style: Record<string, string> = {
    '--w': `${placement?.width ?? seed.width}px`,
    '--r': `${placement?.rotation ?? seed.rotation}rad`,
    '--i': String(orderIndex.value.get(note.id) ?? 0),
  }
  if (placement) {
    style['--x'] = `${placement.x}px`
    style['--y'] = `${placement.y}px`
  } else if (layout.value) {
    style.visibility = 'hidden'
  }
  if (draggingId.value === note.id && draggingOffset.value) {
    style['--tx'] = `${draggingOffset.value.x}px`
    style['--ty'] = `${draggingOffset.value.y}px`
  }
  const stack = stackByNote.value.get(note.id)
  const tone = stack ? layout.value?.tones[stack.id] : undefined
  if (tone) style['--thread-color'] = toneColor(tone)
  return style
}

function isDimmed(noteId: string): boolean {
  const active = activeNoteIds.value
  return active ? !active.has(noteId) : false
}

function isActive(noteId: string): boolean {
  return activeNoteIds.value?.has(noteId) ?? false
}

function isDotDimmed(noteId: string): boolean {
  const active = activeNoteIds.value
  return active ? !active.has(noteId) : false
}

function isLaneDimmed(stackId: string): boolean {
  const active = activeNoteIds.value
  if (!active) return false
  return stackId !== activeStackId.value
}

function isThreadDimmed(thread: ScrapBoardThreadPath): boolean {
  const active = activeNoteIds.value
  if (!active) return false
  return !active.has(thread.fromId) || !active.has(thread.toId)
}

function onHover(noteId: string, active: boolean): void {
  if (active) hoveredId.value = noteId
  else if (hoveredId.value === noteId) hoveredId.value = null
}

function toggleFocus(noteId: string): void {
  focusedStackId.value = null
  focusedId.value = focusedId.value === noteId ? null : noteId
}

function toggleStackFocus(stackId: string): void {
  focusedId.value = null
  focusedStackId.value = focusedStackId.value === stackId ? null : stackId
}

function clearFocus(): void {
  focusedId.value = null
  focusedStackId.value = null
  hoveredId.value = null
}

function onBoardClick(event: MouseEvent): void {
  const target = event.target
  if (target instanceof Element && target.closest('[data-scrap-card], a, button')) return
  clearFocus()
}

function onBoardClickCapture(event: MouseEvent): void {
  if (!suppressClickId || performance.now() >= suppressClickUntil) {
    suppressClickId = null
    return
  }
  const target = event.target
  const card = target instanceof Element ? target.closest<HTMLElement>('[data-scrap-card]') : null
  if (card?.dataset.scrapCard !== suppressClickId) {
    suppressClickId = null
    return
  }
  suppressClickId = null
  suppressClickUntil = 0
  event.stopPropagation()
  event.preventDefault()
}

function closeMenu(): void {
  menu.value = null
}

function clampMenu(): void {
  const el = menuEl.value
  if (!el || !menu.value) return
  const rect = el.getBoundingClientRect()
  const pad = 8
  let x = menu.value.x
  let y = menu.value.y
  if (x + rect.width > window.innerWidth - pad) x = window.innerWidth - pad - rect.width
  if (y + rect.height > window.innerHeight - pad) y = window.innerHeight - pad - rect.height
  menu.value = {
    id: menu.value.id,
    x: Math.max(pad, x),
    y: Math.max(pad, y),
  }
}

async function openMenu(event: MouseEvent, id: string): Promise<void> {
  event.preventDefault()
  menu.value = { id, x: event.clientX, y: event.clientY }
  await nextTick()
  clampMenu()
}

function onMenuReact(emoji: string): void {
  const id = menu.value?.id
  if (!id) return
  emit('react', id, emoji)
  closeMenu()
}

function onWindowKey(event: KeyboardEvent): void {
  if (event.key !== 'Escape') return
  if (menu.value) {
    closeMenu()
    return
  }
  clearFocus()
}

function onWindowPointerDown(event: PointerEvent): void {
  const el = menuEl.value
  if (!el || !menu.value) return
  if (event.target instanceof Node && el.contains(event.target)) return
  closeMenu()
}

function endDragSession(): DragSession | null {
  const session = dragSession
  dragSession = null
  if (!session) return null
  window.removeEventListener('pointermove', onDragPointerMove)
  window.removeEventListener('pointerup', onDragPointerUp)
  window.removeEventListener('pointercancel', onDragPointerUp)
  try {
    session.element.releasePointerCapture(session.pointerId)
  } catch {
    // Pointer capture may already be released by the browser.
  }
  return session
}

function finishDrag(): void {
  if (elasticFrame) {
    cancelAnimationFrame(elasticFrame)
    elasticFrame = 0
  }
  endDragSession()
  draggingId.value = null
  draggingOffset.value = null
}

function onBoardPointerDown(event: PointerEvent): void {
  if (event.pointerType === 'mouse' && event.button !== 0) return
  if (dragSession || elasticFrame || !layout.value) return
  const target = event.target
  if (!(target instanceof Element)) return
  if (target.closest('a, button, input, textarea, label, select')) return
  const cardEl = target.closest<HTMLElement>('[data-scrap-card]')
  if (!cardEl) return
  const id = cardEl.dataset.scrapCard
  if (!id) return
  const note = noteById.value.get(id)
  if (!note || note.pinned) return
  const placement = layout.value.placements[id]
  if (!placement) return
  const bounds = scrapTimelineBounds(canvasWidth.value, placement.width)
  dragSession = {
    id,
    pointerId: event.pointerId,
    element: cardEl,
    pointerX: event.clientX,
    pointerY: event.clientY,
    scrollX: window.scrollX,
    scrollY: window.scrollY,
    cardX: placement.x,
    cardY: placement.y,
    slotY: placement.slotY,
    minX: bounds.left,
    maxX: bounds.right,
    minY: 0,
    maxY: Math.max(0, layout.value.timelineHeight - placement.height),
    moved: false,
  }
  try {
    cardEl.setPointerCapture(event.pointerId)
  } catch {
    // Capture is optional; the window listeners still receive pointer moves.
  }
  window.addEventListener('pointermove', onDragPointerMove)
  window.addEventListener('pointerup', onDragPointerUp)
  window.addEventListener('pointercancel', onDragPointerUp)
}

function onDragPointerMove(event: PointerEvent): void {
  const session = dragSession
  if (!session || event.pointerId !== session.pointerId) return
  const rawX = event.clientX + window.scrollX - session.pointerX - session.scrollX
  const rawY = event.clientY + window.scrollY - session.pointerY - session.scrollY
  if (
    !session.moved &&
    Math.hypot(event.clientX - session.pointerX, event.clientY - session.pointerY) < DRAG_THRESHOLD
  ) {
    return
  }
  session.moved = true
  if (draggingId.value !== session.id) {
    draggingId.value = session.id
    hoveredId.value = null
    closeMenu()
  }
  const nextX = clamp(session.cardX + rawX, session.minX, session.maxX)
  const resisted = resistScrapVerticalDrag(session.cardY, session.slotY, rawY)
  const nextY = clamp(resisted.y, session.minY, session.maxY)
  draggingOffset.value = { x: nextX - session.cardX, y: nextY - session.cardY }
  if (event.cancelable) event.preventDefault()
}

function onDragPointerUp(event: PointerEvent): void {
  const current = dragSession
  if (!current || event.pointerId !== current.pointerId) return
  const cancelled = event.type === 'pointercancel'
  const moved = current.moved
  const offset = draggingOffset.value ?? { x: 0, y: 0 }
  const finalX = current.cardX + offset.x
  const finalY = current.cardY + offset.y
  endDragSession()
  if (!moved || cancelled) {
    draggingId.value = null
    draggingOffset.value = null
    return
  }
  suppressClickId = current.id
  suppressClickUntil = performance.now() + CLICK_SUPPRESS_MS
  const targetX = clamp(finalX, current.minX, current.maxX)
  const targetY = clamp(
    settleScrapVerticalPosition(finalY, current.slotY),
    current.minY,
    current.maxY,
  )
  const commit = (): void => {
    anchors = {
      ...anchors,
      [current.id]: {
        x: Math.round(targetX * 10) / 10,
        y: Math.round(targetY * 10) / 10,
      },
    }
    saveAnchors()
    draggingId.value = null
    draggingOffset.value = null
    applyLayout()
  }
  const needsElasticReturn = Math.abs(targetY - finalY) > 0.5 && !prefersReducedMotion()
  if (!needsElasticReturn) {
    commit()
    return
  }
  draggingId.value = current.id
  const startOffsetX = offset.x
  const startOffsetY = offset.y
  const targetOffsetY = targetY - current.cardY
  const startedAt = performance.now()
  const tick = (now: number): void => {
    const progress = Math.min(1, (now - startedAt) / ELASTIC_RETURN_MS)
    const eased = easeOutBack(progress)
    const nextY = startOffsetY + (targetOffsetY - startOffsetY) * eased
    draggingOffset.value = { x: startOffsetX, y: nextY }
    if (progress < 1) {
      elasticFrame = requestAnimationFrame(tick)
      return
    }
    elasticFrame = 0
    commit()
  }
  elasticFrame = requestAnimationFrame(tick)
}

async function loadMoreTimeline(): Promise<void> {
  if (loadingMore) return
  const total = timelineNotes.value.length
  if (visibleTimelineCount.value >= total) return
  loadingMore = true
  visibleTimelineCount.value = expandTimelineCount(visibleTimelineCount.value + TIMELINE_BATCH)
  try {
    await nextTick()
    applyLayout()
  } finally {
    loadingMore = false
  }
  if (!hasMoreTimeline.value) {
    sentinelObserver?.disconnect()
    sentinelObserver = null
  }
}

function measureCards(): ScrapBoardCardInput[] {
  const board = boardEl.value
  const cards: ScrapBoardCardInput[] = []
  for (const note of visibleNotes.value) {
    const el = board?.querySelector<HTMLElement>(`[data-scrap-card="${note.id}"]`)
    cards.push({
      id: note.id,
      height: el?.offsetHeight ?? 96,
      createdAt: note.createdAt,
      pinned: note.pinned,
    })
  }
  return cards
}

function canvasWidthNow(): number {
  return timelineCanvasEl.value?.clientWidth || boardEl.value?.clientWidth || 0
}

function applyLayout(): void {
  if (!mounted) return
  const width = canvasWidthNow()
  if (!width) return
  observedWidth = width
  canvasWidth.value = width
  layout.value = layoutScrapBoard({
    cards: measureCards(),
    stacks: props.stacks,
    canvasWidth: width,
    anchors,
  })
}

function scheduleLayout(): void {
  if (!mounted || frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    applyLayout()
  })
}

watch(
  () => props.reactions,
  () => scheduleLayout(),
)

watch(
  () => visibleNotes.value.map(note => note.id),
  ids => props.wantReactions(ids),
  { immediate: true },
)

onMounted(() => {
  mounted = true
  loadAnchors()
  applyLayout()
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      const width = canvasWidthNow()
      if (width && width !== observedWidth) scheduleLayout()
    })
    if (boardEl.value) resizeObserver.observe(boardEl.value)
    if (timelineCanvasEl.value) resizeObserver.observe(timelineCanvasEl.value)
  }
  if (typeof IntersectionObserver === 'undefined') {
    visibleTimelineCount.value = timelineNotes.value.length
    void nextTick().then(() => applyLayout())
  } else if (sentinelEl.value) {
    sentinelObserver = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) void loadMoreTimeline()
      },
      { rootMargin: '600px 0px' },
    )
    sentinelObserver.observe(sentinelEl.value)
  }
  document.fonts?.ready.then(() => scheduleLayout()).catch(() => {})
  window.addEventListener('keydown', onWindowKey)
  window.addEventListener('pointerdown', onWindowPointerDown)
  window.addEventListener('scroll', closeMenu, true)
  window.addEventListener('resize', clampMenu)
})

onBeforeUnmount(() => {
  mounted = false
  finishDrag()
  if (frame) cancelAnimationFrame(frame)
  resizeObserver?.disconnect()
  sentinelObserver?.disconnect()
  sentinelObserver = null
  window.removeEventListener('keydown', onWindowKey)
  window.removeEventListener('pointerdown', onWindowPointerDown)
  window.removeEventListener('scroll', closeMenu, true)
  window.removeEventListener('resize', clampMenu)
})
</script>

<template>
  <div
    ref="boardEl"
    class="scrapboard"
    :data-ready="layoutReady ? '' : undefined"
    :style="boardStyle"
    @click.capture="onBoardClickCapture"
    @click="onBoardClick"
    @pointerdown="onBoardPointerDown"
  >
    <div
      v-if="pinnedNotes.length"
      class="scrapboard-pinned"
    >
      <div
        class="scrapboard-canvas scrapboard-pinned-canvas"
        :style="pinnedCanvasStyle"
      >
        <svg
          v-if="layout && layout.pinnedThreads.length"
          class="scrapboard-layer scrapboard-threads"
          :viewBox="`0 0 ${canvasWidth} ${layout.pinnedHeight}`"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            v-for="thread in layout.pinnedThreads"
            :key="thread.key"
            class="scrapboard-thread-line"
            :class="{ 'is-dimmed': isThreadDimmed(thread) }"
            :d="thread.d"
            :style="{ stroke: toneColor(thread.tone), animationDelay: threadDelay(thread) }"
          />
        </svg>
        <ScrapCard
          v-for="note in pinnedNotes"
          :key="note.id"
          :note="note"
          :reactions="reactions[note.id]"
          :placed="layoutReady"
          :threaded="stackByNote.has(note.id)"
          :dimmed="isDimmed(note.id)"
          :active="isActive(note.id)"
          :style="cardStyle(note)"
          data-enter
          @hover="active => onHover(note.id, active)"
          @toggle="toggleFocus(note.id)"
          @react="emoji => emit('react', note.id, emoji)"
          @menu="event => openMenu(event, note.id)"
        />
      </div>
    </div>

    <div
      v-if="timelineNotes.length"
      class="scrapboard-timeline"
    >
      <div
        ref="timelineCanvasEl"
        class="scrapboard-canvas scrapboard-timeline-canvas"
        :style="timelineCanvasStyle"
      >
        <svg
          v-if="layout"
          class="scrapboard-layer scrapboard-axis"
          :viewBox="`0 0 ${canvasWidth} ${layout.timelineHeight}`"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            class="scrapboard-axis-line"
            :d="layout.axis.path"
          />
          <g
            v-for="tick in layout.axis.ticks"
            :key="tick.key"
          >
            <line
              class="scrapboard-axis-tick"
              :x1="tick.x"
              :x2="tick.x - (layout.axis.wide ? 7 : 4)"
              :y1="tick.y"
              :y2="tick.y"
            />
          </g>
          <circle
            v-for="dot in layout.axis.dots"
            :key="dot.noteId"
            class="scrapboard-axis-dot"
            :class="{
              'is-dimmed': isDotDimmed(dot.noteId),
              'is-active': dot.noteId === markerNoteId,
            }"
            :cx="dot.x"
            :cy="dot.y"
            r="2.2"
            :style="{ animationDelay: enterDelay([dot.noteId]) }"
          />
          <g
            v-for="lane in layout.lanes"
            :key="lane.id"
            class="scrapboard-lane"
            :class="{ 'is-dimmed': isLaneDimmed(lane.id) }"
            :style="{ color: toneColor(lane.tone) }"
          >
            <path
              class="scrapboard-lane-line"
              :d="lane.path"
              :style="{ animationDelay: laneDelay(lane.dots) }"
            />
            <circle
              v-for="dot in lane.dots"
              :key="dot.noteId"
              class="scrapboard-lane-dot"
              :class="{
                'is-dimmed': isDotDimmed(dot.noteId),
                'is-active': dot.noteId === markerNoteId,
              }"
              :cx="dot.x"
              :cy="dot.y"
              :r="dot.noteId === markerNoteId ? 5.4 : activeNoteIds?.has(dot.noteId) ? 4.4 : 3.4"
              :style="{ animationDelay: enterDelay([dot.noteId]) }"
            />
            <path
              class="scrapboard-lane-hit"
              :d="lane.path"
              @click.stop="toggleStackFocus(lane.id)"
            />
          </g>
          <g
            v-if="axisMarker"
            class="scrapboard-focus"
          >
            <path :d="axisMarker.path" />
            <circle
              :cx="axisMarker.originX"
              :cy="axisMarker.originY"
              r="4"
            />
          </g>
        </svg>

        <svg
          v-if="layout && liveTimelineThreads.length"
          class="scrapboard-layer scrapboard-threads"
          :viewBox="`0 0 ${canvasWidth} ${layout.timelineHeight}`"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            v-for="thread in liveTimelineThreads"
            :key="thread.key"
            class="scrapboard-thread-line"
            :class="{ 'is-dimmed': isThreadDimmed(thread) }"
            :d="thread.d"
            :style="{ stroke: toneColor(thread.tone), animationDelay: threadDelay(thread) }"
          />
        </svg>

        <div
          v-if="axisMarker && axisMarker.label"
          class="scrapboard-axis-chip"
          :class="layout?.axis.wide ? 'is-side-left' : 'is-side-right'"
          :style="{ left: `${axisMarker.originX}px`, top: `${axisMarker.originY}px` }"
        >
          {{ axisMarker.label }}
        </div>

        <ScrapCard
          v-for="note in visibleTimelineNotes"
          :key="note.id"
          :note="note"
          :reactions="reactions[note.id]"
          :placed="layoutReady"
          :threaded="stackByNote.has(note.id)"
          :dimmed="isDimmed(note.id)"
          :active="isActive(note.id)"
          :draggable="true"
          :dragging="draggingId === note.id"
          :style="cardStyle(note)"
          data-enter
          @hover="active => onHover(note.id, active)"
          @toggle="toggleFocus(note.id)"
          @react="emoji => emit('react', note.id, emoji)"
          @menu="event => openMenu(event, note.id)"
        />
      </div>
      <div
        v-if="hasMoreTimeline"
        ref="sentinelEl"
        class="scrapboard-sentinel"
        aria-hidden="true"
      />
    </div>
  </div>

  <Teleport to="body">
    <div
      v-if="menu && menuNote"
      ref="menuEl"
      un-fixed
      un-z-50
      :style="{ left: `${menu.x}px`, top: `${menu.y}px` }"
      @contextmenu.prevent
    >
      <ScrapReactMenu
        :scrap-id="menuNote.id"
        :reactions="reactions[menuNote.id]"
        @react="onMenuReact"
      />
    </div>
  </Teleport>
</template>

<style scoped>
.scrapboard {
  --scrap-thread-1: var(--colored-ink);
  --scrap-thread-2: var(--wry);
  --scrap-thread-3: color-mix(in srgb, var(--colored-ink) 55%, var(--wry));

  position: relative;
  width: 100%;
}

.scrapboard-canvas {
  position: relative;
}

.scrapboard:not([data-ready]) .scrapboard-canvas {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.25rem;
}

.scrapboard-pinned {
  position: sticky;
  top: var(--scrap-sticky-top, 0px);
  z-index: 3;
  padding-top: 1rem;
  padding-bottom: 1.15rem;
  border-bottom: 1px solid color-mix(in srgb, var(--line) 80%, transparent);
  background: var(--paper);
  box-shadow: 0 10px 12px -14px var(--float-shadow);
}

.scrapboard-timeline {
  position: relative;
}

.scrapboard-sentinel {
  height: 1px;
  width: 100%;
  pointer-events: none;
}

.scrapboard-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.scrapboard-axis,
.scrapboard-threads {
  z-index: 0;
}

@keyframes scrapboard-line-in {
  from {
    opacity: 0;
  }
}

html:not([data-ready]) .scrapboard-axis-line,
html:not([data-ready]) .scrapboard-axis-tick,
html:not([data-ready]) .scrapboard-axis-dot,
html:not([data-ready]) .scrapboard-lane-line,
html:not([data-ready]) .scrapboard-lane-dot,
html:not([data-ready]) .scrapboard-thread-line {
  opacity: 0;
}

html[data-ready] .scrapboard-axis-line,
html[data-ready] .scrapboard-axis-tick,
html[data-ready] .scrapboard-axis-dot,
html[data-ready] .scrapboard-lane-line,
html[data-ready] .scrapboard-lane-dot,
html[data-ready] .scrapboard-thread-line {
  animation: scrapboard-line-in 460ms var(--ease-out) backwards;
}

.scrapboard-focus {
  animation: scrapboard-line-in 180ms var(--ease-out);
}

.scrapboard-axis-line {
  fill: none;
  stroke: var(--line);
  stroke-width: 1.2;
  stroke-linecap: round;
  opacity: 0.85;
  vector-effect: non-scaling-stroke;
}

.scrapboard-axis-tick {
  stroke: var(--line);
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
}

.scrapboard-axis-dot {
  fill: var(--muted);
  transition: opacity 200ms var(--ease-out);
}

.scrapboard-axis-dot.is-dimmed {
  opacity: 0.2;
}

.scrapboard-axis-dot.is-active {
  fill: var(--colored-ink);
}

.scrapboard-lane {
  color: var(--colored-ink);
  transition: opacity 200ms var(--ease-out);
}

.scrapboard-lane.is-dimmed {
  opacity: 0.18;
}

.scrapboard-lane-line {
  fill: none;
  stroke: currentColor;
  stroke-width: 2.2;
  stroke-linecap: round;
  opacity: 0.85;
  vector-effect: non-scaling-stroke;
}

.scrapboard-lane-dot {
  fill: currentColor;
  stroke: var(--paper);
  stroke-width: 1.4;
  transition: opacity 200ms var(--ease-out);
}

.scrapboard-lane-dot.is-dimmed {
  opacity: 0.3;
}

.scrapboard-lane-dot.is-active {
  stroke-width: 2;
}

.scrapboard-lane-hit {
  fill: none;
  stroke: transparent;
  stroke-width: 18;
  pointer-events: stroke;
  cursor: pointer;
  vector-effect: non-scaling-stroke;
}

.scrapboard-thread-line {
  fill: none;
  stroke-width: 2.2;
  stroke-linecap: round;
  opacity: 0.72;
  vector-effect: non-scaling-stroke;
  transition: opacity 200ms var(--ease-out);
}

.scrapboard-thread-line.is-dimmed {
  opacity: 0.12;
}

.scrapboard-focus path {
  fill: none;
  stroke: var(--colored-ink);
  stroke-width: 1.2;
  stroke-dasharray: 3 4;
  opacity: 0.75;
  vector-effect: non-scaling-stroke;
}

.scrapboard-focus circle {
  fill: var(--colored-ink);
}

.scrapboard-axis-chip {
  position: absolute;
  z-index: 5;
  padding: 3px 8px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 10.5px;
  letter-spacing: 0.02em;
  font-variant-numeric: tabular-nums;
  line-height: 1.4;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 4px 12px -6px var(--float-shadow);
}

.scrapboard-axis-chip.is-side-left {
  transform: translate(calc(-100% - 12px), -50%);
}

.scrapboard-axis-chip.is-side-right {
  transform: translate(12px, -50%);
}

@media (prefers-reduced-motion: reduce) {
  .scrapboard-axis-dot,
  .scrapboard-lane,
  .scrapboard-lane-dot,
  .scrapboard-thread-line {
    transition: none;
  }

  .scrapboard-axis-line,
  .scrapboard-axis-tick,
  .scrapboard-axis-dot,
  .scrapboard-lane-line,
  .scrapboard-lane-dot,
  .scrapboard-thread-line,
  .scrapboard-focus {
    animation: none;
  }
}
</style>
