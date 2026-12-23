<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    items: LayerEntry[]
    skeleton?: boolean
  }>(),
  {
    skeleton: false,
  },
)

const peek = usePublicationPeek()
const deck = useManuscriptDeck()
const reading = computed(() => deck?.readingEntry.value ?? null)
const wide = useMin('lg')
const wheelCellStyle = computed(() => {
  if (!reading.value || !wide.value) return undefined
  return { '--wheel-cell': 'clamp(0.82rem, calc((100cqi - 32rem - 1rem) * 0.04), 2.05rem)' }
})
const fanDay = computed(() => {
  const created = deck?.activeEntry.value?.created
  return created ? manuscriptDayKey(created) : null
})
const { pulse, reset } = useSiteChromeAway()
const scroller = ref<HTMLElement | null>(null)
const rowMap = new Map<string, HTMLElement>()

function bindRow(id: string, el: unknown) {
  if (el instanceof HTMLElement) rowMap.set(id, el)
  else rowMap.delete(id)
}

const centerId = ref<string | null>(null)

const clock = ref(new Date())
const rows = computed(() => manuscriptWheel(props.items, clock.value))
let dayTimer = 0
const centerRow = computed(() => {
  const row = rows.value.find(item => item.id === centerId.value)
  return row && !isManuscriptWheelFold(row) ? row : null
})
const currentYear = computed(() => centerRow.value?.year ?? null)
const yearDigits = computed(() => {
  const year = currentYear.value
  if (year == null) return []
  return String(year).padStart(4, '0').split('')
})
const yearRoll = ref<'fwd' | 'back'>('fwd')
watch(currentYear, (now, prev) => {
  if (now == null || prev == null || now === prev) return
  yearRoll.value = now > prev ? 'back' : 'fwd'
})

const pinned = ref<ManuscriptWheelCell | null>(null)
const leaving = ref<ManuscriptWheelCell[]>([])
const LIVE_SPAN = 8

/** Clicked cell, but only while that entry is still the one in play. */
const heldPin = computed(() => {
  const pin = pinned.value
  const path = pin?.entry?.path
  if (!path) return null
  if (deck?.focusPath.value === path || deck?.activeEntry.value?.path === path) return pin
  return null
})

const liveMonths = computed(() => {
  const list = rows.value
  const ids = new Set<string>()
  if (!list.length) return ids
  const anchor = centerId.value ?? landingId() ?? list[0]!.id
  const index = Math.max(
    0,
    list.findIndex(row => row.id === anchor),
  )
  const from = Math.max(0, index - LIVE_SPAN)
  const to = Math.min(list.length - 1, index + LIVE_SPAN)
  for (let i = from; i <= to; i++) ids.add(list[i]!.id)
  const pinnedRow = heldPin.value?.rowId
  if (pinnedRow) ids.add(pinnedRow)
  for (const cell of leaving.value) ids.add(cell.rowId)
  return ids
})

function pinId(cell: ManuscriptWheelCell | null) {
  return cell?.entry?.path ?? null
}

function showsRing(day: string) {
  return (
    heldPin.value?.key === day ||
    leaving.value.some(cell => cell.key === day) ||
    fanDay.value === day
  )
}

function isPinnedEntry(entry: LayerEntry) {
  return heldPin.value?.entry?.path === entry.path || deck?.activeEntry.value?.path === entry.path
}

function cellFillClass(entry: LayerEntry) {
  return [
    {
      'is-void': entry.status === 'void',
      'is-pinned': isPinnedEntry(entry),
    },
  ]
}

function cellMark(cell: ManuscriptWheelCell) {
  return {
    'is-in-focus': cell.monthId === centerId.value,
    'is-fan-active': fanDay.value === cell.key,
    'is-today': cell.today,
    'is-future': cell.future,
  }
}

function cellStyle(cell: ManuscriptWheelCell, row: ManuscriptWheelMonth) {
  return {
    gridColumn: String(cell.col + 1),
    gridRow: String(row.gridRows - cell.weekIndex),
  }
}

