<script setup lang="ts">
const props = defineProps<{
  entry: LayerEntry
}>()

const deck = useManuscriptDeck()
const scrollEl = ref<HTMLElement | null>(null)

const { data: page } = useAsyncData(
  () => `manuscript-reader:${props.entry.path}`,
  () => queryCollection('publication').path(props.entry.path).first(),
  { watch: [() => props.entry.path] },
)

const currentPage = computed(() => {
  const value = page.value
  return value && value.path === props.entry.path ? value : null
})

const prev = computed(() => deck?.readingPrev.value ?? null)
const next = computed(() => deck?.readingNext.value ?? null)

const meta = computed(() => {
  const bits: string[] = []
  if (props.entry.created) bits.push(issueDate(props.entry.created))
  if (props.entry.words) bits.push(`${formatCompact(props.entry.words)} words`)
  return bits.join(' · ')
})

function close() {
  deck?.closeReading()
}

function go(entry: LayerEntry) {
  deck?.openReading(entry)
}

function excerptOf(entry: LayerEntry) {
  const raw = entry.description?.trim() || entry.slip?.trim() || ''
  return raw.replace(/\s+/g, ' ').trim()
}

watch(
  () => props.entry.path,
  () => {
    nextTick(() => {
      scrollEl.value?.scrollTo({ top: 0 })
    })
  },
)
</script>

<template>
  <aside
    class="manuscript-reader pt-0 pb-[calc(var(--site-footer)+0.5rem)] lg:pt-[calc(var(--hub-pad-top)+var(--hub-body-pad-top))] lg:pb-[var(--hub-pad-bottom)]"
    aria-label="Manuscript"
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
    un-lg:w="[32rem]"
    un-lg:min-w="[32rem]"
    un-lg:max-w="[32rem]"
    un-lg:flex-none
    @keydown.esc.stop="close"
  >
    <div
      class="manuscript-reader__sheet mx-auto flex h-full min-h-0 w-full max-w-[42rem] flex-col overflow-hidden rounded-[3px] border border-line/70 bg-paper lg:mx-0 lg:max-w-none"
    >
      <header class="shrink-0 border-b border-line/55 px-5 pt-4 pb-4">
        <div class="flex items-center justify-between gap-4">
          <button
            type="button"
            class="group/back inline-flex items-center gap-[0.4rem] font-serif text-sm leading-none text-muted italic no-underline transition-colors duration-150 hover:text-colored-ink focus-visible:text-colored-ink focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-2"
            @click="close"
          >
            <InkArrow
              seed="manuscript-reader-back"
              dir="left"
              label=""
              aria-hidden="true"
            />
            <span>cards</span>
          </button>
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
        class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4"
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

      <footer
        v-if="prev || next"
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
            @click="go(prev)"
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
            @click="go(next)"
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
  </aside>
</template>

<style scoped>
.manuscript-reader__prose :deep([role='separator']:first-child) {
  display: none;
}

.manuscript-reader__prose :deep(div > [role='separator']:first-child + *) {
  margin-top: 0;
}

.manuscript-reader__sheet {
  box-shadow:
    0 1px 0 color-mix(in srgb, var(--ink) 14%, var(--paper)),
    0 10px 28px -20px color-mix(in srgb, var(--ink) 45%, transparent);
}
</style>
