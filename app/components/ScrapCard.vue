<script setup lang="ts">
import type { ScrapReactionState } from '../utils/scraps'
import type { ScrapNote } from '../utils/scrapsModel'
import ScrapReactInline from './ScrapReactInline.vue'
import ScrapText from './ScrapText.vue'

const props = withDefaults(
  defineProps<{
    note: ScrapNote
    reactions?: ScrapReactionState
    placed?: boolean
    threaded?: boolean
    dimmed?: boolean
    active?: boolean
    draggable?: boolean
    dragging?: boolean
  }>(),
  {
    placed: false,
    threaded: false,
    dimmed: false,
    active: false,
    draggable: false,
    dragging: false,
  },
)

const emit = defineEmits<{
  hover: [active: boolean]
  toggle: []
  react: [emoji: string]
  menu: [event: MouseEvent]
}>()

const hasReactions = computed(() => {
  const counts = props.reactions?.counts
  return Boolean(counts && Object.values(counts).some(count => count > 0))
})

function onPointerEnter(event: PointerEvent) {
  if (event.pointerType === 'touch') return
  emit('hover', true)
}

function onPointerLeave(event: PointerEvent) {
  if (event.pointerType === 'touch') return
  emit('hover', false)
}

function onFocusIn() {
  emit('hover', true)
}

function onFocusOut(event: FocusEvent) {
  const current = event.currentTarget
  const next = event.relatedTarget
  if (current instanceof HTMLElement && next instanceof Node && current.contains(next)) return
  emit('hover', false)
}

function onClick(event: MouseEvent) {
  const target = event.target
  if (target instanceof Element && target.closest('a, button')) return
  emit('toggle')
}
</script>

<template>
  <article
    class="scrap-card"
    :class="{ 'is-dimmed': dimmed, 'is-active': active, 'is-dragging': dragging }"
    :data-scrap-card="note.id"
    :data-placed="placed ? '' : undefined"
    :data-threaded="threaded ? '' : undefined"
    :data-draggable="draggable ? '' : undefined"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
    @click="onClick"
    @contextmenu.prevent="emit('menu', $event)"
  >
    <span
      class="scrap-card-bead"
      aria-hidden="true"
    />
    <p
      un-m-0
      un-font-serif
      un-text="[1.07rem] ink"
      un-leading-[1.45]
      un-text-pretty
    >
      <ScrapText :source="note.content" />
    </p>
    <p
      v-if="note.detail"
      un-m-0
      un-mt-2
      un-text="[0.9rem] muted"
      un-leading-[1.55]
      un-text-pretty
    >
      <ScrapText :source="note.detail" />
    </p>
    <footer
      v-if="hasReactions"
      un-mt-3
      un-flex
      un-min-h-4
      un-items-center
      un-justify-end
    >
      <ScrapReactInline
        :scrap-id="note.id"
        :reactions="reactions"
        :picker="false"
        @react="emit('react', $event)"
      />
    </footer>
  </article>
</template>

<style scoped>
.scrap-card {
  --pivot-x: 50%;

  --uno: 'relative m-0 box-border flex flex-col';
  --uno: 'border border-line/80 rounded-[2px_3px_3px_2px] bg-sticky-note';
  --uno: 'px-4 pt-4 pb-3';

  width: min(var(--w, 232px), 100%);
  color: var(--ink);
  box-shadow: 0 10px 22px -18px var(--float-shadow);
  transform: translate(var(--tx, 0px), var(--ty, 0px)) rotate(var(--r, 0rad));
  transform-origin: var(--pivot-x) 0;
  transition:
    opacity 220ms var(--ease-out),
    border-color 180ms var(--ease-out),
    box-shadow 220ms var(--ease-out);
}

.scrap-card[data-placed] {
  position: absolute;
  top: var(--y, 0px);
  left: var(--x, 0px);
  z-index: 1;
  width: var(--w, 232px);
}

.scrap-card[data-placed].is-active {
  z-index: 2;
}

.scrap-card[data-draggable] {
  cursor: grab;
  touch-action: pan-y;
}

.scrap-card[data-placed].is-dragging {
  z-index: 4;
  cursor: grabbing;
  transition: none;
  border-color: color-mix(in srgb, var(--colored-ink) 45%, var(--line));
  box-shadow: 0 24px 34px -20px var(--float-shadow);
}

.scrap-card-bead {
  position: absolute;
  top: 0;
  left: var(--pivot-x);
  width: 0.74rem;
  height: 0.74rem;
  margin-top: -0.37rem;
  margin-left: -0.37rem;
  border-radius: 999px;
  background: var(--paper);
  box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ink) 38%, transparent);
  transition: box-shadow 180ms var(--ease-out);
}

.scrap-card[data-threaded] .scrap-card-bead {
  box-shadow: inset 0 0 0 1.6px var(--thread-color, var(--colored-ink));
}

.scrap-card.is-dimmed {
  opacity: 0.3;
}

.scrap-card.is-active {
  border-color: color-mix(in srgb, var(--colored-ink) 55%, var(--line));
  box-shadow: 0 18px 30px -20px var(--float-shadow);
}

.scrap-card.is-active .scrap-card-bead {
  box-shadow:
    inset 0 0 0 1.6px var(--thread-color, var(--colored-ink)),
    0 0 0 4px color-mix(in srgb, var(--thread-color, var(--colored-ink)) 18%, transparent);
}

@media (prefers-reduced-motion: reduce) {
  .scrap-card,
  .scrap-card-bead {
    transition: none;
  }
}
</style>
