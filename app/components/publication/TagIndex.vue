<script setup lang="ts">
import { inkGlyphPath } from '~/utils/inkDraw'

const props = defineProps<{
  items: LayerEntry[]
}>()

const summaries = computed(() => buildTagSummaries(props.items))
const taggedCount = computed(() => props.items.filter(item => item.tags?.length).length)
const hashPath = inkGlyphPath('tags.index', 'hash')

const cloudTags = computed(() => {
  const list = [...summaries.value]
  let state = 0x6d2b79f5
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0
    return (state >>> 0) / 4294967296
  }
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1))
    const item = list[i]
    const other = list[j]
    if (item && other) {
      list[i] = other
      list[j] = item
    }
  }
  return list
})

function tagSize(count: number) {
  return `${(1.18 + Math.sqrt(count) * 1.08).toFixed(2)}rem`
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
      <header class="flex items-end justify-between gap-6 border-b border-line/45 pb-5">
        <div class="flex items-center gap-3">
          <svg
            class="block h-[2.05rem] w-[2.05rem] shrink-0 overflow-visible text-colored-ink"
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
          <h1
            class="m-0 font-serif text-[2.8rem] leading-[0.8] font-normal tracking-[-0.02em] text-ink italic"
          >
            tags
          </h1>
        </div>
        <p class="m-0 mb-1 font-mono text-xs tracking-[0.04em] text-muted tabular-nums">
          {{ summaries.length }} tags · {{ taggedCount }} entries
        </p>
      </header>

      <ol
        class="tag-cloud"
        un-m-0
        un-p-0
        un-list-none
      >
        <li
          v-for="summary in cloudTags"
          :key="summary.tag"
        >
          <NuxtLink
            :to="tagPath(summary.tag)"
            class="tag-word-link"
            :style="{ '--tag-size': tagSize(summary.count) }"
          >
            <span class="tag-word">{{ summary.tag }}</span>
            <span class="tag-count">{{ summary.count }}</span>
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

.tag-cloud {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: center;
  gap: 1.15rem 1.4rem;
  margin-top: 2.75rem;
}

.tag-word-link {
  display: inline-flex;
  align-items: flex-start;
  font-size: min(var(--tag-size), 8.5rem, 10.5vw);
  line-height: 0.9;
  color: color-mix(in srgb, var(--ink) 86%, transparent);
  text-decoration: none;
  transition: color 200ms var(--ease-out);
}

.tag-word-link:focus-visible {
  outline: 1px solid var(--colored-ink);
  outline-offset: 4px;
}

.tag-word {
  font-family: var(--font-serif);
  font-style: italic;
  font-weight: 400;
  letter-spacing: -0.015em;
}

.tag-count {
  margin-top: 0.24rem;
  margin-left: 0.3rem;
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  font-style: normal;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  letter-spacing: 0.04em;
  color: var(--muted);
  transition: color 200ms var(--ease-out);
}

.tag-word-link:hover,
.tag-word-link:focus-visible,
.tag-word-link:hover .tag-count,
.tag-word-link:focus-visible .tag-count {
  color: var(--colored-ink);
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
  .tag-word-link,
  .tag-count {
    transition: none;
  }
}
</style>
