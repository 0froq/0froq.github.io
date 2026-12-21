<script setup lang="ts">
import {
  TAG_CLOUD_CANVAS,
  clampTagCloudOffset,
  tagAttraction,
  tagAttractPull,
  tagAttractRange,
  tagCloudMotion,
  tagDragLimit,
} from '~/utils/tagCloud'
import { inkGlyphPath } from '~/utils/inkDraw'

const props = defineProps<{
  items: LayerEntry[]
}>()

const summaries = computed(() => buildTagSummaries(props.items))
const taggedCount = computed(() => props.items.filter(item => item.tags?.length).length)
const placements = computed(() => layoutTagCloud(summaries.value))
const hashPath = inkGlyphPath('tags.index', 'hash')

const cloudRef = ref<HTMLElement | null>(null)
const offsets = ref<Record<string, { x: number; y: number }>>({})
const pulls = ref<Record<string, { x: number; y: number }>>({})
const draggingTag = ref<string | null>(null)

interface DragItem {
  tag: string
  x: number
  y: number
  width: number
  height: number
}

let drag: {
  tag: string
  pointerId: number
  startX: number
  startY: number
  originX: number
  originY: number
  moved: boolean
  target: HTMLElement
  stageWidth: number
  items: DragItem[]
  self: DragItem
} | null = null
let suppressClick = false

function cloudStyle(item: { tag: string; x: number; y: number; fontSize: number }, index: number) {
  const motion = tagCloudMotion(item.tag)
  const offset = offsets.value[item.tag]
  const pull = pulls.value[item.tag]
  return {
    'left': `${(((item.x + TAG_CLOUD_CANVAS / 2) / TAG_CLOUD_CANVAS) * 100).toFixed(3)}%`,
    'top': `${(((item.y + TAG_CLOUD_CANVAS / 2) / TAG_CLOUD_CANVAS) * 100).toFixed(3)}%`,
    'fontSize': `${(item.fontSize * 0.125).toFixed(3)}cqw`,
    '--drift-x': `${motion.x.toFixed(2)}cqw`,
    '--drift-y': `${motion.y.toFixed(2)}cqw`,
    '--drift-r': `${motion.rotate.toFixed(2)}deg`,
    '--drift-duration': `${motion.duration.toFixed(1)}s`,
    '--drift-delay': `${motion.delay.toFixed(1)}s`,
    '--enter-delay': `${index * 24}ms`,
    '--drag-x': `${((offset?.x ?? 0) + (pull?.x ?? 0)).toFixed(1)}px`,
    '--drag-y': `${((offset?.y ?? 0) + (pull?.y ?? 0)).toFixed(1)}px`,
  }
}

function startDrag(event: PointerEvent, tag: string) {
  if (event.pointerType === 'mouse' && event.button !== 0) return
  if (!event.isPrimary) return
  const target = event.currentTarget as HTMLElement
  const stageWidth = cloudRef.value?.clientWidth ?? 512
  const scale = stageWidth / TAG_CLOUD_CANVAS
  const items: DragItem[] = placements.value.map(placement => ({
    tag: placement.tag,
    x: ((placement.x + TAG_CLOUD_CANVAS / 2) / TAG_CLOUD_CANVAS) * stageWidth,
    y: ((placement.y + TAG_CLOUD_CANVAS / 2) / TAG_CLOUD_CANVAS) * stageWidth,
    width: placement.width * scale,
    height: placement.height * scale,
  }))
  const self = items.find(item => item.tag === tag)
  if (!self) return
  const offset = offsets.value[tag] ?? { x: 0, y: 0 }
  target.setPointerCapture(event.pointerId)
  drag = {
    tag,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    originX: offset.x,
    originY: offset.y,
    moved: false,
    target,
    stageWidth,
    items,
    self,
  }
  draggingTag.value = tag
  pulls.value = {}
}

