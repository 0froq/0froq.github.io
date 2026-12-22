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

const cabinetSketchRows = [
  ['42%', '88%', '64%'],
  ['54%', '82%', '58%'],
  ['38%', '90%', '70%'],
  ['48%', '76%', '52%'],
  ['44%', '84%', '60%'],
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
      un-m-0
      un-p-0
      un-list-none
      un-flex
      un-w-full
      un-flex-col
      un-gap-9
    >
      <template v-if="skeleton">
        <li
          v-for="(row, i) in cabinetSketchRows"
          :key="i"
        >
          <div
            class="group/row ink-host"
            un-relative
            un-p-block-2
            un-pl-12
            un-pr-4
            un-flex
            un-flex-col
            un-text-inherit
            un-decoration-none
            un-gap-2.5
          >
            <span
              un-flex
              un-min-w-0
              un-flex-wrap
              un-items-baseline
              un-gap-x-4
              un-gap-y-1
            >
              <span
                class="text-xl text-ink/90 leading-snug tracking-tight min-w-0 md:text-2xl"
                un-font-serif
                :style="{ width: row[0] }"
              >
                <SkeletonText />
              </span>
              <span class="text-xs text-muted tracking-wide shrink-0 tabular-nums font-mono">
                <SkeletonText class="w-[4.5rem]" />
              </span>
            </span>
            <span
              aria-hidden="true"
              class="bg-ink/25 h-px w-10 block"
            />
            <p
              class="text-[0.95rem] text-muted leading-relaxed m-0 max-w-[36em] font-serif whitespace-pre-line md:text-base"
            >
              <SkeletonText :style="{ width: row[1] }" />
              <SkeletonText :style="{ width: row[2] }" />
            </p>
          </div>
        </li>
      </template>
      <li
        v-for="item in items"
        v-else
        :key="item.path"
        :data-kind="item.kind"
      >
        <PublicationEntryLink
          v-slot="{ shown }"
          :entry="item"
          arrow="title"
          class="group/row ink-host"
          data-ink-frame
          un-flex
          un-flex-col
          un-text-inherit
          un-decoration-none
          un-gap-2.5
          direct
        >
          <span
            un-flex
            un-min-w-0
            un-flex-wrap
            un-items-baseline
            un-gap-x-4
            un-gap-y-1
          >
            <span
              class="text-xl text-ink/90 leading-snug tracking-tight min-w-0 md:text-2xl group-data-[rest]/row:text-ink group-data-[void]/row:text-muted/50 group-focus-visible/row:text-ink group-hover/row:text-ink"
              un-font-serif
              :data-ink="shown ? 'mark' : undefined"
              :data-hover-ink="shown ? undefined : 'mark'"
              >{{ item.title }}</span
            >
            <span
              v-if="isIssueEvergreen(item)"
              un-shrink-0
              un-font-serif
              un-italic
              un-text="base green-600/80 dark:green-300/80"
              un-tracking-wide
              un-leading-none
              >evergreen</span
            >
            <time
              v-if="item.created"
              class="text-xs text-muted tracking-wide shrink-0 tabular-nums font-mono group-data-[rest]/row:text-ink group-focus-visible/row:text-ink group-hover/row:text-ink"
              :datetime="item.created"
              >{{ issueDate(item.created) }}</time
            >
            <time
              v-if="cabinetTouched(item)"
              class="text-xs text-muted tracking-wide shrink-0 tabular-nums font-mono group-data-[rest]/row:text-ink group-focus-visible/row:text-ink group-hover/row:text-ink"
              :datetime="item.last_modified"
              >{{ cabinetTouched(item) }}</time
            >
          </span>
          <span
            aria-hidden="true"
            class="bg-ink/25 h-px w-10 block group-data-[pin]/row:bg-colored-ink group-data-[rest]/row:bg-ink/55"
          />
          <p
            v-if="item.slip"
            class="text-[0.95rem] text-muted leading-relaxed m-0 max-w-[36em] font-serif whitespace-pre-line md:text-base group-data-[rest]/row:text-ink/80 group-data-[void]/row:text-muted/40 group-hover/row:text-ink/80"
            un-line-clamp-2
          >
            {{ item.slip }}
          </p>
        </PublicationEntryLink>
      </li>
    </ol>
  </PublicationHubShell>
</template>

<style scoped>
.cabinet-index {
  min-height: 0;
}
</style>
