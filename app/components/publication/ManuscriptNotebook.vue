<script setup lang="ts">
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
const scrollEl = ref<HTMLElement | null>(null)
const turn = ref<'open' | 'prev' | 'next'>('open')
let turnTarget: string | null = null

const path = computed(() => props.entry?.path ?? '')

const { data: page } = useAsyncData(
  () =>
    props.skeleton ? 'manuscript-notebook:skeleton' : `manuscript-notebook:${path.value || 'none'}`,
  () => {
    if (props.skeleton || !path.value) return Promise.resolve(null)
    return queryCollection('publication').path(path.value).first()
  },
  { watch: [() => path.value] },
)

const currentPage = computed(() => {
  const value = page.value
  return value && props.entry && value.path === props.entry.path ? value : null
})

const prev = computed(() => deck?.readingPrev.value ?? null)
const next = computed(() => deck?.readingNext.value ?? null)

const meta = computed(() => {
  const entry = props.entry
  if (!entry) return ''
  const bits: string[] = []
  if (entry.created) bits.push(issueDate(entry.created))
  if (entry.words) bits.push(`${formatCompact(entry.words)} words`)
  return bits.join(' · ')
})

function go(entry: LayerEntry, direction: 'prev' | 'next') {
  turnTarget = entry.path
  turn.value = direction
  deck?.openReading(entry)
}

function excerptOf(entry: LayerEntry) {
  const raw = entry.description?.trim() || entry.slip?.trim() || ''
  return raw.replace(/\s+/g, ' ').trim()
}

watch(
  () => props.entry?.path,
  (nextPath, prevPath) => {
    if (nextPath === prevPath) return
    if (turnTarget === nextPath) turnTarget = null
    else turn.value = 'open'
    nextTick(() => {
      scrollEl.value?.scrollTo({ top: 0 })
    })
  },
)
</script>