function collideDrag(rawX: number, rawY: number, current: NonNullable<typeof drag>) {
  const limit = tagDragLimit(current.stageWidth)
  let offset = clampTagCloudOffset(current.originX + rawX, current.originY + rawY, limit)
  for (let pass = 0; pass < 4; pass += 1) {
    let hit = false
    for (const other of current.items) {
      if (other.tag === current.tag) continue
      const rest = offsets.value[other.tag] ?? { x: 0, y: 0 }
      const dx = current.self.x + offset.x - (other.x + rest.x)
      const dy = current.self.y + offset.y - (other.y + rest.y)
      const overlapX = (current.self.width + other.width) / 2 - Math.abs(dx)
      const overlapY = (current.self.height + other.height) / 2 - Math.abs(dy)
      if (overlapX <= 0 || overlapY <= 0) continue
      if (overlapX < overlapY)
        offset = { x: offset.x + (dx >= 0 ? overlapX : -overlapX), y: offset.y }
      else offset = { x: offset.x, y: offset.y + (dy >= 0 ? overlapY : -overlapY) }
      offset = clampTagCloudOffset(offset.x, offset.y, limit)
      hit = true
    }
    if (!hit) break
  }
  return offset
}

function moveDrag(event: PointerEvent) {
  if (!drag || event.pointerId !== drag.pointerId) return
  const dx = event.clientX - drag.startX
  const dy = event.clientY - drag.startY
  if (Math.hypot(dx, dy) > 4) drag.moved = true
  const next = collideDrag(dx, dy, drag)
  offsets.value = { ...offsets.value, [drag.tag]: next }

  const centerX = drag.self.x + next.x
  const centerY = drag.self.y + next.y
  const range = tagAttractRange(drag.stageWidth)
  const maxPull = tagAttractPull(drag.stageWidth)
  const nextPulls: Record<string, { x: number; y: number }> = {}
  for (const other of drag.items) {
    if (other.tag === drag.tag) continue
    const rest = offsets.value[other.tag] ?? { x: 0, y: 0 }
    const pull = tagAttraction(
      centerX - (other.x + rest.x),
      centerY - (other.y + rest.y),
      (drag.self.width + other.width) / 2,
      (drag.self.height + other.height) / 2,
      range,
      maxPull,
    )
    if (pull.x || pull.y) nextPulls[other.tag] = pull
  }
  pulls.value = nextPulls
  if (drag.moved) event.preventDefault()
}

function endDrag(event: PointerEvent) {
  if (!drag || event.pointerId !== drag.pointerId) return
  const current = drag
  if (current.target.hasPointerCapture(event.pointerId))
    current.target.releasePointerCapture(event.pointerId)
  if (current.moved) {
    suppressClick = true
    window.setTimeout(() => {
      suppressClick = false
    }, 60)
  }
  drag = null
  draggingTag.value = null
  pulls.value = {}
}

function onClickCapture(event: MouseEvent) {
  if (!suppressClick) return
  suppressClick = false
  event.preventDefault()
  event.stopPropagation()
}
</script>

<template>
  <div
    class="tag-page"
    un-relative
    un-h-dvh
    un-overflow-hidden
  >
    <div class="tag-scroll">
      <header class="flex items-end justify-between gap-6 border-b border-line/45 pb-5">
        <div class="flex items-center gap-3">
          <svg
            class="block h-[2.05rem] w-[2.05rem] shrink-0 overflow-visible text-colored-ink"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              :d="hashPath"
              fill="none"
              stroke="currentColor"
              stroke-width="1.45"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <h1
            class="m-0 font-serif text-[2.8rem] leading-[0.8] font-normal tracking-[-0.02em] text-ink italic"
          >
            tags
          </h1>
        </div>
        <p class="m-0 mb-1 font-mono text-xs tracking-[0.04em] text-muted tabular-nums">
          {{ summaries.length }} tags · {{ taggedCount }} entries
        </p>
      </header>

      <ul
        ref="cloudRef"
        class="tag-cloud"
      >
        <li
          v-for="(item, index) in placements"
          :key="item.tag"
          class="tag-cloud-item"
          :class="{ 'is-dragging': draggingTag === item.tag }"
          :style="cloudStyle(item, index)"
          @click.capture="onClickCapture"
        >
          <NuxtLink
            :to="tagPath(item.tag)"
            class="tag-word-link"
            draggable="false"
            @pointerdown="startDrag($event, item.tag)"
            @pointermove="moveDrag"
            @pointerup="endDrag"
            @pointercancel="endDrag"
          >
            <span class="tag-word">{{ item.tag }}</span>
            <span class="tag-count">{{ item.count }}</span>
          </NuxtLink>
        </li>
      </ul>
    </div>

    <div
      class="tag-fade"
      aria-hidden="true"
    />
  </div>
