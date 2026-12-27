<script setup lang="ts">
import { useEventListener } from '@vueuse/core'

const props = withDefaults(
  defineProps<{
    entry?: LayerEntry | null
    skeleton?: boolean
  }>(),
  {
    entry: null,
    skeleton: false,
  },
)

const deck = useManuscriptDeck()
const sheetsEl = ref<HTMLElement | null>(null)
const more = ref(false)

const path = computed(() => props.entry?.path ?? '')

type Doc = NonNullable<Awaited<ReturnType<typeof fetchDoc>>>

// Pages that were read once keep their text, so a page sliding aside does not blank out.
const docs = shallowRef<Record<string, Doc>>({})
const inflight = new Map<string, Promise<unknown>>()
const KEEP = 9

function fetchDoc(target: string) {
  return queryCollection('publication').path(target).first()
}

function remember(doc: Doc) {
  const next = { ...docs.value, [doc.path]: doc }
  // Reading order is chronological, so the oldest keys are the farthest from a reader moving on.
  const keys = Object.keys(next)
  for (const key of keys.slice(0, Math.max(0, keys.length - KEEP))) {
    if (key !== doc.path) delete next[key]
  }
  docs.value = next
}

async function load(target: string) {
  if (!target || docs.value[target]) return docs.value[target] ?? null
  let job = inflight.get(target)
  if (!job) {
    job = fetchDoc(target)
      .then(doc => doc && remember(doc))
      .finally(() => inflight.delete(target))
    inflight.set(target, job)
  }
  await job
  return docs.value[target] ?? null
}

// The page the reader landed on travels in the SSR payload, so hydration starts with its text.
const { data: page } = await useAsyncData(
  () =>
    props.skeleton ? 'manuscript-notebook:skeleton' : `manuscript-notebook:${path.value || 'none'}`,
  async () => {
    if (props.skeleton || !path.value) return null
    return (await load(path.value)) ?? null
  },
  { watch: [() => path.value] },
)
watch(
  page,
  value => {
    if (value && !docs.value[value.path]) remember(value as Doc)
  },
  { immediate: true },
)

// The landed page comes from the payload itself, so the first client render matches the server.
function docOf(target: string) {
  return docs.value[target] ?? (page.value?.path === target ? (page.value as Doc) : null)
}

const prev = computed(() => deck?.readingPrev.value ?? null)
const next = computed(() => deck?.readingNext.value ?? null)

// Neighbour pages are fetched ahead, so a turn swaps no element under the cursor.
watch(
  () => [props.skeleton, prev.value?.path, next.value?.path],
  () => {
    if (import.meta.server || props.skeleton) return
    if (prev.value) void load(prev.value.path)
    if (next.value) void load(next.value.path)
  },
  { immediate: true },
)

const list = computed(() => deck?.readingList.value ?? (props.entry ? [props.entry] : []))
const index = computed(() => list.value.findIndex(item => item.path === path.value))

interface Sheet {
  key: string
  d: -1 | 0 | 1
  entry: LayerEntry | null
}

const sheets = computed<Sheet[]>(() => {
  if (props.skeleton || !props.entry) {
    return ([-1, 0, 1] as const).map(d => ({ key: `ph${d}`, d, entry: null }))
  }
  const out: Sheet[] = []
  const at = index.value
  for (const d of [-1, 0, 1] as const) {
    const entry = at < 0 ? (d === 0 ? props.entry : null) : (list.value[at + d] ?? null)
    if (entry) out.push({ key: entry.path, d, entry })
  }
  return out
})

function metaOf(entry: LayerEntry) {
  const bits: string[] = []
  if (entry.created) bits.push(issueDate(entry.created))
  if (entry.words) bits.push(`${formatCompact(entry.words)} words`)
  return bits.join(' · ')
}

function go(entry: LayerEntry | null) {
  if (entry) deck?.openReading(entry)
}

function currentBody() {
  return sheetsEl.value?.querySelector<HTMLElement>('[data-d="0"] .nb-body') ?? null
}

function updateMore() {
  const body = currentBody()
  more.value = !!body && body.scrollTop + body.clientHeight < body.scrollHeight - 4
}

watch(
  () => [path.value, !!docOf(path.value)],
  ([now], [before]) => {
    nextTick(() => {
      const body = currentBody()
      if (body && now !== before) body.scrollTop = 0
      updateMore()
    })
  },
  { flush: 'post' },
)

