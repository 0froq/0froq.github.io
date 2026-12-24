<script setup lang="ts">
import type { TaggedEntry } from '~/utils/tags'
import { inkGlyphPath } from '~/utils/inkDraw'

const props = withDefaults(
  defineProps<{
    tag: string
    entries: TaggedEntry[]
    skeleton?: boolean
  }>(),
  {
    skeleton: false,
  },
)

const skeletonGroups = [
  { width: '4.2rem', rows: ['9.5rem', '7.5rem'], small: false },
  { width: '5.8rem', rows: ['11rem', '8rem', '10rem', '6.5rem', '9rem'], small: true },
  { width: '4.4rem', rows: [] as string[], small: false },
]

const route = useRoute()
const { remember } = useIssueArticleReturn()

const hashPath = computed(() => inkGlyphPath(`tags.detail:${props.tag}`, 'hash'))
const sectionCounts = computed(() =>
  publicationSections.map(section => ({
    slug: section.slug,
    label: section.label,
    count: props.entries.filter(item => item.room === section.slug).length,
  })),
)

const groupedEntries = computed(() =>
  sectionCounts.value.map(section => ({
    ...section,
    entries: props.entries.filter(item => item.room === section.slug),
  })),
)

const titleSize = computed(() => {
  const fit = 14.4 / (0.5 * props.tag.length + 0.68)
  return `min(${Math.min(3.6, fit).toFixed(2)}rem, 12vw)`
})

const skeletonTagWidth = computed(
  () => `${Math.max(2.4, Math.min(10, props.tag.length * 0.5)).toFixed(2)}em`,
)
</script>