let hoverPath = ''

function onEnter(entry: LayerEntry) {
  if (hoverPath === entry.path) return
  hoverPath = entry.path
  peek.hover(entry)
}

function onLeave() {
  hoverPath = ''
  peek.leave()
}

function dismissPeek() {
  peek.dismiss()
  closePin()
  deck?.closeReading()
}

function dropLeaving(day: string) {
  leaving.value = leaving.value.filter(cell => cell.key !== day)
}

function pin(cell: ManuscriptWheelCell, entry: LayerEntry) {
  if (pinId(pinned.value) === entry.path) return
  const prev = pinned.value
  const next: ManuscriptWheelCell = {
    ...cell,
    entry,
  }
  if (prev && prev.key !== cell.key)
    leaving.value = [...leaving.value.filter(item => item.key !== prev.key), prev]
  pinned.value = next
  deck?.focusEntry(entry)
  if (cell.rowId !== centerId.value) scrollIdIntoCenter(cell.rowId)
}

function closePin() {
  const prev = pinned.value
  if (!prev) return
  pinned.value = null
  if (fanDay.value === prev.key) return
  if (leaving.value.some(cell => cell.key === prev.key)) return
  leaving.value = [...leaving.value.filter(item => item.key !== prev.key), prev]
  window.setTimeout(() => dropLeaving(prev.key), 160)
}

function onCell(cell: ManuscriptWheelCell, entry: LayerEntry, event: MouseEvent) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  event.preventDefault()
  event.stopImmediatePropagation()
  pin(cell, entry)
  deck?.openReading(entry)
}

function wellMid(root: HTMLElement) {
  const padTop = Number.parseFloat(getComputedStyle(root).scrollPaddingTop) || 0
  const padBottom = Number.parseFloat(getComputedStyle(root).scrollPaddingBottom) || 0
  const rect = root.getBoundingClientRect()
  return rect.top + padTop + (root.clientHeight - padTop - padBottom) / 2
}

function measure() {
  const root = scroller.value
  if (!root) return
  const mid = wellMid(root)
  let bestId: string | null = null
  let bestDist = Infinity
  for (const row of rows.value) {
    if (isManuscriptWheelFold(row)) continue
    const el = rowMap.get(row.id)
    if (!el) continue
    const rect = el.getBoundingClientRect()
    const cy = rect.top + rect.height / 2
    const dist = Math.abs(cy - mid)
    if (dist < bestDist) {
      bestDist = dist
      bestId = row.id
    }
  }
  if (bestId !== centerId.value) centerId.value = bestId
  const activeIndex = rows.value.findIndex(row => row.id === bestId)
  if (activeIndex < 0) return
  for (const [index, row] of rows.value.entries()) {
    const node = rowMap.get(row.id)
    if (!node) continue
    const steps = Math.abs(index - activeIndex)
    const opacity = steps === 0 ? '1' : Math.max(0.16, 1 - steps * 0.28).toFixed(2)
    const away = Math.min(steps * 0.8, 2.4).toFixed(1)
    if (node.style.getPropertyValue('--scroll-opacity') !== opacity)
      node.style.setProperty('--scroll-opacity', opacity)
    if (node.style.getPropertyValue('--away') !== away) node.style.setProperty('--away', away)
  }
}

let primed = false
/** Month the current scroll gesture started on. Null between gestures. */
let gestureMonth: string | null = null
let gestureTimer: ReturnType<typeof setTimeout> | undefined
let lastCenterAt = 0

function paceCenter() {
  const now = performance.now()
  const root = scroller.value
  const fast = now - lastCenterAt < 180
  lastCenterAt = now
  if (!root) return
  if (fast) root.dataset.snap = ''
  else delete root.dataset.snap
}

let scrollFrame = 0

function onScroll() {
  if (scrollFrame) return
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0
    applyScroll()
  })
}

