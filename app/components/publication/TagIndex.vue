<script setup lang="ts">
import { inkGlyphPath } from '~/utils/inkDraw'

const props = defineProps<{
  items: LayerEntry[]
}>()

const summaries = computed(() => buildTagSummaries(props.items))
const taggedCount = computed(() => props.items.filter(item => item.tags?.length).length)
const hashPath = inkGlyphPath('tags.index', 'hash')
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
    <div
      un-grid
      un-grid-cols="[minmax(0,21rem)_minmax(0,1fr)]"
      un-gap-x-20
      un-max-lg:grid-cols-1
      un-max-lg:gap-y-10
    >
      <header>
        <p
          class="kicker"
          un-m-0
          un-mb="[1.4rem]"
          un-font-mono
          un-text="[0.6875rem] muted"
          un-tracking="[0.14em]"
          un-uppercase
        >
          Index
        </p>
        <h1
          class="display"
          un-m-0
          un-flex
          un-items-start
          un-gap="[0.1em]"
          un-font-serif
          un-font-normal
          un-italic
          un-text="[clamp(4.5rem,7.3vw,6.6rem)] ink"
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
          <span>tags</span>
        </h1>
        <p
          un-m-0
          un-mt="[1.7rem]"
          un-font-mono
          un-text="xs muted"
          un-tracking="[0.04em]"
          un-tabular-nums
        >
          {{ summaries.length }} tags · {{ taggedCount }} entries
        </p>
        <p
          class="lede"
          un-m-0
          un-mt="[0.9rem]"
          un-max-w="[16.5rem]"
          un-font-serif
          un-text="[0.95rem] ink/70"
          un-leading-normal
        >
          Every tag filed across Essays, Manuscript, and Cabinet.
        </p>
      </header>

      <ol
        class="tag-columns [column-count:2] [column-gap:3.25rem] max-md:[column-count:1]"
        un-m-0
        un-p-0
        un-list-none
      >
        <li
          v-for="summary in summaries"
          :key="summary.tag"
        >
          <NuxtLink
            :to="tagPath(summary.tag)"
            class="group/tag flex items-baseline justify-between gap-4 border-b border-line/55 py-[0.42rem] no-underline transition-colors duration-200 focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-2"
          >
            <span
              class="tag-name font-serif text-[1.28rem] leading-[1.1] tracking-[0.005em] text-ink/90 transition-colors duration-200 group-hover/tag:text-colored-ink group-focus-visible/tag:text-colored-ink"
            >
              {{ summary.tag }}
            </span>
            <span
              class="tag-count font-mono text-[0.6875rem] tracking-[0.04em] text-muted tabular-nums transition-colors duration-200 group-hover/tag:text-colored-ink group-focus-visible/tag:text-colored-ink"
            >
              {{ summary.count }}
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
  .tag-name,
  .tag-count {
    transition: none;
  }
}
</style>