onMounted(() => {
  updateMore()
  document.fonts?.ready.then(updateMore)
})
useEventListener(window, 'resize', updateMore, { passive: true })
useEventListener(window, 'keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
  const target = event.target as HTMLElement | null
  if (target?.closest('input, textarea, select, [contenteditable]')) return
  if (event.key === 'ArrowLeft') go(prev.value)
  else if (event.key === 'ArrowRight') go(next.value)
})

// Scrolling past the end of a page turns it. The listener sits on window and
// tests the pointer position, because a browser can keep sending wheel events
// to an element that a turn has just replaced, and none would reach the stack.
// Pulling at an edge takes 90px of wheel delta, or 240px when the same gesture
// was still scrolling the text a moment ago. After a turn, events are ignored
// until the wheel rests, or a fresh, stronger swipe begins.
const PULL_SHORT = 90
const PULL_LONG = 240
const REST_MS = 200
let lastWheelAt = 0
let lastDelta = 0
let turnedAt = 0
let scrolledText = false
let pull = 0
let pullDir = 0
let turned = false

function overStack(event: WheelEvent) {
  const rect = sheetsEl.value?.getBoundingClientRect()
  return (
    !!rect &&
    event.clientX >= rect.left &&
    event.clientX <= rect.right &&
    event.clientY >= rect.top &&
    event.clientY <= rect.bottom
  )
}

function onWheel(event: WheelEvent) {
  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) || !event.deltaY) return
  if (!overStack(event)) return
  const body = currentBody()
  if (!body) return
  const now = performance.now()
  const size = Math.abs(event.deltaY)
  const fresh =
    now - lastWheelAt > REST_MS || (turned && now - turnedAt > 250 && size > lastDelta * 1.8 + 4)
  if (fresh) {
    turned = false
    scrolledText = false
    pull = 0
  }
  lastWheelAt = now
  lastDelta = size
  if (turned) return
  const dir = Math.sign(event.deltaY)
  const atEdge =
    dir > 0 ? body.scrollTop + body.clientHeight >= body.scrollHeight - 2 : body.scrollTop <= 0
  if (!atEdge) {
    scrolledText = true
    pull = 0
    return
  }
  if (dir !== pullDir) pull = 0
  pullDir = dir
  pull += size
  if (pull < (scrolledText ? PULL_LONG : PULL_SHORT)) return
  turned = true
  turnedAt = now
  go(dir > 0 ? next.value : prev.value)
}

useEventListener(window, 'wheel', onWheel, { passive: true, capture: true })
</script>