function applyScroll() {
  gestureMonth ??= centerId.value
  if (primed) pulse()
  const prevCenter = centerId.value
  measure()
  if (centerId.value !== prevCenter) paceCenter()
  // A click can nudge this scroller without leaving the month. Rebuilding the
  // fan is for a month change, not for every scroll event.
  const monthChanged = centerId.value !== gestureMonth
  if (monthChanged || deck?.moving.value) deck?.bump()
  clearTimeout(gestureTimer)
  gestureTimer = setTimeout(() => {
    gestureMonth = null
    delete scroller.value?.dataset.snap
  }, 500)
}

watch(centerId, id => {
  deck?.setCenter(id)
})

watch(fanDay, (day, prev) => {
  if (!prev || prev === day || heldPin.value?.key === prev) return
  if (leaving.value.some(cell => cell.key === prev)) return
  for (const row of rows.value) {
    if (isManuscriptWheelFold(row)) continue
    const cell = row.cells.find(item => item.key === prev)
    if (!cell) continue
    leaving.value = [...leaving.value.filter(item => item.key !== prev), cell]
    window.setTimeout(() => dropLeaving(prev), 160)
    return
  }
})

function scrollIdIntoCenter(id: string) {
  const root = scroller.value
  const el = rowMap.get(id)
  if (!root || !el) return
  const delta =
    el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2 - wellMid(root)
  root.scrollTo({ top: root.scrollTop + delta, behavior: 'smooth' })
}

function monthRows(): ManuscriptWheelMonth[] {
  return rows.value.filter((row): row is ManuscriptWheelMonth => !isManuscriptWheelFold(row))
}

function landingId() {
  const months = monthRows()
  return (
    months.find(row => row.cells.some(cell => cell.today))?.id ??
    months.find(row => row.cells.some(cell => cell.entry))?.id ??
    months[0]?.id ??
    null
  )
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    dismissPeek()
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  const list = rows.value
  if (!list.length) return
  event.preventDefault()
  const current = centerId.value ?? list[0]!.id
  const index = list.findIndex(row => row.id === current)
  const dir = event.key === 'ArrowDown' ? 1 : -1
  let next = index
  while (next + dir >= 0 && next + dir < list.length) {
    next += dir
    if (!isManuscriptWheelFold(list[next]!)) break
  }
  if (isManuscriptWheelFold(list[next]!)) return
  scrollIdIntoCenter(list[next]!.id)
}

function onWinResize() {
  measure()
}

onMounted(() => {
  const root = scroller.value
  root?.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onWinResize)
  let day = utcDayKey(clock.value)
  dayTimer = window.setInterval(() => {
    const next = utcDayKey()
    if (next !== day) {
      day = next
      clock.value = new Date()
    }
  }, 60_000)
  nextTick(() => {
    measure()
    const id = landingId()
    if (id) scrollIdIntoCenter(id)
    requestAnimationFrame(() => {
      primed = true
    })
  })
})

onUnmounted(() => {
  primed = false
  gestureMonth = null
  clearTimeout(gestureTimer)
  reset()
  if (scrollFrame) cancelAnimationFrame(scrollFrame)
  scrollFrame = 0
  window.clearInterval(dayTimer)
  scroller.value?.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onWinResize)
})

watch(rows, () => {
  nextTick(() => {
    measure()
    const id = landingId()
    if (id) scrollIdIntoCenter(id)
  })
})

watch(
  () => peek.pinned.value,
  entry => {
    if (!entry) closePin()
  },
)

watch(
  () => deck?.readingEntry.value,
  entry => {
    if (!deck) return
    if (!entry) {
      closePin()
      return
    }
    for (const row of rows.value) {
      if (isManuscriptWheelFold(row)) continue
      const cell = row.cells.find(item => item.entry?.path === entry.path)
      if (cell?.entry) {
        pin(cell, cell.entry)
        break
      }
    }
  },
)
</script>

