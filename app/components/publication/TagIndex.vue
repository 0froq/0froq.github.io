<script setup lang="ts">
import { inkGlyphPath } from '~/utils/inkDraw'

const props = withDefaults(
  defineProps<{
    items: LayerEntry[]
    skeleton?: boolean
  }>(),
  {
    skeleton: false,
  },
)

const skeletonGroups = [
  ['4.2rem'],
  ['3.4rem', '6.2rem'],
  ['4.8rem', '3.2rem', '5.4rem', '4.4rem', '6rem'],
  ['3.8rem'],
  ['5.6rem', '3.4rem', '4.8rem', '3rem'],
  ['4.6rem', '2.4rem', '5.2rem', '3.8rem'],
  ['5.8rem', '3.6rem', '4rem'],
  ['4rem', '6.4rem'],
  ['3.4rem', '5rem', '3rem'],
  ['6rem', '4.2rem'],
  ['4.2rem', '3.4rem'],
  ['4.8rem'],
]

const summaries = computed(() => buildTagSummaries(props.items))
const taggedCount = computed(() => props.items.filter(item => item.tags?.length).length)
const hashPath = inkGlyphPath('tags.index', 'hash')

const tags = computed(() =>
  summaries.value
    .map(({ tag, count }) => ({ tag, count }))
    .sort((a, b) => a.tag.localeCompare(b.tag)),
)

const groups = computed(() => {
  const byLetter = new Map<string, typeof tags.value>()
  for (const item of tags.value) {
    const letter = item.tag.charAt(0).toLocaleUpperCase()
    const list = byLetter.get(letter)
    if (list) list.push(item)
    else byLetter.set(letter, [item])
  }
  return [...byLetter.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([letter, items]) => ({ letter, items }))
})
</script>

<template>
  <div
    class="tag-page"
    un-relative
    un-h-dvh
    un-overflow-hidden
  >
    <div class="tag-scroll">
      <header
        class="tg-head mb-[2.2rem] flex items-baseline justify-between gap-6 border-b border-line/60 pb-4"
        :data-enter="skeleton ? undefined : ''"
        :style="{ '--i': 0 }"
      >
        <h1
          class="tg-h m-0 flex items-start gap-[0.12em] font-serif text-[2.8rem] leading-[0.85] font-normal tracking-[-0.02em] text-ink italic"
        >
          <svg
            class="hash mt-[0.05em] block h-[0.58em] w-[0.58em] shrink-0 overflow-visible text-colored-ink"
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
          <SkeletonText
            v-if="skeleton"
            class="w-[3.4rem]"
          />
          <template v-else>tags</template>
        </h1>
        <p
          class="tg-stat m-0 mb-1 font-mono text-[0.7rem] tracking-[0.04em] text-muted tabular-nums"
        >
          <SkeletonText
            v-if="skeleton"
            class="w-[9.5rem]"
          />
          <template v-else>{{ summaries.length }} tags · {{ taggedCount }} entries</template>
        </p>
      </header>

      <div
        v-if="skeleton"
        class="ta"
        aria-hidden="true"
      >
        <section
          v-for="(rows, gi) in skeletonGroups"
          :key="gi"
          class="ta-g mb-[1.8rem] grid grid-cols-[1.6rem_minmax(0,1fr)] gap-[0.4rem] break-inside-avoid"
        >
          <h2
            class="ta-k m-0 mt-[0.35rem] font-mono text-[0.7rem] leading-none font-normal tracking-[0.1em] text-colored-ink uppercase"
          >
            <SkeletonText class="w-[0.65rem]" />
          </h2>
          <ul class="m-0 grid list-none gap-[0.15rem] p-0">
            <li
              v-for="(width, i) in rows"
              :key="i"
            >
              <span
                class="ta-t flex items-baseline justify-between gap-[0.8rem] font-serif text-[1.4rem] leading-[1.3] italic"
              >
                <SkeletonText :style="{ width }" />
                <span class="shrink-0 font-mono text-[0.6rem] not-italic">
                  <SkeletonText class="w-[0.8rem]" />
                </span>
              </span>
            </li>
          </ul>
        </section>
      </div>

      <div
        v-else
        class="ta"
      >
        <section
          v-for="(group, gi) in groups"
          :key="group.letter"
          class="ta-g mb-[1.8rem] grid grid-cols-[1.6rem_minmax(0,1fr)] gap-[0.4rem] break-inside-avoid"
          data-enter
          :style="{ '--i': gi + 1 }"
        >
          <h2
            class="ta-k m-0 mt-[0.35rem] font-mono text-[0.7rem] leading-none font-normal tracking-[0.1em] text-colored-ink uppercase"
          >
            {{ group.letter }}
          </h2>
          <ul class="m-0 grid list-none gap-[0.15rem] p-0">
            <li
              v-for="item in group.items"
              :key="item.tag"
            >
              <NuxtLink
                :to="tagPath(item.tag)"
                class="ta-t ink-host group/row flex items-baseline justify-between gap-[0.8rem] font-serif text-[1.4rem] leading-[1.3] text-ink italic transition-colors duration-150 ease-paper hover:text-colored-ink focus-visible:text-colored-ink focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-[4px]"
              >
                <span data-hover-ink="underline">{{ item.tag }}</span>
                <span
                  class="shrink-0 font-mono text-[0.6rem] font-normal text-muted not-italic tabular-nums transition-colors duration-[160ms] group-hover/row:text-ink group-focus-visible/row:text-ink motion-reduce:transition-none"
                  >{{ item.count }}</span
                >
              </NuxtLink>
            </li>
          </ul>
        </section>
      </div>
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
  inset: calc(var(--site-chrome) + 0.35rem) 0 0;
  padding: 1.25rem var(--gutter) calc(var(--site-footer) + 2rem);
  overflow-y: auto;
  scrollbar-width: none;
  mask-image: linear-gradient(to bottom, transparent 0, #000 1.25rem);
  -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 1.25rem);
}

.tag-scroll::-webkit-scrollbar {
  display: none;
}

.tg-head,
.ta {
  max-width: 62rem;
  margin-inline: auto;
}

.ta {
  columns: 4 11rem;
  column-gap: 2.5rem;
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
  .ta-t {
    transition: none;
  }
}
</style>
