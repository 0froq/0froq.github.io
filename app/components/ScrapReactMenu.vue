<script setup lang="ts">
import { computed } from 'vue'
import type { ScrapReactionState } from '../utils/scraps'
import { SCRAP_REACTION_EMOJIS, SCRAP_REACTION_ICONS, SCRAP_REACTION_LABELS } from '../utils/scraps'
import InkDots from './ink/InkDots.vue'

const props = defineProps<{
  scrapId: string
  reactions?: ScrapReactionState
}>()

const emit = defineEmits<{
  react: [emoji: string]
}>()

const counts = computed(() => props.reactions?.counts ?? {})
const mine = computed(() => props.reactions?.mine ?? null)

const items = computed(() =>
  SCRAP_REACTION_EMOJIS.map(emoji => ({
    emoji,
    icon: SCRAP_REACTION_ICONS[emoji] ?? '',
    label: SCRAP_REACTION_LABELS[emoji] ?? emoji,
    count: counts.value[emoji] ?? 0,
  })),
)
</script>

<template>
  <div
    class="scrap-react-menu"
    role="menu"
    :aria-label="`React to ${scrapId}`"
  >
    <header
      class="scrap-react-menu-head"
      role="presentation"
      un-px-1
      un-pb-1.5
      un-mb-1
    >
      <span
        un-block
        un-font-mono
        un-text="[0.62rem] muted"
        un-tracking-[0.12em]
        un-leading-none
        un-uppercase
        >React</span
      >
    </header>

    <button
      v-for="item in items"
      :key="item.emoji"
      type="button"
      role="menuitemradio"
      class="scrap-react-menu-item"
      :aria-checked="mine === item.emoji"
      :aria-label="item.label"
      :data-on="mine === item.emoji ? '' : undefined"
      @click.stop="emit('react', item.emoji)"
    >
      <span
        :class="item.icon"
        un-block
        un-h="[1.35em]"
        un-w="[1.35em]"
        un-shrink-0
        aria-hidden="true"
      />
      <span class="scrap-react-menu-label">{{ item.label }}</span>
      <span
        v-if="item.count"
        class="scrap-react-menu-count"
        >{{ item.count }}</span
      >
      <span
        v-if="mine === item.emoji"
        class="scrap-react-menu-mark"
        aria-hidden="true"
      >
        <InkDots
          :seed="`react:${scrapId}:${item.emoji}`"
          :count="1"
        />
      </span>
    </button>
  </div>
</template>

<style scoped>
.scrap-react-menu {
  --uno: 'w-fit min-w-44 max-w-56 box-border select-none';
  --uno: 'border border-line/80 rounded-[2px_3px_3px_2px] bg-sticky-note';
  --uno: 'px-1.5 pt-1.5 pb-1.5';

  color: var(--ink);
  box-shadow:
    0 18px 30px -18px var(--float-shadow),
    0 1px 0 color-mix(in srgb, var(--ink) 6%, transparent);
}

.scrap-react-menu-head {
  border-bottom: 1px solid color-mix(in srgb, var(--line) 60%, transparent);
}

.scrap-react-menu-item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 0.6rem;
  margin: 0;
  padding: 0.34rem 0.5rem;
  border: 0;
  border-radius: 2px;
  background: transparent;
  color: var(--ink);
  font-family: var(--font-serif);
  font-size: 1rem;
  line-height: 1.3;
  text-align: left;
  cursor: pointer;
  transition:
    background-color 140ms var(--ease-out),
    color 140ms var(--ease-out);
}

.scrap-react-menu-item:hover,
.scrap-react-menu-item:focus-visible {
  background: color-mix(in srgb, var(--colored-ink) 9%, transparent);
  color: var(--colored-ink);
}

.scrap-react-menu-item[data-on] {
  color: var(--colored-ink);
}

.scrap-react-menu-label {
  flex: 1 1 auto;
  min-width: 0;
}

.scrap-react-menu-count {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
}

.scrap-react-menu-item:hover .scrap-react-menu-count,
.scrap-react-menu-item:focus-visible .scrap-react-menu-count,
.scrap-react-menu-item[data-on] .scrap-react-menu-count {
  color: var(--colored-ink);
}

.scrap-react-menu-mark {
  display: inline-flex;
  flex-shrink: 0;
  font-size: 0.9rem;
  color: var(--colored-ink);
}

@media (prefers-reduced-motion: reduce) {
  .scrap-react-menu-item {
    transition: none;
  }
}
</style>
