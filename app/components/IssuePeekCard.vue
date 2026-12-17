<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    entry: LayerEntry
    dialog?: boolean
    /** Mouse-following ink. Only the active card should turn this on. */
    spot?: boolean
  }>(),
  {
    spot: false,
  },
)

const cardRef = useTemplateRef<HTMLElement>('card')
const titleRef = useTemplateRef<HTMLElement>('title')

const route = useRoute()
const { remember } = useIssueArticleReturn()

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

/** A long title wraps to two lines, so it is set smaller and the summary below it keeps room. */
const compactTitle = computed(() => !titleFitsOneLine(props.entry.title, props.dialog))
</script>

<template>
  <div
    :id="dialog ? 'issue-peek-float' : undefined"
    class="group/sheet"
    :class="dialog ? 'w-full max-w-96' : 'w-64 max-w-full'"
    :data-dialog="dialog ? '' : undefined"
    un-overflow="visible data-[dialog]:auto"
    :role="dialog ? 'dialog' : 'region'"
    :aria-modal="dialog ? 'true' : undefined"
    :aria-labelledby="dialog ? 'issue-peek-float-title' : undefined"
    aria-live="polite"
    un-relative
    un-isolate
    un-mx-auto
    un-min-w-0
    un-shadow-none
    ref="card"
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
      un-transition-transform
      un-duration-160
      un-ease-paper
    >
      <div
        class="issue-peek-face"
        un-chrome-blur
        un-pointer-events-auto
        un-absolute
        un-inset-0
        un-flex
        un-flex-col
        un-justify-between
        un-gap-3
        un-overflow-hidden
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
          un-gap-1.5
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
              class="issue-peek-heading text-ink/90"
              :class="compactTitle ? 'text-2xl' : 'text-3xl'"
              un-leading-tight
              un-line-clamp-2
            >
              {{ entry.title }}
            </h2>
            <span
              class="issue-peek-heading issue-peek-title-halo text-ink"
              :class="compactTitle ? 'text-2xl' : 'text-3xl'"
              aria-hidden="true"
              un-absolute
              un-inset-0
              un-font-serif
              un-font-normal
              un-leading-tight
              un-line-clamp-2
              un-pointer-events-none
              un-opacity="0 group-hover/sheet:100 group-focus-within/sheet:100"
              un-transition-opacity
              un-duration-200
              un-ease-paper
              >{{ entry.title }}</span
            >
          </div>

          <p
            v-if="summary"
            class="issue-peek-summary"
            un-m-0
            un-min-h-0
            un-font-serif
            un-text="sm ink/70"
            un-leading-snug
          >
            {{ summary }}
          </p>
        </div>

        <div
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
            <NuxtLink
              data-issue-peek-cta
              class="issue-peek-read"
              draggable="false"
              :aria-label="`打开原文：${entry.title}`"
              :to="entry.path"
              @click.stop="remember(route.fullPath)"
            />
          </div>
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
  display: block;
  text-decoration: none;
  -webkit-user-drag: none;
}

/* The whole card is the link: the empty anchor's ::after covers the face (its containing
   block), so a click anywhere, a right-click to open in a new tab, or the hover cursor all
   land on one anchor. No transform on this anchor, even on :active: a transformed element
   becomes the containing block for its absolute children, which would shrink the stretch to
   the anchor's empty box on press. */
.issue-peek-read::after {
  content: '';
  position: absolute;
  inset: 0;
}

/* The face is the link's visible outline, so keyboard focus rings the whole card. */
.issue-peek-face:has(.issue-peek-read:focus-visible) {
  outline: 1px solid var(--colored-ink);
  outline-offset: 3px;
}

/* An index card: square-ish stock with a hairline edge and a second, darker edge underneath, so
   a stack of sheets in the fan reads as thick paper rather than flat rectangles. */
.issue-peek-face {
  border-radius: 3px;
  box-shadow:
    inset 0 0 0 1px var(--line),
    0 1.5px 0 color-mix(in srgb, var(--ink) 16%, var(--paper)),
    0 4px 10px -8px color-mix(in srgb, var(--ink) 40%, transparent);
  transition:
    transform 200ms var(--ease-out),
    box-shadow 200ms var(--ease-out);
}

/* Whole-card hover: the sheet is picked up off the stack, inked at the edge, then settles with
   a small wobble. Hover is read from the untransformed root, so a lift or wobble near the card
   edge never moves the card out from under the pointer. */
.group\/sheet:hover .issue-peek-face,
.issue-peek-face:has(.issue-peek-read:focus-visible) {
  transform: translateY(-3px);
  box-shadow:
    inset 0 0 0 1px var(--ink),
    0 3px 0 color-mix(in srgb, var(--ink) 22%, var(--paper)),
    0 10px 18px -10px color-mix(in srgb, var(--ink) 42%, transparent);
}

.group\/sheet:hover .issue-peek-face {
  animation: issue-peek-pick 560ms ease-in-out;
}

@keyframes issue-peek-pick {
  0% {
    transform: translateY(0) rotate(0deg);
  }
  32% {
    transform: translateY(-4.4px) rotate(-0.75deg);
  }
  58% {
    transform: translateY(-2.4px) rotate(0.45deg);
  }
  78% {
    transform: translateY(-3.4px) rotate(-0.22deg);
  }
  92% {
    transform: translateY(-2.85px) rotate(0.08deg);
  }
  100% {
    transform: translateY(-3px) rotate(0deg);
  }
}

/* The summary takes whatever height the title leaves and is cut at a whole line. */
.issue-peek-summary {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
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

  .issue-peek-face {
    transition: none;
  }

  .group\/sheet:hover .issue-peek-face {
    animation: none;
  }
}
</style>
