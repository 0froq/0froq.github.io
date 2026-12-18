<script setup lang="ts">
import type { TaggedEntry } from '~/utils/tags'
import { inkGlyphPath } from '~/utils/inkDraw'

const props = defineProps<{
  tag: string
  entries: TaggedEntry[]
}>()

const route = useRoute()
const { remember } = useIssueArticleReturn()

const hashPath = computed(() => inkGlyphPath(`tags.detail:${props.tag}`, 'hash'))
const sectionCounts = computed(() =>
  publicationSections
    .map(section => ({
      slug: section.slug,
      count: props.entries.filter(item => item.room === section.slug).length,
    }))
    .filter(section => section.count > 0),
)
</script>

<template>
  <div
    class="tag-page"
    un-relative
    un-h-dvh
    un-overflow-y-auto
    un-px="[var(--gutter)]"
    un-pt="[calc(var(--site-chrome)+2.25rem)]"
    un-pb="[calc(var(--site-footer)+2.5rem)]"
  >
    <div un-max-w-176>
      <NuxtLink
        to="/tags"
        class="group/back mb-[1.45rem] inline-flex items-center gap-[0.45rem] font-serif text-base italic leading-none text-muted no-underline transition-colors duration-150 hover:text-colored-ink focus-visible:text-colored-ink focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-2"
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

      <header class="detail-head mb-[0.65rem] border-b border-line/55 pb-[1.9rem]">
        <div class="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <h1
            class="display"
            un-m-0
            un-flex
            un-items-start
            un-gap="[0.1em]"
            un-font-serif
            un-font-normal
            un-italic
            un-text="[clamp(4rem,6.4vw,5.9rem)] ink"
            un-leading="[0.78]"
            un-tracking="[-0.02em]"
          >
            <svg
              class="hash"
              viewBox="0 0 24 24"
              aria-hidden="true"
              un-block
              un-shrink-0
              un-w="[0.58em]"
              un-h="[0.58em]"
              un-mt="[0.02em]"
              un-overflow-visible
              un-text-colored-ink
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
            <span>{{ tag }}</span>
          </h1>
          <p
            class="detail-meta"
            un-m-0
            un-mb="[0.55rem]"
            un-font-mono
            un-text="xs muted"
            un-tracking="[0.04em]"
            un-tabular-nums
          >
            {{ entries.length }} entries<template
              v-for="section in sectionCounts"
              :key="section.slug"
            >
              · {{ section.slug }} {{ section.count }}</template
            >
          </p>
        </div>
      </header>

      <ol
        class="entries"
        un-m-0
        un-p-0
        un-list-none
      >
        <li
          v-for="item in entries"
          :key="item.entry.path"
        >
          <NuxtLink
            :to="item.entry.path"
            class="group/entry grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-8 py-[0.82rem] no-underline focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-2"
            @click="remember(route.fullPath)"
          >
            <span
              class="entry-title font-serif text-[1.45rem] leading-[1.15] tracking-[-0.01em] text-ink/90 transition-colors duration-200 group-hover/entry:text-colored-ink group-focus-visible/entry:text-colored-ink"
            >
              {{ item.entry.title }}
            </span>
            <span
              class="entry-meta font-mono text-[0.6875rem] tracking-[0.04em] text-muted tabular-nums whitespace-nowrap"
            >
              <span class="entry-room uppercase tracking-[0.09em]">{{ item.label }}</span
              ><template v-if="item.entry.created"> · {{ issueDate(item.entry.created) }}</template>
            </span>
          </NuxtLink>
        </li>
      </ol>
    </div>
    <div
      class="tag-fade"
      aria-hidden="true"
    />
  </div>
</template>

<style scoped>
.tag-page {
  scrollbar-width: none;
}

.tag-page::-webkit-scrollbar {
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
  .entry-title {
    transition: none;
  }
}
</style>