<template>
  <aside
    class="manuscript-reader pt-0 pb-[calc(var(--site-footer)+0.5rem)] lg:flex-1 lg:pt-[calc(var(--hub-pad-top)+var(--hub-body-pad-top))] lg:pb-[var(--hub-pad-bottom)]"
    aria-label="Notebook"
    un-relative
    un-flex
    un-flex-col
    un-pointer-events-auto
    un-min-w-0
    un-w-full
    un-box-border
    un-shrink-0
    un-h="[min(60dvh,38rem)]"
    un-min-h="[20rem]"
    un-md:h="[min(62dvh,40rem)]"
    un-lg:h-full
    un-lg:min-h-full
    un-lg:w-auto
    un-lg:min-w-0
    un-lg:max-w="[36rem]"
    un-lg:shrink
  >
    <div
      class="manuscript-reader__book relative mx-auto h-full min-h-0 w-full max-w-[42rem] lg:mx-0 lg:max-w-none"
    >
      <div
        class="manuscript-reader__sheet relative z-1 flex h-full min-h-0 w-full flex-col overflow-hidden rounded-[4px] border border-line/70 bg-paper"
      >
        <div class="manuscript-reader__stage relative min-h-0 flex-1 overflow-hidden bg-paper">
          <Transition :name="`page-${turn}`">
            <article
              :key="skeleton ? 'skeleton' : (entry?.path ?? 'empty')"
              class="manuscript-reader__page absolute inset-0 flex flex-col bg-paper"
            >
              <template v-if="skeleton">
                <header class="shrink-0 border-b border-line/55 pt-4 pr-5 pb-4 pl-7">
                  <div class="flex items-center justify-between gap-4">
                    <span class="font-serif text-sm leading-none">
                      <SkeletonText class="w-[3.2rem]" />
                    </span>
                    <span class="font-mono text-[0.62rem] leading-none">
                      <SkeletonText class="w-[7rem]" />
                    </span>
                  </div>
                  <div class="mt-3.5 font-serif text-[1.7rem] leading-[1.12]">
                    <SkeletonText class="w-[46%]" />
                  </div>
                </header>
                <div class="min-h-0 flex-1 overflow-hidden py-4 pr-5 pl-7">
                  <div class="flex flex-col gap-2.5">
                    <SkeletonText class="w-[92%]" />
                    <SkeletonText class="w-[86%]" />
                    <SkeletonText class="w-[94%]" />
                    <SkeletonText class="w-[62%]" />
                    <SkeletonText class="mt-2 w-[88%]" />
                    <SkeletonText class="w-[74%]" />
                    <SkeletonText class="w-[58%]" />
                  </div>
                </div>
              </template>

              <template v-else-if="entry">
                <header class="shrink-0 border-b border-line/55 pt-4 pr-5 pb-4 pl-7">
                  <div class="flex items-center justify-between gap-4">
                    <span class="font-serif text-sm leading-none text-muted italic">notebook</span>
                    <p
                      v-if="meta"
                      class="m-0 truncate font-mono text-[0.62rem] leading-none tracking-[0.08em] text-muted/85 uppercase tabular-nums"
                    >
                      {{ meta }}
                    </p>
                  </div>
                  <h1
                    class="mt-3.5 mb-0 font-serif text-[1.7rem] leading-[1.12] font-normal tracking-[-0.015em] text-ink"
                  >
                    {{ entry.title }}
                  </h1>
                </header>

                <div
                  ref="scrollEl"
                  class="min-h-0 flex-1 overflow-y-auto overscroll-contain py-4 pr-5 pl-7"
                >
                  <div
                    v-if="currentPage"
                    data-md-content
                    class="manuscript-reader__prose"
                    un-prose="~"
                    un-relative
                    un-min-w-0
                    un-text="[1.02rem] ink"
                    un-leading="[1.85]"
                  >
                    <ContentRenderer :value="currentPage" />
                  </div>
                  <div
                    v-else
                    class="flex flex-col gap-2.5 pt-1"
                    aria-hidden="true"
                  >
                    <SkeletonText class="w-[92%]" />
                    <SkeletonText class="w-[86%]" />
                    <SkeletonText class="w-[94%]" />
                    <SkeletonText class="w-[62%]" />
                    <SkeletonText class="mt-2 w-[88%]" />
                    <SkeletonText class="w-[74%]" />
                  </div>
                </div>
              </template>

              <template v-else>
                <header class="shrink-0 border-b border-line/55 pt-4 pr-5 pb-4 pl-7">
                  <span class="font-serif text-sm leading-none text-muted italic">notebook</span>
                </header>
                <p class="m-0 py-6 pr-5 pl-7 font-serif text-[0.95rem] text-muted italic">
                  Nothing here yet.
                </p>
              </template>
            </article>
          </Transition>
        </div>

        <footer
          v-if="skeleton"
          class="shrink-0 border-t border-line/55 px-3 py-3"
          aria-hidden="true"
        >
          <div class="grid grid-cols-2 gap-2">
            <span
              v-for="i in 2"
              :key="i"
              class="block rounded-[2px] border border-line/55 px-3 py-2.5"
            >
              <SkeletonText class="w-[2.8rem]" />
              <SkeletonText class="mt-1.5 w-[5.5rem]" />
              <SkeletonText class="mt-1.5 w-[4rem]" />
            </span>
          </div>
        </footer>

        <footer
          v-else-if="prev || next"
          class="shrink-0 border-t border-line/55 px-3 py-3"
        >
          <nav
            class="grid grid-cols-2 gap-2"
            aria-label="Other manuscripts"
          >
            <button
              v-if="prev"
              type="button"
              class="group/nav min-w-0 rounded-[2px] border border-line/55 px-3 py-2.5 text-left no-underline transition-colors duration-150 hover:border-muted/70 focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-2"
              @click="go(prev, 'prev')"
            >
              <span
                class="flex items-center gap-1.5 font-mono text-[0.56rem] leading-none tracking-[0.1em] text-muted/80 uppercase transition-colors group-hover/nav:text-ink/70"
              >
                <span aria-hidden="true">←</span>
                <span>Previous</span>
              </span>
              <span
                class="mt-1.5 block truncate font-serif text-[0.96rem] leading-snug text-ink/90 transition-colors group-hover/nav:text-colored-ink"
              >
                {{ prev.title }}
              </span>
              <span
                v-if="prev.created"
                class="mt-0.5 block font-mono text-[0.58rem] leading-none tracking-[0.04em] text-muted/75 tabular-nums"
              >
                {{ issueDate(prev.created) }}
              </span>
              <span
                v-if="excerptOf(prev)"
                class="mt-1.5 hidden sm:block"
              >
                <span
                  class="block font-serif text-[0.76rem] leading-[1.4] text-muted/65"
                  un-line-clamp-2
                  >{{ excerptOf(prev) }}</span
                >
              </span>
            </button>
            <span
              v-else
              aria-hidden="true"
            />

            <button
              v-if="next"
              type="button"
              class="group/nav min-w-0 rounded-[2px] border border-line/55 px-3 py-2.5 text-right no-underline transition-colors duration-150 hover:border-muted/70 focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-2"
              @click="go(next, 'next')"
            >
              <span
                class="flex items-center justify-end gap-1.5 font-mono text-[0.56rem] leading-none tracking-[0.1em] text-muted/80 uppercase transition-colors group-hover/nav:text-ink/70"
              >
                <span>Next</span>
                <span aria-hidden="true">→</span>
              </span>
              <span
                class="mt-1.5 block truncate font-serif text-[0.96rem] leading-snug text-ink/90 transition-colors group-hover/nav:text-colored-ink"
              >
                {{ next.title }}
              </span>
              <span
                v-if="next.created"
                class="mt-0.5 block font-mono text-[0.58rem] leading-none tracking-[0.04em] text-muted/75 tabular-nums"
              >
                {{ issueDate(next.created) }}
              </span>
              <span
                v-if="excerptOf(next)"
                class="mt-1.5 hidden sm:block"
              >
                <span
                  class="block font-serif text-[0.76rem] leading-[1.4] text-muted/65"
                  un-line-clamp-2
                  >{{ excerptOf(next) }}</span
                >
              </span>
            </button>
            <span
              v-else
              aria-hidden="true"
            />
          </nav>
        </footer>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.manuscript-reader__prose :deep([role='separator']:first-child) {
  display: none;
}

