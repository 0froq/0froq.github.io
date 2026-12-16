<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    entry: LayerEntry
    dialog?: boolean
    flip?: boolean
    /** Mouse-following ink. Only the active card should turn this on. */
    spot?: boolean
  }>(),
  {
    flip: true,
    spot: false,
  },
)

const cardRef = useTemplateRef<HTMLElement>('card')
const titleRef = useTemplateRef<HTMLElement>('title')

const route = useRoute()
const { remember } = useIssueArticleReturn()
const flipped = ref(false)

const metaBits = computed(() => {
  const bits: string[] = []
  if (props.entry.created) bits.push(issueDate(props.entry.created))
  const touched = isIssueEvergreen(props.entry) ? issueTouchedDate(props.entry) : ''
  if (touched) bits.push(touched)
  if (props.entry.words) bits.push(`${formatCompact(props.entry.words)} words`)
  return bits
})

const evergreen = computed(() => isIssueEvergreen(props.entry))

const summary = computed(() => props.entry.description?.trim() || props.entry.slip?.trim() || '')

/** A card only turns over when there is something on its back to read. */
const canFlip = computed(() => props.flip && Boolean(summary.value))

const flipHint = computed(() => {
  if (!canFlip.value) return undefined
  return flipped.value ? '点击翻回正面' : '点击翻面看摘要'
})

watch(
  () => props.entry.path,
  () => {
    flipped.value = false
  },
)

watch(canFlip, can => {
  if (!can) flipped.value = false
})

function onCardClick(event: MouseEvent) {
  if (!canFlip.value) return
  if (event.target instanceof Element && event.target.closest('a, button')) return
  flipped.value = !flipped.value
}

/** Enter and space flip the card when the card itself has focus, not its 原文 link. */
function onCardKey(event: KeyboardEvent) {
  if (event.target !== event.currentTarget) return
  if (event.key !== 'Enter' && event.key !== ' ') return
  if (!canFlip.value) return
  event.preventDefault()
  flipped.value = !flipped.value
}
</script>

