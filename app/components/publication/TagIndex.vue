<script setup lang="ts">
import { TAG_CLOUD_CANVAS } from '~/utils/tagCloud'
import { inkGlyphPath } from '~/utils/inkDraw'

const props = defineProps<{
  items: LayerEntry[]
}>()

const summaries = computed(() => buildTagSummaries(props.items))
const taggedCount = computed(() => props.items.filter(item => item.tags?.length).length)
const placements = computed(() => layoutTagCloud(summaries.value))
const hashPath = inkGlyphPath('tags.index', 'hash')

function cloudStyle(item: { x: number; y: number; fontSize: number }) {
  return {
    left: `${(((item.x + TAG_CLOUD_CANVAS / 2) / TAG_CLOUD_CANVAS) * 100).toFixed(3)}%`,
    top: `${(((item.y + TAG_CLOUD_CANVAS / 2) / TAG_CLOUD_CANVAS) * 100).toFixed(3)}%`,
    fontSize: `${(item.fontSize * 0.125).toFixed(3)}cqw`,
  }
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

      <ul class="tag-cloud">
        <li
          v-for="item in placements"
          :key="item.tag"
          class="tag-cloud-item"
          :style="cloudStyle(item)"
        >
          <NuxtLink
            :to="tagPath(item.tag)"
            class="tag-word-link"
          >
            <span class="tag-word">{{ item.tag }}</span>
            <span class="tag-count">{{ item.count }}</span>
          </NuxtLink>
        </li>
      </ul>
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
  position: relative;
  width: min(100%, 35rem, calc(100dvh - 18rem));
  aspect-ratio: 1;
  margin: 1.75rem auto 0;
  padding: 0;
  list-style: none;
  container-type: inline-size;
}

.tag-cloud-item {
  position: absolute;
  margin: 0;
  transform: translate(-50%, -50%);
  white-space: nowrap;
}

.tag-word-link {
  display: inline-flex;
  align-items: flex-start;
  line-height: 0.88;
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
  margin-left: 0.25rem;
  font-family: var(--font-mono);
  font-size: clamp(9.5px, 2.05cqw, 11px);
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