<template>
  <div
    v-if="skeleton"
    class="manuscript-heat--skeleton manuscript-wheel-frame"
    un-relative
    un-h-full
    un-min-h-0
    un-w-full
    un-min-w-0
    un-md:w-max
    un-md:max-w-full
  >
    <div
      class="manuscript-wheel__years"
      un-absolute
      un-left-0
      un-z-2
      un-flex
      un-items-center
      un-justify-end
      un-pointer-events-none
      un-w="[4.15ch]"
      un-max-md:w="[2ch]"
      aria-hidden="true"
    >
      <span
        class="manuscript-wheel__year"
        un-flex
        un-items-center
        un-tabular-nums
        un-tracking-0
        un-text="ink"
        un-leading-none
      >
        <template v-if="yearDigits.length">
          <span
            v-for="(digit, index) in yearDigits"
            :key="index"
            class="manuscript-wheel__digit"
            :class="{ 'max-md:hidden': index < 2 }"
            un-relative
            un-flex
            un-items-center
            un-overflow-hidden
            un-w="[1ch]"
            un-h="[1em]"
          >
            <SkeletonBar
              width="0.72ch"
              height="0.66em"
            />
          </span>
        </template>
        <SkeletonBar
          v-else
          width="4.15ch"
          height="0.68em"
        />
      </span>
    </div>
    <div
      ref="scroller"
      class="manuscript-wheel manuscript-wheel--skeleton"
      un-h-full
      un-overflow-y-auto
    >
      <div class="manuscript-wheel__space" />
      <div
        class="manuscript-wheel__body"
        un-relative
      >
        <template
          v-for="row in rows"
          :key="row.id"
        >
          <div
            v-if="isManuscriptWheelFold(row)"
            :ref="el => bindRow(row.id, el)"
            class="manuscript-wheel__fold"
            un-flex
            un-items-center
            un-gap-x-3
            un-max-md:gap-x-2
            aria-hidden="true"
          >
            <span
              class="manuscript-wheel__slot"
              un-shrink-0
              un-w="[4.15ch]"
              un-max-md:w="[2ch]"
            />
            <span
              class="manuscript-wheel__fold-mark"
              aria-hidden="true"
              ><span
                ><SkeletonBar
                  width="1.4ch"
                  height="0.38em" /></span
            ></span>
            <span
              class="manuscript-wheel__fold-rule"
              aria-hidden="true"
            >
              <span
                ><SkeletonBar
                  width="2.2ch"
                  height="0.38em"
              /></span>
            </span>
          </div>
          <div
            v-else
            :ref="el => bindRow(row.id, el)"
            class="manuscript-wheel__row"
            un-relative
            un-flex
            un-items-center
            un-gap-x-3
            un-max-md:gap-x-2
            un-overflow-visible
            :style="{ '--grid-rows': String(row.gridRows) }"
          >
            <span
              class="manuscript-wheel__slot"
              un-shrink-0
              un-w="[4.15ch]"
              un-max-md:w="[2ch]"
              aria-hidden="true"
            />
            <span
              class="manuscript-wheel__month"
              un-relative
              un-z-1
              un-flex
              un-items-center
              un-shrink-0
              un-overflow-visible
              un-w="[3ch]"
              aria-hidden="true"
            >
              <SkeletonBar
                width="2.55ch"
                height="0.68em"
              />
            </span>
            <div
              class="manuscript-wheel__grid"
              un-relative
              un-shrink-0
              aria-hidden="true"
            >
              <span
                v-for="cell in row.cells"
                v-show="!cell.future"
                :key="cell.key"
                class="manuscript-wheel__cell manuscript-wheel__cell--skeleton"
                :class="{ 'is-entry': cell.entry, 'is-today': cell.today }"
                :style="cellStyle(cell, row)"
              />
            </div>
          </div>
        </template>
      </div>
      <div class="manuscript-wheel__space" />
    </div>
  </div>

  <div
    v-else-if="!rows.length"
    un-font-serif
    un-text="muted"
    un-italic
  >
    Nothing visible here yet.
  </div>

  <div
    v-else
    class="manuscript-wheel-frame"
    :style="wheelCellStyle"
    un-relative
    un-h-full
    un-min-h-0
    un-w-full
    un-min-w-0
    un-md:w-max
    un-md:max-w-full
  >
    <div
      class="manuscript-wheel__years"
      un-absolute
      un-left-0
      un-z-2
      un-flex
      un-items-center
      un-justify-end
      un-pointer-events-none
      un-w="[4.15ch]"
      un-max-md:w="[2ch]"
      aria-hidden="true"
    >
      <span
        class="manuscript-wheel__year"
        un-flex
        un-items-center
        un-tabular-nums
        un-tracking-0
        un-text="ink"
        un-leading-none
      >
        <span
          v-for="(digit, index) in yearDigits"
          :key="index"
          class="manuscript-wheel__digit"
          :class="{ 'max-md:hidden': index < 2 }"
          un-relative
          un-block
          un-overflow-hidden
          un-w="[1ch]"
          un-h="[1em]"
        >
          <Transition :name="yearRoll === 'back' ? 'year-back' : 'year-fwd'">
            <span
              :key="digit"
              class="manuscript-wheel__glyph"
              un-block
              un-text-center
              un-w="[1ch]"
              un-leading-none
              >{{ digit }}</span
            >
          </Transition>
        </span>
      </span>
    </div>
    <div
      ref="scroller"
      class="manuscript-wheel"
      un-h-full
      un-overflow-y-auto
      un-outline-none
      tabindex="0"
      role="listbox"
      aria-label="Manuscript months"
      :aria-activedescendant="centerId ? `manuscript-month-${centerId}` : undefined"
      @keydown="onKey"
      @click="dismissPeek"
    >
      <div class="manuscript-wheel__space" />
      <div
        class="manuscript-wheel__body"
        un-relative
      >
        <template
          v-for="row in rows"
          :key="row.id"
        >
          <div
            v-if="isManuscriptWheelFold(row)"
            :id="`manuscript-month-${row.id}`"
            :ref="el => bindRow(row.id, el)"
            class="manuscript-wheel__fold"
            un-flex
            un-items-center
            un-gap-x-3
            un-max-md:gap-x-2
            role="presentation"
            :aria-label="`${row.hidden} months hidden, ${row.fromLabel} to ${row.toLabel}`"
          >
            <span
              class="manuscript-wheel__slot"
              un-shrink-0
              un-w="[4.15ch]"
              un-max-md:w="[2ch]"
              aria-hidden="true"
            />
            <span
              class="manuscript-wheel__fold-mark"
              aria-hidden="true"
              ><span>···</span></span
            >
            <span
              class="manuscript-wheel__fold-rule"
              aria-hidden="true"
            >
              <span>{{ row.hidden }} mo</span>
            </span>
          </div>
          <div
            v-else
            :id="`manuscript-month-${row.id}`"
            :ref="el => bindRow(row.id, el)"
            class="manuscript-wheel__row"
            un-relative
            un-flex
            un-items-center
            un-gap-x-3
            un-max-md:gap-x-2
            un-overflow-visible
            un-text-line
            role="option"
            :aria-selected="row.id === centerId"
            :aria-label="`${row.label} ${row.year}`"
            :style="{ '--grid-rows': String(row.gridRows) }"
          >
            <span
              class="manuscript-wheel__slot"
              un-shrink-0
              un-w="[4.15ch]"
              un-max-md:w="[2ch]"
              aria-hidden="true"
            />
            <span
              class="manuscript-wheel__month"
              un-relative
              un-z-1
              un-flex
              un-items-center
              un-shrink-0
              un-overflow-visible
              un-uppercase
              un-tabular-nums
              un-tracking-0
              un-w="[3ch]"
              >{{ row.label }}</span
            >
            <div
              class="manuscript-wheel__grid"
              un-relative
              un-shrink-0
            >
              <template v-if="liveMonths.has(row.id)">
                <template
                  v-for="cell in row.cells"
                  :key="cell.key"
                >
                  <div
                    v-if="cell.entry"
                    class="manuscript-wheel__cell is-entry"
                    :class="[...cellFillClass(cell.entry), cellMark(cell)]"
                    :style="cellStyle(cell, row)"
                  >
                    <a
                      class="manuscript-wheel__hit"
                      :href="cell.entry.path"
                      :aria-label="cell.entry.title"
                      @click.stop="onCell(cell, cell.entry, $event)"
                      @pointerenter="onEnter(cell.entry)"
                      @pointerleave="onLeave"
                      @focus="onEnter(cell.entry)"
                      @blur="onLeave"
                    >
                      <span
                        class="manuscript-wheel__sketch is-fill"
                        aria-hidden="true"
                      />
                    </a>
                    <span
                      v-if="showsRing(cell.key)"
                      class="manuscript-wheel__ring"
                      un-absolute
                      un-inset="-3px"
                      un-pointer-events-none
                      aria-hidden="true"
                    />
                  </div>
                  <span
                    v-else
                    class="manuscript-wheel__cell is-empty"
                    :class="cellMark(cell)"
                    :style="cellStyle(cell, row)"
                    aria-hidden="true"
                  >
                    <span
                      class="manuscript-wheel__sketch"
                      aria-hidden="true"
                    />
                  </span>
                </template>
              </template>
            </div>
          </div>
        </template>
      </div>
      <div class="manuscript-wheel__space" />
    </div>
  </div>