<template>
  <div
    :id="dialog ? 'issue-peek-float' : undefined"
    class="group/sheet focus-visible:outline focus-visible:outline-1 focus-visible:outline-colored-ink focus-visible:outline-offset-[3px]"
    un-perspective="[72rem]"
    :class="dialog ? 'w-full max-w-96' : 'w-64 max-w-full'"
    :data-dialog="dialog ? '' : undefined"
    un-overflow="visible data-[dialog]:auto"
    :role="dialog ? 'dialog' : 'region'"
    :aria-modal="dialog ? 'true' : undefined"
    :aria-labelledby="dialog ? 'issue-peek-float-title' : undefined"
    :aria-pressed="flipped"
    :data-flippable="canFlip ? '' : undefined"
    :title="flipHint"
    :tabindex="canFlip ? 0 : undefined"
    aria-live="polite"
    un-relative
    un-isolate
    un-mx-auto
    un-min-w-0
    un-shadow-none
    un-cursor="data-[flippable]:pointer"
    ref="card"
    @click="onCardClick"
    @keydown="onCardKey"
  >
    <IssuePeekSpot
      v-if="spot"
      :card="cardRef"
      :title="titleRef"
    />
    <p
      v-if="dialog"
      id="issue-peek-float-title"
      un-m-0
      un-sr-only
    >
      {{ entry.title }}
    </p>

    <div
      class="issue-peek-sizer"
      aria-hidden="true"
      un-w-full
      un-pointer-events-none
    />
    <div
      class="issue-peek-stage"
      un-pointer-events-none
      un-absolute
      un-inset-0
      un-transform-3d
      un-transition-transform
      un-duration-160
      un-ease-paper
    >
      <div
        un-pointer-events-none
        un-relative
        un-h-full
        un-w-full
        un-transform-3d
        un-transition-transform
        un-duration-500
        un-ease-paper
        un-rotate-y="data-[face=back]:180"
        :data-face="flipped ? 'back' : 'front'"
      >
        <div
          class="issue-peek-face pointer-events-none data-[shown]:pointer-events-auto"
          :data-shown="flipped ? undefined : ''"
          un-chrome-blur
          un-pointer-events="none data-[shown]:auto"
          un-z="0 data-[shown]:1"
          un-absolute
          un-inset-0
          un-flex
          un-flex-col
          un-justify-between
          un-gap-4
          un-overflow-hidden
          un-translate-z-px
          un-px-5
          un-py-4
        >
          <span
            class="issue-peek-halo"
            aria-hidden="true"
            un-absolute
            un-inset-0
            un-z-0
            un-border
            un-border-ink
            un-rounded-sm
            un-pointer-events-none
            un-opacity="0 group-hover/sheet:100 group-focus-within/sheet:100"
            un-transition-opacity
            un-duration-200
            un-ease-paper
          />

          <div
            un-relative
            un-z-1
            un-min-h-0
            un-flex-1
            un-flex
            un-flex-col
            un-overflow-hidden
          >
            <div
              ref="title"
              un-relative
              un-w-fit
              un-max-w-full
            >
              <h2
                un-m-0
                un-w-fit
                un-max-w-full
                un-font-serif
                un-font-normal
                class="text-3xl text-ink/60"
                un-leading-tight
                un-line-clamp-3
              >
                {{ entry.title }}
              </h2>
              <span
                class="issue-peek-title-halo text-3xl text-ink"
                aria-hidden="true"
                un-absolute
                un-inset-0
                un-font-serif
                un-font-normal
                un-leading-tight
                un-line-clamp-3
                un-pointer-events-none
                un-opacity="0 group-hover/sheet:100 group-focus-within/sheet:100"
                un-transition-opacity
                un-duration-200
                un-ease-paper
                >{{ entry.title }}</span
              >
            </div>
          </div>

          <div
            un-relative
            un-z-1
            un-flex
            un-flex-col
            un-gap-1
          >
            <p
              v-if="evergreen"
              un-m-0
              un-font-italic
              un-text="base green-600/80 dark:green-300/80"
              un-tracking-wide
            >
              evergreen
            </p>
            <div
              un-flex
              un-min-w-0
              un-items-center
              un-justify-between
              un-gap-3
            >
              <p
                v-if="metaBits.length"
                un-m-0
                un-min-w-0
                un-font-mono
                un-text="xs muted"
                un-tracking-wide
                un-tabular-nums
              >
                <template
                  v-for="(bit, i) in metaBits"
                  :key="bit"
                >
                  <span
                    v-if="i"
                    aria-hidden="true"
                    un-mx-2
                    un-opacity-70
                    >·</span
                  >
                  <span>{{ bit }}</span>
                </template>
              </p>
              <div
                un-ml-auto
                un-flex
                un-shrink-0
                un-items-center
                un-gap-3
              >
                <span
                  v-if="canFlip"
                  class="issue-peek-act"
                  aria-hidden="true"
                  un-font-mono
                  un-text-xs
                  un-tracking-wide
                  >摘要 ↻</span
                >
                <NuxtLink
                  data-issue-peek-cta
                  class="issue-peek-read"
                  un-reach-hit
                  un-shrink-0
                  un-m-0
                  un-font-mono
                  un-text-xs
                  un-tracking-wide
                  aria-label="Open original"
                  :to="entry.path"
                  @click.stop="remember(route.fullPath)"
                >
                  <span
                    class="issue-peek-read__bar"
                    aria-hidden="true"
                  />
                  原文
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>

        <div
          class="issue-peek-face pointer-events-none data-[shown]:pointer-events-auto"
          :data-shown="flipped ? '' : undefined"
          un-chrome-blur
          un-pointer-events="none data-[shown]:auto"
          un-z="0 data-[shown]:1"
          un-absolute
          un-inset-0
          un-flex
          un-flex-col
          un-gap-4
          un-overflow-hidden
          un-rotate-y-180
          un-translate-z-px
          un-px-5
          un-py-4
        >
          <span
            aria-hidden="true"
            un-absolute
            un-right-0
            un-bottom-0
            un-z-0
            un-max-w-full
            un-overflow-hidden
            un-font-serif
            un-italic
            un-font-medium
            class="text-[5.5rem] text-ink/11"
            un-leading-none
            un-tracking-tight
            un-pointer-events-none
            un-select-none
            >froQ</span
          >
          <span
            class="issue-peek-mark-stroke text-[5.5rem]"
            aria-hidden="true"
            un-absolute
            un-inset-0
            un-z-0
            un-flex
            un-items-end
            un-justify-end
            un-overflow-hidden
            un-font-serif
            un-italic
            un-font-medium
            un-text-transparent
            un-leading-none
            un-tracking-tight
            un-pointer-events-none
            un-select-none
            un-opacity="0 group-hover/sheet:60 group-focus-within/sheet:60"
            un-transition-opacity
            un-duration-200
            un-ease-paper
            >froQ</span
          >
          <span
            class="issue-peek-halo"
            aria-hidden="true"
            un-absolute
            un-inset-0
            un-z-0
            un-border
            un-border-ink
            un-rounded-sm
            un-pointer-events-none
            un-opacity="0 group-hover/sheet:100 group-focus-within/sheet:100"
            un-transition-opacity
            un-duration-200
            un-ease-paper
          />

          <span
            class="issue-peek-rules"
            aria-hidden="true"
          />

          <p
            un-relative
            un-z-1
            un-m-0
            un-min-h-0
            un-self-start
            un-overflow-auto
            un-font-serif
            class="issue-peek-summary"
            un-text="sm ink"
          >
            {{ summary || 'No summary.' }}
          </p>

          <span
            v-if="canFlip"
            class="issue-peek-act"
            aria-hidden="true"
            un-relative
            un-z-1
            un-mt-auto
            un-self-end
            un-font-mono
            un-text-xs
            un-tracking-wide
            >正面 ↺</span
          >
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.issue-peek-sizer {
  padding-top: 56.25%;
}