<template>
  <div
    class="tag-page"
    un-relative
    un-h-dvh
    un-overflow-hidden
  >
    <div class="tag-scroll">
      <template v-if="skeleton">
        <header class="mb-6 border-b border-line/60 pb-5">
          <span
            class="inline-flex items-center gap-[0.45rem] font-serif text-base leading-none text-muted italic"
          >
            <InkArrow
              seed="tags-back"
              dir="left"
              label=""
              aria-hidden="true"
            />
            <SkeletonText class="w-[2.2rem]" />
          </span>

          <div class="mt-1 flex flex-wrap items-end gap-x-8 gap-y-2">
            <h1
              class="m-0 flex items-start gap-[0.1em] font-serif font-normal leading-[0.82] tracking-[-0.02em] text-ink italic"
              :style="{ fontSize: titleSize }"
            >
              <svg
                class="block h-[0.58em] w-[0.58em] shrink-0 overflow-visible text-colored-ink"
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
              <SkeletonText :style="{ width: skeletonTagWidth }" />
            </h1>
            <span class="block pb-[0.2rem] font-mono text-[0.7rem] leading-none tracking-[0.04em]">
              <SkeletonText class="w-[4.6rem]" />
            </span>
          </div>
        </header>

        <div class="grid grid-cols-3 gap-x-10 gap-y-10 max-lg:grid-cols-1">
          <section
            v-for="(group, gi) in skeletonGroups"
            :key="gi"
          >
            <header class="flex items-baseline gap-x-2.5 border-b border-line/45 pb-1.5">
              <span class="font-mono text-[0.65rem] uppercase leading-none tracking-[0.12em]">
                <SkeletonText :style="{ width: group.width }" />
              </span>
              <span class="font-mono text-[0.6rem] leading-none">
                <SkeletonText class="w-[0.5rem]" />
              </span>
            </header>
            <ol
              v-if="group.rows.length"
              class="mt-1 m-0 min-w-0 list-none p-0"
            >
              <li
                v-for="(width, i) in group.rows"
                :key="i"
              >
                <div class="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 py-[0.3rem]">
                  <span
                    class="min-w-0 font-serif leading-[1.3]"
                    :class="group.small ? 'text-[1.2rem]' : 'text-[1.3rem]'"
                  >
                    <SkeletonText :style="{ width }" />
                  </span>
                  <span class="font-mono text-[0.6rem] leading-none">
                    <SkeletonText class="w-[2.6rem]" />
                  </span>
                </div>
              </li>
            </ol>
            <div
              v-else
              class="mt-[0.4rem] font-serif text-base leading-normal"
            >
              <SkeletonText class="w-[7rem]" />
            </div>
          </section>
        </div>
      </template>

      <template v-else>
        <header
          class="mb-6 border-b border-line/60 pb-5"
          data-enter
          :style="{ '--i': 0 }"
        >
          <NuxtLink
            to="/tags"
            class="group/back inline-flex items-center gap-[0.45rem] font-serif text-base leading-none text-muted italic no-underline transition-colors duration-150 hover:text-colored-ink focus-visible:text-colored-ink focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-2 motion-reduce:transition-none"
          >
            <InkArrow
              class="transition-transform duration-[160ms] ease-paper group-hover/back:-translate-x-[0.16em] group-focus-visible/back:-translate-x-[0.16em] motion-reduce:transition-none"
              seed="tags-back"
              dir="left"
              label=""
              aria-hidden="true"
            />
            <span>tags</span>
          </NuxtLink>

          <div class="mt-1 flex flex-wrap items-end gap-x-8 gap-y-2">
            <h1
              class="m-0 flex items-start gap-[0.1em] font-serif font-normal leading-[0.82] tracking-[-0.02em] text-ink italic"
              :style="{ fontSize: titleSize }"
            >
              <svg
                class="block h-[0.58em] w-[0.58em] shrink-0 overflow-visible text-colored-ink"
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
              <span class="break-words">{{ tag }}</span>
            </h1>
            <p
              class="m-0 pb-[0.2rem] font-mono text-[0.7rem] leading-none tracking-[0.04em] text-muted tabular-nums"
            >
              {{ entries.length }} entries
            </p>
          </div>
        </header>

        <div class="grid grid-cols-3 gap-x-10 gap-y-10 max-lg:grid-cols-1">
          <section
            v-for="(group, gi) in groupedEntries"
            :key="group.slug"
          >
            <header
              class="flex items-baseline gap-x-2.5 border-b border-line/45 pb-1.5"
              data-enter
              :style="{ '--i': 1 + gi * 2 }"
            >
              <h2
                class="m-0 font-mono text-[0.65rem] font-normal uppercase leading-none tracking-[0.12em] text-muted"
              >
                {{ group.label }}
              </h2>
              <span class="font-mono text-[0.6rem] leading-none text-muted/70 tabular-nums">
                {{ group.count }}
              </span>
            </header>
            <ol
              v-if="group.entries.length"
              class="mt-1 m-0 min-w-0 list-none p-0"
            >
              <li
                v-for="(item, ri) in group.entries"
                :key="item.entry.path"
                data-enter
                :style="{ '--i': 1 + gi + ri * 3 }"
              >
                <NuxtLink
                  :to="item.entry.path"
                  class="ink-host group/entry grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 py-[0.3rem] no-underline focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-2"
                  @click="remember(route.fullPath)"
                >
                  <span
                    class="min-w-0 font-serif leading-[1.3] text-ink/80 transition-colors duration-200 group-hover/entry:text-ink group-focus-visible/entry:text-ink motion-reduce:transition-none"
                    data-hover-ink="mark"
                    :class="group.slug === 'manuscript' ? 'text-[1.2rem]' : 'text-[1.3rem]'"
                  >
                    {{ item.entry.title }}
                  </span>
                  <time
                    v-if="item.entry.created"
                    class="whitespace-nowrap text-right font-mono text-[0.6rem] leading-none tracking-[0.03em] text-muted tabular-nums transition-colors duration-200 group-hover/entry:text-ink/70 motion-reduce:transition-none"
                    :datetime="item.entry.created"
                  >
                    {{ issueDate(item.entry.created).slice(2) }}
                  </time>
                  <span
                    v-else
                    class="text-right font-mono text-[0.6rem] leading-none text-muted/50"
                    >—</span
                  >
                </NuxtLink>
              </li>
            </ol>
            <p
              v-else
              class="mt-[0.4rem] mb-0 font-serif text-base leading-normal text-muted italic"
              data-enter
              :style="{ '--i': 1 + gi }"
            >
              nothing filed here yet
            </p>
          </section>
        </div>
      </template>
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
</style>
