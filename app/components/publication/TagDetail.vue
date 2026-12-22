<script setup lang="ts">
import type { LayerEntry } from '~/utils/issueList'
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

const skeletonRows = [
  ['9.5rem', '86%'],
  ['7.5rem', '74%'],
  ['11rem', '90%'],
  ['8rem', '78%'],
  ['10rem', '84%'],
  ['6.5rem', '68%'],
  ['9rem', '80%'],
  ['8.5rem', '72%'],
  ['11.5rem', '88%'],
]

const route = useRoute()
const { remember } = useIssueArticleReturn()

const hashPath = computed(() => inkGlyphPath(`tags.detail:${props.tag}`, 'hash'))
const sectionCounts = computed(() =>
  publicationSections
    .map(section => ({
      slug: section.slug,
      label: section.label,
      count: props.entries.filter(item => item.room === section.slug).length,
    }))
    .filter(section => section.count > 0),
)

const titleSize = computed(() => {
  const fit = 17.5 / (0.5 * props.tag.length + 0.68)
  return `min(${Math.min(4.4, fit).toFixed(2)}rem, 12vw)`
})

const skeletonTagWidth = computed(
  () => `${Math.max(2.4, Math.min(10, props.tag.length * 0.5)).toFixed(2)}em`,
)

function excerptOf(entry: LayerEntry) {
  const raw = entry.description?.trim() || entry.slip?.trim() || ''
  return raw.replace(/\s+/g, ' ').trim()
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
      <template v-if="skeleton">
        <div
          class="detail-layout grid grid-cols-[minmax(15rem,18rem)_minmax(0,1fr)] gap-x-20 gap-y-10 max-lg:grid-cols-1"
        >
          <aside class="detail-side self-start lg:sticky lg:top-[1.25rem]">
            <NuxtLink
              to="/tags"
              class="group/back mb-7 inline-flex items-center gap-[0.45rem] font-serif text-base leading-none text-muted italic no-underline transition-colors duration-150 hover:text-colored-ink focus-visible:text-colored-ink focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-2"
            >
              <InkArrow
                class="transition-transform duration-200 group-hover/back:-translate-x-[0.16em] group-focus-visible/back:-translate-x-[0.16em]"
                seed="tags-back"
                dir="left"
                label=""
                aria-hidden="true"
              />
              <span>tags</span>
            </NuxtLink>

            <h1
              class="detail-display m-0 flex items-center gap-[0.12em] font-serif font-normal leading-[0.82] tracking-[-0.02em] text-ink italic"
              :style="{ fontSize: titleSize }"
            >
              <svg
                class="hash block h-[0.52em] w-[0.52em] shrink-0 overflow-visible text-colored-ink"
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

            <div class="mt-8 border-t border-line/55 pt-4">
              <p
                class="m-0 flex items-baseline gap-1.5 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-muted"
              >
                <span class="text-sm leading-none tracking-normal text-ink/85 tabular-nums">{{
                  entries.length
                }}</span>
                <span>entries</span>
              </p>
              <ul class="mt-3 m-0 flex list-none flex-col gap-2 p-0">
                <li
                  v-for="section in sectionCounts"
                  :key="section.slug"
                  class="flex items-center gap-x-2.5"
                >
                  <span
                    class="inline-flex items-center rounded-[2px] border border-line/70 px-1.5 py-[0.12rem] font-mono text-[0.58rem] leading-none tracking-[0.08em] uppercase text-muted"
                  >
                    {{ section.label }}
                  </span>
                  <span
                    class="flex-1 border-b border-dotted border-line/60"
                    aria-hidden="true"
                  />
                  <span class="shrink-0 font-mono text-xs leading-none text-ink/80 tabular-nums">{{
                    section.count
                  }}</span>
                </li>
              </ul>
            </div>
          </aside>

          <ol class="entries m-0 min-w-0 list-none p-0">
            <li
              v-for="(row, i) in skeletonRows"
              :key="i"
            >
              <div
                class="group/entry grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-1 no-underline max-md:gap-x-3"
              >
                <span class="flex min-w-0 items-baseline gap-x-2.5">
                  <span class="min-w-0 font-serif text-[1.02rem] leading-[1.22] tracking-[-0.01em]">
                    <SkeletonText :style="{ width: row[0] }" />
                  </span>
                  <span
                    class="hidden min-w-0 flex-1 font-serif text-[0.78rem] leading-snug sm:block"
                  >
                    <SkeletonText :style="{ width: row[1] }" />
                  </span>
                </span>
                <span class="flex shrink-0 items-center justify-self-end gap-x-2">
                  <span
                    class="inline-flex h-[0.95rem] w-[3.3rem] items-center rounded-[2px] border border-line/70 px-1.5"
                  >
                    <SkeletonBar
                      width="100%"
                      height="0.42rem"
                    />
                  </span>
                  <SkeletonBar
                    width="3.5rem"
                    height="0.45rem"
                  />
                </span>
              </div>
            </li>
          </ol>
        </div>
      </template>

      <div
        v-else
        class="detail-layout grid grid-cols-[minmax(15rem,18rem)_minmax(0,1fr)] gap-x-20 gap-y-10 max-lg:grid-cols-1"
      >
        <aside class="detail-side self-start lg:sticky lg:top-[1.25rem]">
          <NuxtLink
            to="/tags"
            class="group/back mb-7 inline-flex items-center gap-[0.45rem] font-serif text-base leading-none text-muted italic no-underline transition-colors duration-150 hover:text-colored-ink focus-visible:text-colored-ink focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-2"
          >
            <InkArrow
              class="transition-transform duration-200 group-hover/back:-translate-x-[0.16em] group-focus-visible/back:-translate-x-[0.16em]"
              seed="tags-back"
              dir="left"
              label=""
              aria-hidden="true"
            />
            <span>tags</span>
          </NuxtLink>

          <h1
            class="detail-display m-0 flex items-center gap-[0.12em] font-serif font-normal leading-[0.82] tracking-[-0.02em] text-ink italic"
            :style="{ fontSize: titleSize }"
          >
            <svg
              class="hash block h-[0.52em] w-[0.52em] shrink-0 overflow-visible text-colored-ink"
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

          <div class="mt-8 border-t border-line/55 pt-4">
            <p
              class="m-0 flex items-baseline gap-1.5 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-muted"
            >
              <span class="text-sm leading-none tracking-normal text-ink/85 tabular-nums">{{
                entries.length
              }}</span>
              <span>entries</span>
            </p>
            <ul class="mt-3 m-0 flex list-none flex-col gap-2 p-0">
              <li
                v-for="section in sectionCounts"
                :key="section.slug"
                class="flex items-center gap-x-2.5"
              >
                <span
                  class="inline-flex items-center rounded-[2px] border border-line/70 px-1.5 py-[0.12rem] font-mono text-[0.58rem] leading-none tracking-[0.08em] uppercase text-muted"
                >
                  {{ section.label }}
                </span>
                <span
                  class="flex-1 border-b border-dotted border-line/60"
                  aria-hidden="true"
                />
                <span class="shrink-0 font-mono text-xs leading-none text-ink/80 tabular-nums">{{
                  section.count
                }}</span>
              </li>
            </ul>
          </div>
        </aside>

        <ol class="entries m-0 min-w-0 list-none p-0">
          <li
            v-for="item in entries"
            :key="item.entry.path"
          >
            <NuxtLink
              :to="item.entry.path"
              class="group/entry grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-1 no-underline focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-2 max-md:gap-x-3"
              @click="remember(route.fullPath)"
            >
              <span class="flex min-w-0 items-baseline gap-x-2.5">
                <span
                  class="min-w-0 font-serif text-[1.02rem] leading-[1.22] tracking-[-0.01em] text-ink/90 transition-colors duration-200 group-hover/entry:text-colored-ink group-focus-visible/entry:text-colored-ink"
                >
                  {{ item.entry.title }}
                </span>
                <span
                  v-if="excerptOf(item.entry)"
                  class="hidden min-w-0 flex-1 truncate font-serif text-[0.78rem] leading-snug text-muted/70 transition-colors duration-200 group-hover/entry:text-muted sm:block"
                >
                  {{ excerptOf(item.entry) }}
                </span>
              </span>
              <span
                class="flex shrink-0 items-center justify-self-end gap-x-2 font-mono text-[0.625rem] leading-none text-muted tabular-nums"
              >
                <span
                  class="inline-flex items-center rounded-[2px] border border-line/70 px-1.5 py-[0.12rem] text-[0.58rem] leading-none tracking-[0.08em] uppercase transition-colors duration-200 group-hover/entry:border-muted/70 group-hover/entry:text-ink/80"
                >
                  {{ item.label }}
                </span>
                <time
                  v-if="item.entry.created"
                  class="whitespace-nowrap tracking-[0.04em]"
                  :datetime="item.entry.created"
                >
                  {{ issueDate(item.entry.created) }}
                </time>
              </span>
            </NuxtLink>
          </li>
        </ol>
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

@media (prefers-reduced-motion: reduce) {
  .detail-display {
    transition: none;
  }
}
</style>