</template>

<style scoped>
.manuscript-wheel-frame {
  /* Narrow screens: the row is the year gutter + month label + 7 cells, and the
     gutter and label are sized in `ch`, so the cell is what is left over. */
  --wheel-cell: clamp(1rem, calc((100cqi - 1rem) / 18), 2.05rem);
  --wheel-type: calc(var(--wheel-cell) * 3.85);
  --wheel-row: var(--wheel-type);
  --wheel-pad-top: var(--hub-pad-top, var(--site-chrome));
  --wheel-pad-bottom: var(--hub-pad-bottom, var(--site-footer));
  overflow-x: hidden;
  isolation: isolate;
  contain: paint;
  --uno: 'max-md:[--wheel-type:calc(var(--wheel-cell)*2.6)] lg:[--wheel-cell:clamp(0.82rem,calc((100cqi-24rem-1rem)*0.04),2.05rem)]';
}

.manuscript-wheel__years,
.manuscript-wheel__row,
.manuscript-wheel__month {
  font-family: 'LXGW Bright Code TC', ui-monospace, monospace;
  font-size: var(--wheel-type);
  font-weight: 400;
}

.manuscript-wheel__row {
  min-height: calc(var(--grid-rows, 5) * var(--wheel-cell));
}

.manuscript-wheel__month {
  height: calc(var(--grid-rows, 5) * var(--wheel-cell));
  line-height: 1;
}