</template>

<style scoped>
.tag-page {
  isolation: isolate;
}

.tag-scroll {
  position: absolute;
  inset: calc(var(--site-chrome) + 1.5rem) 0 0;
  padding: 1.25rem var(--gutter) calc(var(--site-footer) + 2rem);
  overflow-y: auto;
  scrollbar-width: none;
  mask-image: linear-gradient(to bottom, transparent 0, #000 1.25rem);
  -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 1.25rem);
}

.tag-scroll::-webkit-scrollbar {
  display: none;
}

.tag-cloud {
  position: relative;
  width: min(100%, 35rem, calc(100dvh - 18rem));
  aspect-ratio: 1;
  margin: 1.75rem auto 0;
  padding: 0;
  list-style: none;
  container-type: inline-size;
}

.tag-cloud-item {
  position: absolute;
  margin: 0;
  transform: translate(-50%, -50%);
  translate: var(--drag-x, 0px) var(--drag-y, 0px);
  white-space: nowrap;
  animation: tag-cloud-enter 620ms var(--ease-out) both;
  transition: translate 260ms var(--ease-out);
  animation-delay: var(--enter-delay, 0ms);
}

.tag-cloud-item.is-dragging {
  z-index: 5;
  transition: none;
}

.tag-word-link {
  display: inline-flex;
  align-items: flex-start;
  line-height: 0.88;
  color: color-mix(in srgb, var(--ink) 86%, transparent);
  text-decoration: none;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-drag: none;
  animation: tag-cloud-drift var(--drift-duration, 9s) ease-in-out var(--drift-delay, 0s) infinite
    alternate;
  transition:
    color 200ms var(--ease-out),
    scale 220ms var(--ease-out);
  will-change: transform;
}

.tag-word-link:hover,
.tag-word-link:focus-visible {
  animation-play-state: paused;
  scale: 1.03;
}

.tag-cloud-item.is-dragging .tag-word-link {
  animation-play-state: paused;
  cursor: grabbing;
  scale: 1.04;
}

@keyframes tag-cloud-enter {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.86);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes tag-cloud-drift {
  from {
    transform: translate3d(calc(var(--drift-x) * -1), calc(var(--drift-y) * -1), 0)
      rotate(calc(var(--drift-r) * -1));
  }
  to {
    transform: translate3d(var(--drift-x), var(--drift-y), 0) rotate(var(--drift-r));
  }
}

.tag-word-link:focus-visible {
  outline: 1px solid var(--colored-ink);
  outline-offset: 4px;
}

.tag-word {
  font-family: var(--font-serif);
  font-style: italic;
  font-weight: 400;
  letter-spacing: -0.015em;
}

.tag-count {
  margin-top: 0.24rem;
  margin-left: 0.25rem;
  font-family: var(--font-mono);
  font-size: clamp(9.5px, 2.05cqw, 11px);
  font-style: normal;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  letter-spacing: 0.04em;
  color: var(--muted);
  transition: color 200ms var(--ease-out);
}

.tag-word-link:hover,
.tag-word-link:focus-visible,
.tag-word-link:hover .tag-count,
.tag-word-link:focus-visible .tag-count {
  color: var(--colored-ink);
}

.tag-fade {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 25;
  height: calc(var(--site-footer) + 2rem);
  background: linear-gradient(
    to top,
    var(--paper) 0,
    var(--paper) var(--site-footer),
    transparent 100%
  );
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .tag-cloud-item,
  .tag-word-link {
    animation: none;
    transition: none;
  }
}
</style>
