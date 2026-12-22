<script setup lang="ts">
import { TAG_CLOUD_CANVAS, tagCloudMotion } from '~/utils/tagCloud'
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

const skeletonBlobs = [
  [50, 48, 18, 8],
  [36, 30, 14, 7],
  [64, 29, 15, 7],
  [24, 46, 12, 6],
  [76, 47, 11, 6],
  [37, 64, 16, 7],
  [62, 66, 14, 6],
  [49, 19, 10, 5],
  [50, 79, 17, 6],
  [21, 62, 9, 5],
  [79, 63, 10, 5],
  [16, 36, 8, 5],
  [84, 35, 8, 5],
  [30, 18, 8, 4],
  [70, 17, 9, 4],
  [29, 83, 8, 4],
  [69, 84, 10, 4],
  [12, 50, 7, 4],
  [88, 52, 7, 4],
]

const summaries = computed(() => buildTagSummaries(props.items))
const taggedCount = computed(() => props.items.filter(item => item.tags?.length).length)
const placements = computed(() => layoutTagCloud(summaries.value))
const hashPath = inkGlyphPath('tags.index', 'hash')

function cloudStyle(item: { tag: string; x: number; y: number; fontSize: number }, index: number) {
  const motion = tagCloudMotion(item.tag)
  return {
    'left': `${(((item.x + TAG_CLOUD_CANVAS / 2) / TAG_CLOUD_CANVAS) * 100).toFixed(3)}%`,
    'top': `${(((item.y + TAG_CLOUD_CANVAS / 2) / TAG_CLOUD_CANVAS) * 100).toFixed(3)}%`,
    'fontSize': `${(item.fontSize * 0.125).toFixed(3)}cqw`,
    '--drift-x': `${motion.x.toFixed(2)}cqw`,
    '--drift-y': `${motion.y.toFixed(2)}cqw`,
    '--drift-r': `${motion.rotate.toFixed(2)}deg`,
    '--drift-duration': `${motion.duration.toFixed(1)}s`,
    '--drift-delay': `${motion.delay.toFixed(1)}s`,
    '--enter-delay': `${index * 24}ms`,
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
            <SkeletonText
              v-if="skeleton"
              class="w-[3.4rem]"
            />
            <template v-else>tags</template>
          </h1>
        </div>
        <p class="m-0 mb-1 font-mono text-xs tracking-[0.04em] text-muted tabular-nums">
          <SkeletonText
            v-if="skeleton"
            class="w-[9.5rem]"
          />
          <template v-else>{{ summaries.length }} tags · {{ taggedCount }} entries</template>
        </p>
      </header>

      <ul
        v-if="skeleton"
        class="tag-cloud"
      >
        <li
          v-for="(blob, i) in skeletonBlobs"
          :key="i"
          class="tag-cloud-item"
          :style="{ left: `${blob[0]}%`, top: `${blob[1]}%` }"
        >
          <SkeletonBar
            :width="`${blob[2]!}cqw`"
            :height="`${blob[3]! * 0.55}cqw`"
          />
        </li>
      </ul>
      <ul
        v-else
        class="tag-cloud"
      >
        <li
          v-for="(item, index) in placements"
          :key="item.tag"
          class="tag-cloud-item"
          :style="cloudStyle(item, index)"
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
  animation: tag-cloud-enter 620ms var(--ease-out) both;
  animation-delay: var(--enter-delay, 0ms);
}

.tag-word-link {
  display: inline-flex;
  align-items: flex-start;
  line-height: 0.88;
  color: color-mix(in srgb, var(--ink) 86%, transparent);
  text-decoration: none;
  animation: tag-cloud-drift var(--drift-duration, 9s) ease-in-out var(--drift-delay, 0s) infinite
    alternate;
  transition:
    color 200ms var(--ease-out),
    scale 220ms var(--ease-out);
  will-change: transform;
}

.tag-word-link:hover,
.tag-word-link:focus-visible {
  animation-play-state: paused;
  scale: 1.03;
}

@keyframes tag-cloud-enter {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.86);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes tag-cloud-drift {
  from {
    transform: translate3d(calc(var(--drift-x) * -1), calc(var(--drift-y) * -1), 0)
      rotate(calc(var(--drift-r) * -1));
  }
  to {
    transform: translate3d(var(--drift-x), var(--drift-y), 0) rotate(var(--drift-r));
  }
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
  .tag-cloud-item,
  .tag-word-link {
    animation: none;
    transition: none;
  }
}
</style>
