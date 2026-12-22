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

const essayWidths = ['58%', '74%', '66%', '52%', '79%', '61%', '48%', '70%', '56%', '64%', '54%']
</script>

<template>
  <PublicationHubShell
    class="essays-index"
    title="Essays"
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
      un-w-full
    >
      <template v-if="skeleton">
        <li
          v-for="(width, i) in essayWidths"
          :key="i"
        >
          <div
            class="group/row ink-host"
            un-relative
            un-p-block-2
            un-pl-12
            un-pr-4
            un-grid
            un-grid-cols="[minmax(0,1fr)_auto]"
            un-gap-x-8
            un-gap-y-2
            un-items-baseline
            un-py-0
            un-text-inherit
            un-decoration-none
          >
            <span
              un-min-w-0
              un-font-serif
              un-leading="[1.12]"
              un-tracking-tight
              un-text="xl md:2xl"
            >
              <SkeletonText :style="{ width }" />
            </span>
            <span
              un-shrink-0
              un-font-mono
              un-text="xs muted"
              un-tracking-wide
              un-tabular-nums
            >
              <SkeletonText class="w-[4.5rem]" />
            </span>
          </div>
        </li>
      </template>
      <li
        v-for="item in items"
        v-else
        :key="item.path"
      >
        <PublicationEntryLink
          v-slot="{ shown }"
          :entry="item"
          class="group/row ink-host"
          data-ink-frame
          un-grid
          un-grid-cols="[minmax(0,1fr)_auto]"
          un-gap-x-8
          un-gap-y-2
          un-items-baseline
          un-py-0
          un-text-inherit
          un-decoration-none
        >
          <span
            un-min-w-0
            un-font-serif
            un-leading="[1.12]"
            un-tracking-tight
            un-text="
            xl md:2xl ink/90 group-hover/row:ink group-focus-visible/row:ink
            group-data-[rest]/row:ink
            group-data-[void]/row:muted/50 group-data-[void]/row:hover:muted/50
          "
            un-transition
            un-duration-200
            :data-ink="shown ? 'mark' : undefined"
            :data-hover-ink="shown ? undefined : 'mark'"
            >{{ item.title }}</span
          >
          <time
            un-shrink-0
            un-font-mono
            un-text="xs muted"
            un-tracking-wide
            un-tabular-nums
            :datetime="item.created"
            >{{ issueDate(item.created) }}</time
          >
        </PublicationEntryLink>
      </li>
    </ol>
  </PublicationHubShell>
</template>

<style scoped>
.essays-index {
  min-height: 0;
}
</style>