.manuscript-wheel__grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-template-rows: repeat(var(--grid-rows, 5), 1fr);
  width: calc(var(--wheel-cell) * 7);
  height: calc(var(--grid-rows, 5) * var(--wheel-cell));
}

.year-fwd-enter-active,
.year-fwd-leave-active,
.year-back-enter-active,
.year-back-leave-active {
  position: absolute;
  top: 0;
  left: 0;
  width: 1ch;
  transition: transform 320ms var(--ease-out);
}

.year-fwd-enter-from {
  transform: translateY(110%);
}

.year-fwd-leave-to {
  transform: translateY(-110%);
}

.year-back-enter-from {
  transform: translateY(-110%);
}

.year-back-leave-to {
  transform: translateY(110%);
}

.manuscript-wheel__years {
  top: var(--wheel-pad-top);
  bottom: var(--wheel-pad-bottom);
}

.manuscript-wheel {
  overscroll-behavior: contain;
  scroll-snap-type: y mandatory;
  scroll-padding-top: var(--wheel-pad-top);
  scroll-padding-bottom: var(--wheel-pad-bottom);
  scrollbar-width: none;
  box-sizing: border-box;
  /* Day rings draw past the cell. Size the inset from the cell so the
     rightmost column keeps its full circle. */
  padding-right: calc(var(--wheel-cell) * 0.7);
  overflow-x: hidden;
}

