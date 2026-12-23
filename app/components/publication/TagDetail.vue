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
  { width: '4.2rem', rows: ['9.5rem', '7.5rem'] },
  { width: '5.8rem', rows: ['11rem', '8rem', '10rem', '6.5rem', '9rem'] },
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

const groupedEntries = computed(() =>
  sectionCounts.value.map(section => ({
    ...section,
    entries: props.entries.filter(item => item.room === section.slug),
  })),
)

const titleSize = computed(() => {
  const fit = 17.5 / (0.5 * props.tag.length + 0.68)
  return `min(${Math.min(4.4, fit).toFixed(2)}rem, 12vw)`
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

          <div class="entries m-0 min-w-0">
            <section
              v-for="(group, gi) in skeletonGroups"
              :key="gi"
              :class="gi ? 'mt-7' : undefined"
            >
              <header class="flex items-baseline gap-x-2.5 border-b border-line/45 pb-1.5">
                <span class="font-mono text-[0.65rem] uppercase leading-none tracking-[0.12em]">
                  <SkeletonText :style="{ width: group.width }" />
                </span>
              </header>
              <ol class="mt-1 m-0 min-w-0 list-none p-0">
                <li
                  v-for="(width, i) in group.rows"
                  :key="i"
                >
                  <div
                    class="group/entry grid grid-cols-[4.6rem_minmax(0,1fr)] items-baseline gap-x-3 py-2 no-underline"
                  >
                    <span class="font-mono text-xs leading-none">
                      <SkeletonText class="w-[3.7rem]" />
                    </span>
                    <span
                      class="min-w-0 font-serif text-xl leading-[1.12] tracking-tight md:text-2xl"
                    >
                      <SkeletonText :style="{ width }" />
                    </span>
                  </div>
                </li>
              </ol>
            </section>
          </div>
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

        <div class="entries m-0 min-w-0">
          <section
            v-for="(group, gi) in groupedEntries"
            :key="group.slug"
            :class="gi ? 'mt-7' : undefined"
          >
            <header class="flex items-baseline gap-x-2.5 border-b border-line/45 pb-1.5">
              <h2
                class="m-0 font-mono text-[0.65rem] font-normal uppercase leading-none tracking-[0.12em] text-ink/75"
              >
                {{ group.label }}
              </h2>
              <span class="font-mono text-[0.6rem] leading-none text-muted/65 tabular-nums">
                {{ group.count }}
              </span>
            </header>
            <ol class="mt-1 m-0 min-w-0 list-none p-0">
              <li
                v-for="item in group.entries"
                :key="item.entry.path"
              >
                <NuxtLink
                  :to="item.entry.path"
                  class="group/entry grid grid-cols-[4.6rem_minmax(0,1fr)] items-baseline gap-x-3 py-2 no-underline focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-2"
                  @click="remember(route.fullPath)"
                >
                  <time
                    v-if="item.entry.created"
                    class="whitespace-nowrap font-mono text-[0.625rem] leading-none tracking-[0.04em] text-muted/90 tabular-nums transition-colors duration-200 group-hover/entry:text-ink/70"
                    :datetime="item.entry.created"
                  >
                    {{ issueDate(item.entry.created) }}
                  </time>
                  <span
                    v-else
                    class="font-mono text-[0.625rem] leading-none text-muted/50"
                    >—</span
                  >
                  <span
                    class="min-w-0 font-serif text-xl leading-[1.12] tracking-tight text-ink/90 transition-colors duration-200 group-hover/entry:text-colored-ink group-focus-visible/entry:text-colored-ink md:text-2xl"
                  >
                    {{ item.entry.title }}
                  </span>
                </NuxtLink>
              </li>
            </ol>
          </section>
        </div>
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