.issue-peek-read {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  color: var(--ink);
  line-height: 1;
  text-decoration: none;
  transition:
    color 200ms var(--ease-out),
    transform 160ms var(--ease-out);
}

.issue-peek-read__bar {
  width: 1px;
  height: 0.65em;
  background: var(--colored-ink);
  transition: height 200ms var(--ease-out);
}

.issue-peek-read:hover,
.issue-peek-read:focus-visible {
  color: var(--colored-ink);
}

.issue-peek-read:hover .issue-peek-read__bar,
.issue-peek-read:focus-visible .issue-peek-read__bar {
  height: 1em;
}

.issue-peek-read:active {
  transform: translateY(1px);
}

.issue-peek-face {
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

/* Parent `pointer-events: none` does not disable button/link descendants. */
.issue-peek-face:not([data-shown]),
.issue-peek-face:not([data-shown]) :deep(*) {
  pointer-events: none;
}

/* An index card: square-ish stock with a hairline edge and a second, darker edge underneath, so
   a stack of sheets in the fan reads as thick paper rather than flat rectangles. */
.issue-peek-face {
  --pitch: 1.25rem;
  border-radius: 3px;
  box-shadow:
    inset 0 0 0 1px var(--line),
    0 1.5px 0 color-mix(in srgb, var(--ink) 16%, var(--paper)),
    0 4px 10px -8px color-mix(in srgb, var(--ink) 40%, transparent);
}

/* The back is the writing side: ruled lines, one per line box of the summary. */
.issue-peek-rules {
  position: absolute;
  left: 0;
  right: 0;
  top: 1rem;
  bottom: 1rem;
  background: repeating-linear-gradient(
    to bottom,
    transparent 0,
    transparent calc(var(--pitch) - 1px),
    color-mix(in srgb, var(--line) 60%, transparent) calc(var(--pitch) - 1px),
    color-mix(in srgb, var(--line) 60%, transparent) var(--pitch)
  );
  pointer-events: none;
}

.issue-peek-summary {
  line-height: var(--pitch);
}

/* The turn cue: the action is a word in the footer row, next to 原文, in the same mono. */
.issue-peek-act {
  color: var(--muted);
  white-space: nowrap;
  transition: color 200ms var(--ease-out);
}

.group\/sheet:hover .issue-peek-act,
.group\/sheet:focus-visible .issue-peek-act {
  color: var(--ink);
}

.issue-peek-mark-stroke,
.issue-peek-halo,
.issue-peek-title-halo {
  transition: opacity 200ms var(--ease-out);
}

.issue-peek-mark-stroke,
.issue-peek-halo {
  mask-image: radial-gradient(
    8rem at var(--ink-x, 0px) var(--ink-y, 0px),
    #000 18%,
    transparent 72%
  );
  -webkit-mask-image: radial-gradient(
    8rem at var(--ink-x, 0px) var(--ink-y, 0px),
    #000 18%,
    transparent 72%
  );
}

.issue-peek-title-halo {
  mask-image: radial-gradient(
    8rem at var(--halo-x, 0px) var(--halo-y, 0px),
    #000 18%,
    transparent 72%
  );
  -webkit-mask-image: radial-gradient(
    8rem at var(--halo-x, 0px) var(--halo-y, 0px),
    #000 18%,
    transparent 72%
  );
}

.issue-peek-mark-stroke {
  -webkit-text-stroke: 1.2px var(--ink);
}

@media (prefers-reduced-motion: reduce) {
  .issue-peek-mark-stroke,
  .issue-peek-halo,
  .issue-peek-title-halo {
    mask-image: none;
    -webkit-mask-image: none;
  }
}
</style>