.manuscript-wheel::-webkit-scrollbar {
  display: none;
}

.manuscript-wheel__space:first-child {
  height: calc((var(--wheel-pad-top) + 100% - var(--wheel-pad-bottom)) / 2 - var(--wheel-row) / 2);
  pointer-events: none;
}

.manuscript-wheel__space:last-child {
  height: calc((var(--wheel-pad-bottom) + 100% - var(--wheel-pad-top)) / 2 - var(--wheel-row) / 2);
  pointer-events: none;
}

.manuscript-wheel__row {
  z-index: 1;
  scroll-snap-align: center;
  transition:
    --scroll-opacity 180ms var(--ease-out),
    --away 180ms var(--ease-out);
}

.manuscript-wheel__row[aria-selected='true'] {
  z-index: 12;
}

.manuscript-wheel__fold {
  min-height: calc(var(--wheel-cell) * 1.6);
  font-family: 'LXGW Bright Code TC', ui-monospace, monospace;
  font-size: var(--wheel-type);
  opacity: var(--scroll-opacity, 0.12);
  transition: --scroll-opacity 180ms var(--ease-out);
}

.manuscript-wheel__fold-mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 3ch;
  flex-shrink: 0;
}

.manuscript-wheel__fold-mark span {
  color: var(--ink);
  letter-spacing: 0.18em;
  line-height: 1;
  font-size: calc(var(--wheel-cell) * 1.15);
}

.manuscript-wheel__fold-rule {
  display: flex;
  align-items: center;
  width: calc(var(--wheel-cell) * 7);
  flex-shrink: 0;
  color: var(--ink);
  font-size: calc(var(--wheel-cell) * 0.85);
  font-variant-numeric: tabular-nums;
}

.manuscript-wheel__fold-rule::before,
.manuscript-wheel__fold-rule::after {
  content: '';
  flex: 1;
  border-top: 1.5px dashed var(--ink);
}

.manuscript-wheel__fold-rule span {
  padding-inline: 0.45rem;
}

.manuscript-wheel[data-snap] .manuscript-wheel__row {
  transition: none;
}

.manuscript-wheel__month {
  color: color-mix(
    in srgb,
    var(--ink) calc((0.08 + (1 - min(var(--away, 1), 2.4) / 2.4) * 0.92) * 100%),
    transparent
  );
  transform-origin: left center;
  transition: color 180ms var(--ease-out);
}

.manuscript-wheel__row[aria-selected='true'] .manuscript-wheel__month {
  color: var(--ink);
}

.manuscript-wheel__grid {
  opacity: 1;
}

.manuscript-wheel__cell {
  display: block;
  position: relative;
  overflow: visible;
  margin: 9%;
  border-radius: 1px;
  outline: none;
  font-size: var(--wheel-cell);
  color: var(--ink);
  opacity: calc(var(--scroll-opacity, 0.12) * var(--cell-tone, 1));
}

/* Square cell sketch: pseudo-elements, no SVG. */
.manuscript-wheel__sketch {
  position: absolute;
  inset: 0;
  display: block;
  pointer-events: none;
}

.manuscript-wheel__sketch::before {
  content: '';
  position: absolute;
  inset: 0;
  border: 1px solid currentColor;
  border-radius: 1px;
  opacity: 0.42;
}

