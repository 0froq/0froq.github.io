<script setup lang="ts">
/**
 * One month of peek cards as a fan.
 * The manuscript hub mounts it embedded; the lab page mounts it alone.
 */
import { usePreferredReducedMotion } from '@vueuse/core'

const props = defineProps<{
  items: LayerEntry[]
  month?: string
  embedded?: boolean
  /** Open on this entry when it is in the month. Absent means the newest. */
  focusPath?: string | null
}>()

const emit = defineEmits<{
  active: [entry: LayerEntry | null]
  inked: []
}>()

const reduceMotion = usePreferredReducedMotion()
const wide = useMin('lg')
const vertical = computed(() => !!props.embedded && wide.value)

const months = computed(() => {
  const ids = new Set<string>()
  for (const item of props.items) {
    const id = monthIdOf(item)
    if (id) ids.add(id)
  }
  return [...ids].sort()
})

const nowId = computed(() => {
  const now = new Date()
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`
})

const monthId = ref('')
const posed = ref(false)
const inked = ref(false)
const armed = ref(false)

watch(
  months,
  list => {
    if (props.month && list.includes(props.month)) {
      monthId.value = props.month
      return
    }
    if (monthId.value && list.includes(monthId.value)) return
    monthId.value = list.includes(nowId.value) ? nowId.value : (list.at(-1) ?? '')
  },
  { immediate: true },
)

watch(
  () => props.month,
  id => {
    if (id) monthId.value = id
  },
)

const sheets = computed(() => {
  const id = monthId.value
  if (!id) return []
  return props.items
    .filter(item => monthIdOf(item) === id)
    .slice()
    .sort((a, b) => (a.created ?? '').localeCompare(b.created ?? ''))
})

const nowEmpty = computed(() => !months.value.includes(nowId.value))
const monthLabel = computed(() => formatMonth(monthId.value))
const monthIndex = computed(() => months.value.indexOf(monthId.value))

const cursor = ref(0)
const scrubbing = ref(false)
const settling = ref(false)
/** Card is 16rem × 9rem. Collapsed pitch is half the old 34/319 so the tucked sheets overlap more. */
const CARD_REM = 16
const CARD_H_REM = (CARD_REM * 9) / 16
const STEP_REM = (CARD_REM * 17) / 319
/** Pitch + peel stays 286/319 of the width, so the active face stays as clear as before. */
const SHIFT_REM = (CARD_REM * 286) / 319 - STEP_REM
/** Vertical peel leaves a short gap under the active face so the date line stays clear. */
const SHIFT_REM_V = CARD_H_REM + 0.8 - STEP_REM
const DRAG_GATE = 8
const SCROLL_PX = 190
/** Idle time before a stopped scrub settles. Short enough that the fan never lingers
 * between two cards, long enough that a trackpad burst is not cut in half. */
const SCRUB_IDLE_MS = 110

const front = computed(() => {
  const list = sheets.value
  if (!list.length) return null
  const i = Math.round(Math.min(Math.max(cursor.value, 0), list.length - 1))
  return list[i]?.path ?? null
})

let scrubStop: ReturnType<typeof setTimeout> | undefined
let settleStop: ReturnType<typeof setTimeout> | undefined
let dealTimer: ReturnType<typeof setTimeout> | undefined
let scrubGen = 0
let nudgeDelta = 0
let nudgeFrame = 0
let dealToken = 0
let lastDrag = 0
let pointer: { id: number; x: number; y: number; moved: number; captured: boolean } | null = null

watch(monthId, () => {
  restCursor()
})

watch(
  sheets,
  async (list, prev) => {
    placeCursor(list, !prev)
    if (prev && sameSheetPaths(prev, list)) return
    const token = ++dealToken
    clearTimeout(dealTimer)
    posed.value = false
    inked.value = false
    armed.value = false
    await nextTick()
    if (token !== dealToken || import.meta.server) return
    // Stacked and blank, fade the top face, arm the move, then open the fan.
    requestAnimationFrame(() => {
      if (token !== dealToken) return
      requestAnimationFrame(() => {
        if (token !== dealToken) return
        if (reduceMotion.value === 'reduce') {
          inked.value = true
          armed.value = true
          posed.value = true
          emit('inked')
          return
        }
        inked.value = true
        dealTimer = setTimeout(() => {
          if (token !== dealToken) return
          emit('inked')
          armed.value = true
          requestAnimationFrame(() => {
            if (token !== dealToken) return
            requestAnimationFrame(() => {
              if (token !== dealToken) return
              posed.value = true
            })
          })
        }, 420)
      })
    })
  },
  { immediate: true },
)

watch(
  front,
  path => {
    const entry = sheets.value.find(item => item.path === path) ?? null
    emit('active', entry)
  },
  { immediate: true },
)

watch(
  () => props.focusPath,
  path => {
    if (!path) return
    const index = sheets.value.findIndex(item => item.path === path)
    if (index >= 0) setCursor(index)
  },
)

onUnmounted(() => {
  dealToken += 1
  scrubGen += 1
  clearTimeout(scrubStop)
  clearTimeout(settleStop)
  clearTimeout(dealTimer)
  if (nudgeFrame) cancelAnimationFrame(nudgeFrame)
})

function monthIdOf(item: LayerEntry) {
  const key = manuscriptDayKey(item.created)
  return key ? key.slice(0, 7) : null
}

function formatMonth(id: string) {
  if (!id) return ''
  const year = Number(id.slice(0, 4))
  const month = Number(id.slice(5, 7)) - 1
  const label = HEAT_MONTHS[month] ?? id
  return `${label} ${year}`
}

function stepMonth(delta: number) {
  const list = months.value
  const next = monthIndex.value + delta
  if (next < 0 || next >= list.length) return
  monthId.value = list[next]!
}

function cursorMax() {
  return Math.max(sheets.value.length - 1, 0)
}

function sameSheetPaths(a: LayerEntry[], b: LayerEntry[]) {
  return a.length === b.length && a.every((item, index) => item.path === b[index]?.path)
}

function focusedIndex(list: LayerEntry[]) {
  const path = props.focusPath
  if (!path) return -1
  return list.findIndex(item => item.path === path)
}

function placeCursor(list: LayerEntry[], forceEnd: boolean) {
  const max = Math.max(list.length - 1, 0)
  const focus = focusedIndex(list)
  if (focus >= 0) cursor.value = focus
  else if (forceEnd || cursor.value > max) cursor.value = max
}

function restCursor() {
  cursor.value = cursorMax()
}

function setCursor(next: number) {
  cursor.value = Math.min(cursorMax(), Math.max(0, next))
}

function snapCursor() {
  // Half a card is the threshold: less than that leans back to where the gesture started.
  cursor.value = Math.min(cursorMax(), Math.max(0, Math.round(cursor.value)))
}

function endScrub(gen: number) {
  if (gen !== scrubGen) return
  scrubbing.value = false
  settling.value = true
  nextTick(() => {
    requestAnimationFrame(() => {
      if (gen !== scrubGen) return
      snapCursor()
      settleStop = setTimeout(() => {
        if (gen === scrubGen) settling.value = false
      }, 160)
    })
  })
}

function markScrub() {
  settling.value = false
  scrubbing.value = true
  const gen = ++scrubGen
  clearTimeout(scrubStop)
  clearTimeout(settleStop)
  scrubStop = setTimeout(() => {
    endScrub(gen)
  }, SCRUB_IDLE_MS)
}

function nudge(deltaPx: number) {
  if (sheets.value.length <= 1) return
  nudgeDelta += deltaPx
  if (nudgeFrame) return
  nudgeFrame = requestAnimationFrame(() => {
    nudgeFrame = 0
    const delta = nudgeDelta
    nudgeDelta = 0
    setCursor(cursor.value + delta / SCROLL_PX)
  })
}

function wheelDelta(event: WheelEvent) {
  const line = event.deltaMode === 1 ? 16 : 1
  return (event.deltaY - event.deltaX) * line
}

function onWheel(event: WheelEvent) {
  event.preventDefault()
  markScrub()
  const delta = wheelDelta(event)
  nudge(vertical.value ? delta : -delta)
}

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  lastDrag = 0
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0, captured: false }
}

function onPointerMove(event: PointerEvent) {
  if (!pointer || event.pointerId !== pointer.id) return
  const dx = event.clientX - pointer.x
  const dy = event.clientY - pointer.y
  pointer.x = event.clientX
  pointer.y = event.clientY
  pointer.moved += Math.hypot(dx, dy)
  lastDrag = pointer.moved
  if (pointer.moved < DRAG_GATE) return
  if (!pointer.captured) {
    const stage = event.currentTarget
    if (stage instanceof HTMLElement) stage.setPointerCapture(event.pointerId)
    pointer.captured = true
  }
  markScrub()
  nudge(vertical.value ? -dy : -dx)
}

function onPointerUp(event: PointerEvent) {
  if (!pointer || event.pointerId !== pointer.id) return
  lastDrag = pointer.moved
  pointer = null
  if (lastDrag >= DRAG_GATE) {
    clearTimeout(scrubStop)
    // The current generation, so the settle runs now instead of being dropped as stale.
    endScrub(scrubGen)
  }
}

/** One capture listener on the stage instead of a handler prop per card: a re-created
 * per-card handler is what forced every sheet to re-render on each crossing. */
function onStagePick(event: MouseEvent) {
  const target = event.target
  if (!(target instanceof Element)) return
  // A scrub that releases on a sheet must not also open the link now stretched over it.
  // event.detail is 0 for a click from the keyboard, which is never the end of a drag.
  if (lastDrag >= DRAG_GATE && event.detail > 0) {
    event.preventDefault()
    event.stopPropagation()
    return
  }
  if (target.closest('[aria-label="Dismiss"]')) return
  const path = target.closest('[data-sheet-path]')?.getAttribute('data-sheet-path')
  if (!path || path === front.value) return
  // Enter on a focused sheet link is a click at detail 0, and should follow the link even
  // when that sheet is not the front one.
  if (event.detail === 0) return
  event.preventDefault()
  event.stopPropagation()
  const index = sheets.value.findIndex(item => item.path === path)
  if (index >= 0) setCursor(index)
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    restCursor()
    return
  }
  if (event.key === 'ArrowLeft') stepMonth(-1)
  if (event.key === 'ArrowRight') stepMonth(1)
}

function hash32(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function unit(h: number, slot: number) {
  return ((Math.imul(h ^ Math.imul(slot + 1, 0x9e3779b9), 0x85ebca6b) >>> 11) & 0xff) / 255
}

function signed(h: number, slot: number) {
  return unit(h, slot) * 2 - 1
}

/** Per card: the index and its fixed jitter. The array identity is stable until the sheets
 * change, so a nudge (which only writes `--cursor`) never re-renders a card. */
const cardStyles = computed(() =>
  sheets.value.map((entry, index) => {
    const h = hash32(entry.path)
    const jitter = (slot: number, spread: number, scale: number) =>
      (signed(h, slot) * spread * scale).toFixed(3)
    return {
      '--i': index,
      '--jx': `${jitter(0, 0.034, CARD_REM)}rem`,
      '--jy': `${jitter(1, 0.048, CARD_REM)}rem`,
      '--jr': `${jitter(2, 1, 2.4)}deg`,
      'zIndex': String(index),
    }
  }),
)

const stageEl = ref<HTMLElement | null>(null)

/** One custom-property write per frame: the browser recomputes the transforms instead of Vue
 * re-rendering every card on the scroll path. */
function syncStage() {
  stageEl.value?.style.setProperty('--cursor', String(cursor.value))
}

onMounted(() => {
  const el = stageEl.value
  if (!el) return
  el.style.setProperty('--step', `${STEP_REM}rem`)
  el.style.setProperty('--shift-h', `${SHIFT_REM}rem`)
  el.style.setProperty('--shift-v', `${SHIFT_REM_V}rem`)
  syncStage()
})

watch(cursor, syncStage)
</script>

<template>
  <div
    class="month-folder"
    :data-embedded="embedded ? '' : undefined"
    :data-vertical="vertical ? '' : undefined"
    :data-inked="inked ? '' : undefined"
    :data-armed="armed ? '' : undefined"
    :data-posed="posed ? '' : undefined"
    :data-scrub="scrubbing ? '' : undefined"
    :data-settle="settling ? '' : undefined"
    :data-reduce="reduceMotion === 'reduce' ? '' : undefined"
    un-relative
    un-flex
    un-min-h-0
    un-w-full
    un-flex-col
    un-items-center
    un-gap-6
  >
    <div
      v-if="!embedded"
      un-flex
      un-items-baseline
      un-gap-3
      un-font-mono
      un-text="xs muted"
    >
      <button
        type="button"
        un-reach-hit
        un-m-0
        un-border-0
        un-bg-transparent
        un-p-1
        un-font-inherit
        un-text="muted hover:ink"
        un-cursor-pointer
        :disabled="monthIndex <= 0"
        aria-label="Previous month"
        @click="stepMonth(-1)"
      >
        ←
      </button>
      <p
        un-m-0
        un-min-w-28
        un-text-center
        un-tabular-nums
      >
        {{ monthLabel || 'no month' }}
        <span
          v-if="sheets.length"
          un-ml-2
          un-opacity-70
          >{{ sheets.length }}</span
        >
      </p>
      <button
        type="button"
        un-reach-hit
        un-m-0
        un-border-0
        un-bg-transparent
        un-p-1
        un-font-inherit
        un-text="muted hover:ink"
        un-cursor-pointer
        :disabled="monthIndex < 0 || monthIndex >= months.length - 1"
        aria-label="Next month"
        @click="stepMonth(1)"
      >
        →
      </button>
    </div>

    <p
      v-if="nowEmpty && !embedded"
      un-m-0
      un-font-mono
      un-text="xs muted"
    >
      {{ formatMonth(nowId) }} has no sheets. Showing the latest month.
    </p>

    <div
      ref="stageEl"
      class="month-folder__stage"
      un-relative
      un-w-full
      tabindex="0"
      :aria-label="`${monthLabel} fan`"
      @keydown="onKey"
      @wheel.prevent="onWheel"
      @click.capture="onStagePick"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
    >
      <p
        v-if="!sheets.length"
        un-relative
        un-z-3
        un-m-0
        un-font-serif
        un-text="muted"
        un-italic
      >
        No sheets in this month.
      </p>

      <IssuePeekCard
        v-for="(entry, index) in sheets"
        :key="entry.path"
        class="month-folder__sheet"
        :data-front="front === entry.path ? '' : undefined"
        :data-sheet-path="entry.path"
        :style="cardStyles[index]"
        :entry="entry"
        :spot="front === entry.path"
        @click.stop
      />
    </div>
  </div>
</template>

<style scoped>
.month-folder[data-embedded] {
  width: 100%;
  height: 100%;
  min-height: 0;
}

.month-folder {
  /* Written by JS on the stage; the zeros only keep the first paint valid. */
  --cursor: 0;
  --step: 0rem;
  --shift-h: 0rem;
  --shift-v: 0rem;
}

.month-folder__stage {
  width: 100%;
  max-width: 50.625rem;
  min-height: 18rem;
  outline: none;
  overflow: visible;
  overscroll-behavior: contain;
  touch-action: none;
}

.month-folder:not([data-embedded]) .month-folder__stage {
  min-height: 28rem;
}

.month-folder[data-embedded] .month-folder__stage {
  max-width: none;
  height: 100%;
}

.month-folder__sheet {
  --shift: var(--shift-h);
  --d: calc(var(--i, 0) - var(--cursor));
  --along: calc(var(--d) * var(--step) + clamp(0, var(--d), 1) * var(--shift));
  position: absolute;
  left: 50%;
  top: 50%;
  width: 16rem;
  max-width: none;
  margin: 0;
  font-size: 1rem;
  transform-origin: 50% 50%;
  transform: translate(-50%, -50%);
  opacity: 0;
  transition: transform var(--land-ms, 920ms) var(--ease-out);
}

.month-folder[data-vertical] .month-folder__sheet {
  --shift: var(--shift-v);
}

/* The fan reads --cursor, so scrolling writes one number and re-renders nothing. */
.month-folder[data-posed]:not([data-vertical]) .month-folder__sheet {
  --tx: calc(var(--along) + var(--jx, 0rem));
  --ty: var(--jy, 0rem);
}

.month-folder[data-posed][data-vertical] .month-folder__sheet {
  --tx: var(--jx, 0rem);
  --ty: calc(var(--along) + var(--jy, 0rem));
}

.month-folder[data-inked] .month-folder__sheet[data-front] {
  opacity: 1;
}

.month-folder[data-posed] .month-folder__sheet {
  transform: translate(-50%, -50%) translate(var(--tx), var(--ty)) rotate(var(--jr, 0deg));
  opacity: 1;
}

.month-folder__sheet :deep(.issue-peek-face) {
  background-color: var(--paper);
  backdrop-filter: none;
}

.month-folder:not([data-inked]) .month-folder__sheet,
.month-folder[data-inked]:not([data-armed]):not([data-posed]) .month-folder__sheet {
  transition: none;
}

.month-folder[data-inked]:not([data-armed]):not([data-posed]) .month-folder__sheet[data-front] {
  transition: opacity 420ms var(--ease-out);
}

.month-folder[data-scrub] .month-folder__sheet {
  transition: none;
  will-change: transform;
}

.month-folder[data-settle] .month-folder__sheet {
  transition: transform 160ms var(--ease-out);
}

.month-folder[data-reduce] .month-folder__sheet {
  transition: none;
}

@media (prefers-reduced-motion: reduce) {
  .month-folder__sheet {
    transition: none;
  }
}
</style>