.manuscript-reader__prose :deep(div > [role='separator']:first-child + *) {
  margin-top: 0;
}

.manuscript-reader__book::before,
.manuscript-reader__book::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 1px solid color-mix(in srgb, var(--line) 82%, transparent);
  border-radius: 4px;
  background: var(--paper);
  pointer-events: none;
}

.manuscript-reader__book::before {
  opacity: 0.7;
  transform: translate(4px, 4px);
}

.manuscript-reader__book::after {
  opacity: 0.4;
  transform: translate(8px, 8px);
}

.manuscript-reader__sheet {
  animation: diary-open 280ms var(--ease-out) both;
  box-shadow:
    0 1px 0 color-mix(in srgb, var(--ink) 14%, var(--paper)),
    0 10px 28px -20px color-mix(in srgb, var(--ink) 45%, transparent);
}

.manuscript-reader__stage {
  perspective: 1600px;
}

.manuscript-reader__page {
  backface-visibility: hidden;
  transform-style: preserve-3d;
  will-change: transform;
}

.manuscript-reader__page::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0.9rem;
  width: 1px;
  background: color-mix(in srgb, var(--colored-ink) 24%, transparent);
  pointer-events: none;
  z-index: 2;
}

.manuscript-reader__page::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to left,
    color-mix(in srgb, var(--ink) 16%, transparent),
    transparent 34%
  );
  opacity: 0;
  pointer-events: none;
  transition: opacity 260ms var(--ease-out);
  z-index: 3;
}

.page-next-leave-active,
.page-next-enter-active,
.page-prev-leave-active,
.page-prev-enter-active {
  transition:
    transform 390ms cubic-bezier(0.22, 0.72, 0.22, 1),
    opacity 260ms var(--ease-out);
}

.page-next-leave-active,
.page-prev-leave-active {
  z-index: 2;
}

.page-next-enter-active,
.page-prev-enter-active {
  z-index: 1;
}

.page-next-leave-active {
  transform-origin: left center;
}

.page-next-leave-active::after {
  opacity: 1;
}

.page-next-leave-to {
  transform: rotateY(-82deg) translateX(-1%);
}

.page-next-enter-from {
  opacity: 0.55;
  transform: translateX(3%);
}

.page-prev-leave-active {
  transform-origin: right center;
}

.page-prev-leave-active::after {
  background: linear-gradient(
    to right,
    color-mix(in srgb, var(--ink) 16%, transparent),
    transparent 34%
  );
  opacity: 1;
}

.page-prev-leave-to {
  transform: rotateY(82deg) translateX(1%);
}

.page-prev-enter-from {
  opacity: 0.55;
  transform: translateX(-3%);
}

.page-open-leave-active {
  transition: opacity 120ms ease;
  z-index: 2;
}

.page-open-enter-active {
  transition: opacity 200ms ease;
  z-index: 1;
}

.page-open-leave-to {
  opacity: 0;
}

.page-open-enter-from {
  opacity: 0;
}

@keyframes diary-open {
  from {
    opacity: 0;
    transform: translateY(6px) scale(0.995);
  }

  to {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .manuscript-reader__sheet {
    animation: none;
  }

  .page-next-leave-active,
  .page-next-enter-active,
  .page-prev-leave-active,
  .page-prev-enter-active,
  .page-open-leave-active,
  .page-open-enter-active {
    transition: none;
  }
}
</style>