.manuscript-wheel__sketch.is-fill::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 1px;
  background: var(--cell-fill, var(--colored-ink));
  opacity: calc(0.12 + var(--scroll-opacity, 0.12) * 0.24);
  transition: opacity 160ms var(--ease-out);
}

/* Today is marked only by the accent hairline: the square and its entry fill stay
   untouched, so an entry's fill still reads as an entry. */
.manuscript-wheel__cell.is-today .manuscript-wheel__sketch::before {
  border-color: var(--colored-ink);
  opacity: 0.85;
}

.manuscript-wheel__cell.is-empty {
  --cell-tone: 0.08;
  background: transparent;
  pointer-events: none;
}

.manuscript-wheel__cell.is-empty.is-in-focus {
  --cell-tone: 0.28;
}

.manuscript-wheel__cell.is-future {
  pointer-events: none;
}

.manuscript-wheel__cell.is-empty.is-future,
.manuscript-wheel__cell.is-empty.is-in-focus.is-future {
  background: transparent;
  border: 0;
  --cell-tone: 0;
}

.manuscript-wheel__cell.is-entry.is-future {
  --cell-tone: 0.2;
}

.manuscript-wheel__cell.is-today {
  z-index: 3;
}

.manuscript-wheel__cell.is-empty.is-today {
  --cell-tone: 1;
  background-color: transparent;
}

.manuscript-wheel__cell.is-entry {
  --cell-fill: var(--colored-ink);
  background: transparent;
}

.manuscript-wheel__hit {
  position: absolute;
  inset: 0;
  display: block;
  outline: none;
}

.manuscript-wheel__cell.is-void {
  --cell-fill: var(--muted);
  color: var(--muted);
  background: transparent;
}

.manuscript-wheel__cell.is-entry .manuscript-wheel__hit:hover .manuscript-wheel__sketch::after,
.manuscript-wheel__cell.is-entry
  .manuscript-wheel__hit:focus-visible
  .manuscript-wheel__sketch::after,
.manuscript-wheel__cell.is-entry.is-pinned .manuscript-wheel__sketch::after {
  opacity: 0.72;
}

.manuscript-wheel__cell.is-pinned {
  z-index: 2;
}

.manuscript-wheel__ring {
  inset: -3px;
  border: 1px solid var(--colored-ink);
  border-radius: 3px;
  background: color-mix(in srgb, var(--colored-ink) 14%, transparent);
  opacity: 0;
  animation: manuscript-ring-in 140ms ease-out forwards;
}

@keyframes manuscript-ring-in {
  to {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .manuscript-wheel__month,
  .manuscript-wheel__grid,
  .manuscript-wheel__row,
  .manuscript-wheel__cell,
  .year-fwd-enter-active,
  .year-fwd-leave-active,
  .year-back-enter-active,
  .year-back-leave-active {
    transition: none;
    animation: none;
  }
}
</style>

<style>
@property --scroll-opacity {
  syntax: '<number>';
  inherits: true;
  initial-value: 0.12;
}

@property --away {
  syntax: '<number>';
  inherits: true;
  initial-value: 1;
}
.manuscript-heat--skeleton .manuscript-wheel__month {
  opacity: calc(0.08 + (1 - min(var(--away, 1), 2.4) / 2.4) * 0.92);
}

.manuscript-heat--skeleton .manuscript-wheel__cell.manuscript-wheel__cell--skeleton {
  margin: 9%;
  border-radius: 2px;
  background: color-mix(in srgb, var(--ink) 14%, transparent);
  opacity: var(--scroll-opacity, 0.12);
}

.manuscript-heat--skeleton .manuscript-wheel__cell.manuscript-wheel__cell--skeleton.is-entry {
  background: color-mix(in srgb, var(--ink) 32%, transparent);
}

.manuscript-heat--skeleton .manuscript-wheel__cell.manuscript-wheel__cell--skeleton.is-today {
  outline: 1px solid color-mix(in srgb, var(--colored-ink) 75%, transparent);
  outline-offset: 1px;
}
</style>
