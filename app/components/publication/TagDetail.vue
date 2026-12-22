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
  ['7.8rem', '70%'],
  ['10.4rem', '82%'],
  ['8.8rem', '76%'],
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
            <span
              class="group/back mb-7 inline-flex items-center gap-[0.45rem] font-serif text-base leading-none text-muted italic no-underline"
            >
              <InkArrow
                seed="tags-back"
                dir="left"
                label=""
                aria-hidden="true"
              />
              <SkeletonText class="w-[2.2rem]" />
            </span>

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
              <SkeletonText :style="{ width: skeletonTagWidth }" />
            </h1>

            <div class="mt-8 border-t border-line/55 pt-4">
              <p
                class="m-0 flex items-baseline gap-1.5 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-muted"
              >
                <SkeletonText class="w-[4.8rem]" />
              </p>
              <ul class="mt-3 m-0 flex list-none flex-col gap-2 p-0">
                <li
                  v-for="i in 2"
                  :key="i"
                  class="flex items-center gap-x-2.5"
                >
                  <span
                    class="shrink-0 font-mono text-[0.58rem] uppercase leading-none tracking-[0.08em]"
                  >
                    <SkeletonText class="w-[2.8rem]" />
                  </span>
                  <span
                    class="flex-1 border-b border-dotted border-line/60"
                    aria-hidden="true"
                  />
                  <SkeletonBar
                    width="1rem"
                    height="0.45rem"
                  />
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
                class="group/entry grid grid-cols-[4.2rem_minmax(0,1fr)] items-start gap-x-2.5 py-1.5 no-underline"
              >
                <span
                  class="pt-[0.28rem] font-mono text-[0.56rem] uppercase leading-none tracking-[0.08em]"
                >
                  <SkeletonText class="w-[3rem]" />
                </span>
                <div class="min-w-0">
                  <div class="flex flex-wrap items-baseline gap-x-2">
                    <span
                      class="min-w-0 font-serif text-[1.03rem] leading-[1.25] tracking-[-0.01em]"
                    >
                      <SkeletonText :style="{ width: row[0] }" />
                    </span>
                    <SkeletonBar
                      width="3.3rem"
                      height="0.4rem"
                    />
                  </div>
                  <span
                    class="mt-[0.2rem] hidden min-w-0 font-serif text-[0.8rem] leading-[1.45] sm:block"
                  >
                    <SkeletonText :style="{ width: row[1] }" />
                  </span>
                </div>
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
                  class="shrink-0 font-mono text-[0.58rem] leading-none tracking-[0.08em] uppercase text-muted"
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
              class="group/entry grid grid-cols-[4.2rem_minmax(0,1fr)] items-start gap-x-2.5 py-1.5 no-underline focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-2"
              @click="remember(route.fullPath)"
            >
              <span
                class="pt-[0.28rem] font-mono text-[0.56rem] uppercase leading-none tracking-[0.08em] text-muted/85 transition-colors duration-200 group-hover/entry:text-ink/75"
              >
                {{ item.label }}
              </span>
              <span class="min-w-0">
                <span class="flex flex-wrap items-baseline gap-x-2">
                  <span
                    class="min-w-0 font-serif text-[1.03rem] leading-[1.25] tracking-[-0.01em] text-ink/90 transition-colors duration-200 group-hover/entry:text-colored-ink group-focus-visible/entry:text-colored-ink"
                  >
                    {{ item.entry.title }}
                  </span>
                  <template v-if="item.entry.created">
                    <span
                      aria-hidden="true"
                      class="font-mono text-[0.65rem] leading-none text-muted/40"
                      >·</span
                    >
                    <time
                      class="whitespace-nowrap font-mono text-[0.6rem] leading-none tracking-[0.04em] text-muted tabular-nums"
                      :datetime="item.entry.created"
                    >
                      {{ issueDate(item.entry.created) }}
                    </time>
                  </template>
                </span>
                <span
                  v-if="excerptOf(item.entry)"
                  class="mt-[0.2rem] hidden min-w-0 truncate font-serif text-[0.8rem] leading-[1.45] text-muted/70 transition-colors duration-200 group-hover/entry:text-muted sm:block"
                >
                  {{ excerptOf(item.entry) }}
                </span>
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