<template>
  <aside
    class="manuscript-reader [--nb-shift:1rem] lg:[--nb-shift:2.6rem] pt-0 pb-[calc(var(--site-footer)+0.5rem)] lg:flex-1 lg:justify-center lg:pt-[var(--hub-pad-top)] lg:pb-[var(--hub-pad-bottom)]"
    aria-label="Notebook"
    un-relative
    un-flex
    un-flex-col
    un-items-center
    un-pointer-events-auto
    un-min-w-0
    un-w-full
    un-box-border
    un-shrink-0
    un-h="[min(60dvh,38rem)]"
    un-min-h="[22rem]"
    un-lg:h-full
    un-lg:min-h-full
    un-lg:w-auto
    un-lg:min-w-0
    un-lg:max-w="[34rem]"
    un-lg:shrink
  >
    <div class="nb-group">
      <div
        ref="sheetsEl"
        class="nb-stack"
      >
        <TransitionGroup
          tag="div"
          name="nb-sheet"
          class="nb-sheets"
        >
          <article
            v-for="sheet in sheets"
            :key="sheet.key"
            class="nb-page"
            :data-d="sheet.d"
            :aria-hidden="sheet.d !== 0 || undefined"
            :style="{ '--d': sheet.d, '--ad': Math.abs(sheet.d), 'zIndex': 10 - Math.abs(sheet.d) }"
            @click="sheet.d !== 0 && go(sheet.entry)"
          >
            <header class="nb-head">
              <template v-if="!sheet.entry">
                <div class="nb-meta">
                  <SkeletonText class="w-[3.2rem]" />
                  <SkeletonText class="w-[7rem]" />
                </div>
                <div class="nb-title">
                  <SkeletonText class="w-[46%]" />
                </div>
              </template>
              <template v-else>
                <div class="nb-meta">
                  <span class="italic">notebook</span>
                  <span class="truncate tabular-nums">{{ metaOf(sheet.entry) }}</span>
                </div>
                <component
                  :is="sheet.d === 0 ? 'h1' : 'p'"
                  class="nb-title"
                >
                  {{ sheet.entry.title }}
                </component>
              </template>
            </header>

            <div
              class="nb-body"
              :class="{ 'is-more': sheet.d === 0 && more }"
              @scroll.passive="sheet.d === 0 && updateMore()"
            >
              <div class="nb-flow">
                <template v-if="!sheet.entry">
                  <SkeletonText
                    v-for="w in sheet.d === 0 ? ['92%', '86%', '94%', '62%', '88%', '74%'] : []"
                    :key="w"
                    :style="{ width: w }"
                  />
                </template>
                <ContentImageScope
                  v-else-if="docOf(sheet.entry.path)"
                  :path="sheet.entry.path"
                  data-md-content
                  class="nb-prose"
                  un-prose="~"
                  un-relative
                  un-min-w-0
                  un-text="ink"
                >
                  <ContentRenderer :value="docOf(sheet.entry.path)!" />
                </ContentImageScope>
                <template v-else-if="sheet.d === 0">
                  <SkeletonText
                    v-for="w in ['92%', '86%', '94%', '62%', '88%', '74%']"
                    :key="w"
                    :style="{ width: w }"
                  />
                </template>
              </div>
            </div>

            <footer class="nb-folio">
              <span class="nb-hint">{{ sheet.d === 0 && more ? '↓ more' : '' }}</span>
              <span
                v-if="sheet.entry && sheet.d === 0 && index >= 0"
                class="tabular-nums"
                >{{ index + 1 }} / {{ list.length }}</span
              >
            </footer>
          </article>
        </TransitionGroup>
      </div>

      <nav
        v-if="!skeleton"
        class="nb-nav"
        aria-label="Other manuscripts"
      >
        <button
          type="button"
          class="nb-nav__btn"
          :disabled="!prev"
          @click="go(prev)"
        >
          <span aria-hidden="true">←</span>
          <em v-if="prev">{{ prev.title }}</em>
          <span class="sr-only">Previous</span>
        </button>
        <button
          type="button"
          class="nb-nav__btn nb-nav__btn--next"
          :disabled="!next"
          @click="go(next)"
        >
          <span aria-hidden="true">→</span>
          <em v-if="next">{{ next.title }}</em>
          <span class="sr-only">Next</span>
        </button>
      </nav>
      <div
        v-else
        class="nb-nav"
        aria-hidden="true"
      />
    </div>
  </aside>
</template>

<style scoped>
.manuscript-reader {
  container-type: size;
  --nb-pad: calc(var(--nb-shift) + 0.5rem);
  --nb-navh: 3rem;
  --nb-sheet: light-dark(#fcfaf5, #19191a);
  --nb-rule: color-mix(in srgb, var(--ink) 9%, transparent);
  --nb-lh: 1.9rem;
}

/* One group: the sheets with the two turn links right under them. The group is
   the largest 5:7 portrait that fits the space, so the sheet never changes size
   with its text, and the links stay with the sheet instead of the screen edge. */
.nb-group {
  display: flex;
  flex: none;
  flex-direction: column;
  width: min(100cqw - 2 * var(--nb-pad), (100cqh - var(--nb-navh)) * 5 / 7);
}

.nb-stack {
  position: relative;
}

.nb-sheets {
  position: relative;
  aspect-ratio: 5 / 7;
  width: 100%;
}

.nb-page {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--line) 80%, transparent);
  border-radius: 2px 3px 3px 2px;
  background: var(--nb-sheet);
  box-shadow:
    0 1px 2px light-dark(rgb(0 0 0 / 0.1), rgb(0 0 0 / 0.55)),
    0 14px 28px -12px light-dark(rgb(0 0 0 / 0.28), rgb(0 0 0 / 0.85));
  transform: translateX(calc(var(--d) * var(--nb-shift))) rotate(calc(var(--d) * 2.2deg))
    scale(calc(1 - var(--ad) * 0.035));
  transform-origin: 50% 100%;
  transition:
    transform 560ms var(--ease-out),
    opacity 360ms var(--ease-out),
    filter 360ms var(--ease-out);
}

