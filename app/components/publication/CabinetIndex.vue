<script setup lang="ts">
withDefaults(
  defineProps<{
    items: LayerEntry[]
    skeleton?: boolean
  }>(),
  {
    skeleton: false,
  },
)

const cabinetSketchSlips = [
  { title: '62%', lines: ['94%', '88%', '56%'] },
  { title: '54%', lines: ['90%', '72%'] },
  { title: '70%', lines: ['92%'] },
  { title: '48%', lines: ['88%', '80%'] },
  { title: '64%', lines: [] },
  { title: '52%', lines: ['86%', '74%'] },
  { title: '66%', lines: ['94%'] },
]

function cabinetTouched(item: LayerEntry) {
  return isIssueEvergreen(item) ? issueTouchedDate(item) : ''
}
</script>

<template>
  <PublicationHubShell
    class="cabinet-index"
    title="Cabinet"
  >
    <p
      v-if="!skeleton && !items.length"
      un-m-0
      un-font-serif
      un-text="muted"
      un-italic
    >
      Nothing visible here yet.
    </p>

    <ol
      v-else
      class="cb-cols"
      un-m-0
      un-p-0
      un-list-none
      un-w-full
      un-md:columns-3
      un-gap-x-4
    >
      <template v-if="skeleton">
        <li
          v-for="(slip, i) in cabinetSketchSlips"
          :key="i"
          class="break-inside-avoid"
          un-mb-4
        >
          <div
            class="cb-slip grid gap-2.5 rounded-[2px_3px_3px_2px] border border-line/75 bg-[color-mix(in_srgb,var(--paper)_94%,var(--ink))] shadow-[0_6px_18px_-14px_var(--float-shadow)]"
          >
            <span
              un-flex
              un-font-mono
              un-text-xs
              un-tracking-[0.1em]
              un-uppercase
              un-tabular-nums
              un-text-muted
            >
              <SkeletonText class="w-[4.6rem]" />
            </span>
            <span
              un-min-w-0
              un-font-serif
              un-text="[1.35rem] strong"
              un-leading="[1.25]"
            >
              <SkeletonText :style="{ width: slip.title }" />
            </span>
            <p
              v-if="slip.lines.length"
              class="m-0 font-serif text-[0.95rem] leading-[1.6] text-muted"
            >
              <SkeletonText
                v-for="(width, j) in slip.lines"
                :key="j"
                :style="{ width }"
              />
            </p>
          </div>
        </li>
      </template>
      <li
        v-for="(item, index) in items"
        v-else
        :key="item.path"
        :data-kind="item.kind"
        class="break-inside-avoid"
        un-mb-4
        data-enter
        :style="{ '--i': index }"
      >
        <PublicationEntryLink
          :entry="item"
          arrow="title"
          class="cb-slip grid gap-2.5 rounded-[2px_3px_3px_2px] border border-line/75 bg-[color-mix(in_srgb,var(--paper)_94%,var(--ink))] text-inherit no-underline shadow-[0_6px_18px_-14px_var(--float-shadow)] transition duration-[220ms] ease-paper motion-reduce:transition-none group/slip"
          data-ink-frame
          direct
        >
          <span
            un-flex
            un-min-w-0
            un-flex-wrap
            un-items-baseline
            un-gap-x-2
            un-font-mono
            un-text-xs
            un-tracking-[0.1em]
            un-tabular-nums
            un-text-muted
          >
            <time
              v-if="item.created"
              un-uppercase
              :datetime="item.created"
              >{{ issueDate(item.created) }}</time
            >
            <time
              v-if="cabinetTouched(item)"
              un-uppercase
              :datetime="item.last_modified"
              >{{ cabinetTouched(item) }}</time
            >
            <template v-if="isIssueEvergreen(item)">
              <span
                aria-hidden="true"
                un-opacity-60
                >·</span
              >
              <span
                un-shrink-0
                un-font-serif
                un-italic
                un-text="base green-600/80 dark:green-300/80"
                un-tracking-wide
                un-leading-none
                >evergreen</span
              >
            </template>
          </span>
          <span
            un-min-w-0
            un-font-serif
            un-text="
              [1.35rem] strong group-data-[void]/slip:text-muted/50
            "
            un-leading="[1.25]"
            >{{ item.title }}</span
          >
          <p
            v-if="item.slip"
            class="m-0 font-serif text-[0.95rem] leading-[1.6] text-muted whitespace-pre-line group-data-[void]/slip:text-muted/40"
            un-line-clamp-5
          >
            {{ item.slip }}
          </p>
        </PublicationEntryLink>
      </li>
    </ol>
  </PublicationHubShell>
</template>

<style scoped>
/* The cabinet links open straight away (no peek rail), so the list takes the full
   hub width the masonry needs instead of the default list reading measure. */
.cabinet-index :deep(.hub-shell__axis) {
  max-width: 62rem;
}

.cabinet-index :deep(.hub-shell__rail) {
  display: none;
}

/* EntryLink brings row paddings for the arrow gutter; a slip is its own sheet. */
.cb-slip {
  padding: 1.05rem 1.15rem 1.15rem;
  transform: rotate(var(--cb-tilt, 0deg));
}

.cb-slip::before {
  content: '';
  position: absolute;
  left: -1px;
  top: -1px;
  bottom: -1px;
  width: 2px;
  background: var(--colored-ink);
  transform: scaleY(0);
  transform-origin: top;
  transition: transform 260ms var(--ease-out);
}

.cb-slip:hover::before,
.cb-slip:focus-visible::before {
  transform: scaleY(1);
}

@media (prefers-reduced-motion: reduce) {
  .cb-slip::before {
    transition: none;
  }
}

.cb-cols > li:nth-child(3n + 1) {
  --cb-tilt: -0.4deg;
}

.cb-cols > li:nth-child(3n + 2) {
  --cb-tilt: 0.3deg;
}

.cb-cols > li[data-kind='evergreen'] .cb-slip {
  border-left: 2px solid var(--colored-ink);
}

/* The evergreen slip keeps its permanent edge; no second hover edge beside it. */
.cb-cols > li[data-kind='evergreen'] .cb-slip::before {
  display: none;
}

a.cb-slip:hover,
a.cb-slip:focus-visible {
  border-color: var(--muted);
  box-shadow: 0 10px 22px -12px var(--float-shadow);
  transform: translateY(-3px) rotate(0deg);
  will-change: transform;
}
</style>