.nb-page:not([data-d='0']) {
  cursor: pointer;
  filter: brightness(0.88);
}

/* Links inside a neighbour page stay dead, a click anywhere turns to it. */
.nb-page:not([data-d='0']) .nb-body {
  pointer-events: none;
}

.nb-page:not([data-d='0']):hover {
  filter: brightness(0.96);
}

.nb-page::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 1.7rem;
  width: 1px;
  background: color-mix(in srgb, var(--colored-ink) 28%, transparent);
  pointer-events: none;
  z-index: 1;
}

.nb-head {
  flex: none;
  padding: 1.25rem 1.4rem 0 2.4rem;
}

.nb-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  min-height: 0.9rem;
  font: 0.62rem/1 var(--font-mono);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
}

.nb-meta > .italic {
  font: italic 0.875rem/1 var(--font-serif);
  letter-spacing: 0;
  text-transform: none;
}

.nb-title {
  margin: 0.9rem 0 0.85rem;
  font: 400 1.75rem/1.12 var(--font-serif);
  letter-spacing: -0.015em;
  color: var(--strong);
}

.nb-body {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: hidden;
  padding: 0 1.4rem calc(var(--nb-lh) * 0.5) 2.4rem;
  border-top: 1px solid var(--nb-rule);
  font-size: 1.02rem;
  line-height: var(--nb-lh);
  color: var(--ink);
  background: repeating-linear-gradient(
    to bottom,
    transparent 0,
    transparent calc(var(--nb-lh) - 1px),
    var(--nb-rule) calc(var(--nb-lh) - 1px),
    var(--nb-rule) var(--nb-lh)
  );
  background-attachment: local;
  scrollbar-width: none;
}

.nb-page[data-d='0'] .nb-body {
  overflow-y: auto;
}

.nb-body::-webkit-scrollbar {
  display: none;
}

.nb-body.is-more {
  -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 2.6rem), transparent);
  mask-image: linear-gradient(to bottom, #000 calc(100% - 2.6rem), transparent);
}

.nb-flow > :deep(.font-skeleton-text) {
  line-height: var(--nb-lh);
}

.nb-prose {
  font-size: 1.02rem;
  line-height: var(--nb-lh);
}

.nb-prose :deep(p),
.nb-prose :deep(ul),
.nb-prose :deep(ol) {
  margin: 0;
}

.nb-prose :deep(:is(p, ul, ol, blockquote, pre, table, h2, h3, h4) + *) {
  margin-top: var(--nb-lh);
}

.nb-prose :deep(:is(h1, h2, h3, h4, h5, h6)) {
  margin-bottom: 0;
  font-size: 1.2em;
  line-height: var(--nb-lh);
}

.nb-prose :deep([role='separator']:first-child) {
  display: none;
}

.nb-prose :deep(div > [role='separator']:first-child + *) {
  margin-top: 0;
}

.nb-folio {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  height: 2.3rem;
  padding: 0 1.4rem 0 2.4rem;
  font: 0.58rem/1 var(--font-mono);
  letter-spacing: 0.1em;
  color: var(--muted);
}

.nb-hint {
  color: var(--colored-ink);
  text-transform: uppercase;
}

.nb-nav {
  display: flex;
  flex: none;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  box-sizing: border-box;
  height: var(--nb-navh);
  padding: 1.3rem 0 0;
  font: 0.7rem/1 var(--font-mono);
  color: var(--muted);
}

.nb-nav__btn {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  min-width: 0;
  max-width: 46%;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition: color 150ms var(--ease-out);
}

.nb-nav__btn--next {
  flex-direction: row-reverse;
  margin-left: auto;
  text-align: right;
}

.nb-nav__btn em {
  overflow: hidden;
  font: italic 0.95rem/1.2 var(--font-serif);
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nb-nav__btn:hover:not(:disabled),
.nb-nav__btn:focus-visible {
  color: var(--colored-ink);
  outline: none;
}

.nb-nav__btn:disabled {
  opacity: 0.28;
  cursor: default;
}

.nb-sheet-enter-from,
.nb-sheet-leave-to {
  opacity: 0;
}

.nb-sheet-leave-active {
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .nb-sheets,
  .nb-page {
    transition: none;
  }
}
</style>
