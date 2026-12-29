<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    items: LayerEntry[]
    skeleton?: boolean
  }>(),
  {
    skeleton: false,
  },
)

const skeletonGroups = [
  ['46%', '62%'],
  ['54%', '41%', '70%'],
  ['49%', '58%', '37%'],
  ['65%', '52%', '44%'],
]

const shortMonths = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]
const datePattern = /(\d{4})-(\d{2})-(\d{2})/

function essayYear(value?: string) {
  return value?.match(datePattern)?.[1] ?? ''
}

function essayDay(value?: string) {
  const match = value?.match(datePattern)
  if (!match) return value ?? ''
  const month = shortMonths[Number(match[2]) - 1] ?? match[2]
  return `${month} ${Number(match[3])}`
}

const latest = computed(() => props.items[0] ?? null)
const rest = computed(() => props.items.slice(1))
const restRows = computed(() => {
  let lastYear = ''
  return rest.value.map((item, index) => {
    const year = essayYear(item.created)
    const showYear = Boolean(year) && year !== lastYear
    if (year) lastYear = year
    return { item, index, year, showYear }
  })
})
const latestDate = computed(() => issueDate(latest.value?.created))
const lede = computed(() => latest.value?.description?.trim() || latest.value?.slip?.trim() || '')
const latestWords = computed(() => {
  const words = latest.value?.words
  return words ? `${formatCompact(words)} words` : ''
})

const { remember } = useIssueArticleReturn()
const route = useRoute()
</script>

<template>
  <PublicationHubShell
    class="essays-index"
    title="Essays"
    wide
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

    <div
      v-else
      un-grid
      un-grid-cols-1
      un-items-start
      un-gap-y-10
      un-lg="mx-auto w-full max-w-[63rem] grid-cols-[minmax(0,24rem)_minmax(0,34rem)] gap-x-20 gap-y-0"
    >
      <section
        v-if="skeleton || latest"
        :data-enter="skeleton ? undefined : ''"
        :style="{ '--i': 0 }"
        un-self-start
        un-lg="sticky top-0"
      >
        <p
          un-m-0
          un-font-mono
          un-text="[0.62rem] muted"
          un-leading-none
          un-tracking="[0.14em]"
          un-uppercase
          un-tabular-nums
        >
          <template v-if="skeleton">
            <SkeletonText class="w-[7.2rem]" />
          </template>
          <template v-else>
            Latest<template v-if="latestDate"> · {{ latestDate }}</template>
          </template>
        </p>

        <template v-if="skeleton">
          <p
            un-m-0
            un-mt-4
            un-font-serif
            un-text="[2.5rem] lg:text-[3.1rem]"
            un-leading="[1.08]"
            un-tracking-tight
          >
            <SkeletonText class="w-[82%]" />
            <SkeletonText class="w-[54%]" />
          </p>
          <p
            un-m-0
            un-mt-5
            un-font-serif
            un-italic
            un-text="[1.12rem] muted"
            un-leading="[1.6]"
          >
            <SkeletonText class="w-[96%]" />
            <SkeletonText class="w-[68%]" />
          </p>
          <p
            un-m-0
            un-mt-5
            un-font-mono
            un-text="[0.66rem] muted"
            un-tracking="[0.06em]"
            un-tabular-nums
          >
            <SkeletonText class="w-[4.5rem]" />
          </p>
        </template>

        <template v-else-if="latest">
          <NuxtLink
            :to="latest.path"
            class="group/lead"
            un-mt-4
            un-block
            un-decoration-none
            un-focus-visible="outline outline-1 outline-colored-ink outline-offset-[3px]"
            @click="remember(route.fullPath)"
          >
            <span
              class="essays-lead-title pb-[0.08em] [background:linear-gradient(var(--colored-ink),var(--colored-ink))_0_100%_/_0%_1px_no-repeat] transition-[background-size] duration-[260ms] ease-paper group-hover/lead:[background-size:100%_1px] group-focus-visible/lead:[background-size:100%_1px] motion-reduce:transition-none"
              un-font-serif
              un-text="[2.5rem] lg:text-[3.1rem]"
              un-leading="[1.08]"
              un-tracking-tight
              :class="latest.status === 'void' ? 'text-muted/50' : 'text-strong'"
              >{{ latest.title }}</span
            >
          </NuxtLink>
          <p
            v-if="lede"
            un-m-0
            un-mt-5
            un-max-w="[30em]"
            un-font-serif
            un-italic
            un-text="[1.12rem] muted"
            un-leading="[1.6]"
            un-line-clamp-3
          >
            {{ lede }}
          </p>
          <p
            v-if="latestWords"
            un-m-0
            un-mt-5
            un-font-mono
            un-text="[0.66rem] muted"
            un-tracking="[0.06em]"
            un-tabular-nums
          >
            {{ latestWords }}
          </p>
        </template>
      </section>

      <ol
        class="essays-list"
        un-m-0
        un-p-0
        un-min-w-0
        un-list-none
      >
        <template v-if="skeleton">
          <template
            v-for="(rows, groupIndex) in skeletonGroups"
            :key="groupIndex"
          >
            <li
              class="essays-year"
              un-mx-0
              un-mb="[0.2rem]"
              un-mt="[1.1rem]"
              un-first:mt-0
              un-font-mono
              un-text="[0.72rem] colored-ink"
              un-tracking="[0.1em]"
              un-leading="[1.2]"
            >
              <SkeletonText class="w-[2.4rem]" />
            </li>
            <li
              v-for="(width, rowIndex) in rows"
              :key="rowIndex"
            >
              <div
                un-grid
                un-grid-cols="[minmax(0,1fr)_auto]"
                un-gap-x="[0.6rem]"
                un-items-baseline
                un-py-1.5
              >
                <span
                  un-min-w-0
                  un-font-serif
                  un-text="[1.3rem]"
                  un-leading="[1.3]"
                >
                  <SkeletonText :style="{ width }" />
                </span>
                <span
                  un-shrink-0
                  un-whitespace-nowrap
                  un-font-mono
                  un-text="[0.78rem]"
                  un-tracking="[0.02em]"
                  un-tabular-nums
                >
                  <SkeletonText class="w-[2.6rem]" />
                </span>
              </div>
            </li>
          </template>
        </template>

        <template v-else>
          <template
            v-for="row in restRows"
            :key="row.item.path"
          >
            <li
              v-if="row.showYear"
              class="essays-year"
              data-enter
              :style="{ '--i': row.index + 1 }"
              un-mx-0
              un-mb="[0.2rem]"
              un-mt="[1.1rem]"
              un-first:mt-0
              un-font-mono
              un-text="[0.72rem] colored-ink"
              un-tracking="[0.1em]"
              un-leading="[1.2]"
            >
              {{ row.year }}
            </li>
            <li
              data-enter
              :style="{ '--i': row.index + 1 }"
            >
              <NuxtLink
                :to="row.item.path"
                class="essays-row group/row"
                data-ink-frame
                un-grid
                un-grid-cols="[minmax(0,max-content)_1fr_auto]"
                un-gap-x="[0.6rem]"
                un-items-baseline
                un-py-1.5
                un-text-inherit
                un-decoration-none
                un-focus-visible="outline outline-1 outline-colored-ink outline-offset-[3px]"
                @click="remember(route.fullPath)"
              >
                <span
                  un-min-w-0
                  un-font-serif
                  un-text="[1.3rem]"
                  un-leading="[1.3]"
                  :class="
                    row.item.status === 'void'
                      ? 'text-muted/50'
                      : 'text-ink/80 transition-colors duration-200 group-hover/row:text-strong group-focus-visible/row:text-strong motion-reduce:transition-none'
                  "
                  >{{ row.item.title }}</span
                >
                <i
                  aria-hidden="true"
                  class="essays-leader group-hover/row:opacity-60 group-focus-visible/row:opacity-60"
                  un-h-0
                  un-border-b
                  un-border-dotted
                  un-border-muted
                  un-translate-y="[-0.3em]"
                  un-opacity-0
                  un-transition-opacity
                  un-duration-200
                  un-ease-paper
                  un-motion-reduce:transition-none
                />
                <time
                  class="essays-date transition-colors duration-[160ms] ease-paper motion-reduce:transition-none"
                  un-shrink-0
                  un-whitespace-nowrap
                  un-font-mono
                  un-text="[0.78rem] muted group-hover/row:ink group-focus-visible/row:ink"
                  un-tracking="[0.02em]"
                  un-tabular-nums
                  un-text-right
                  :datetime="row.item.created"
                  >{{ essayDay(row.item.created) }}</time
                >
              </NuxtLink>
            </li>
          </template>
        </template>
      </ol>
    </div>
  </PublicationHubShell>
</template>

<style scoped>
.essays-index {
  min-height: 0;
}

.essays-row {
  transition:
    opacity 200ms var(--ease-out),
    transform 180ms var(--ease-out);
}

.essays-year {
  transition: opacity 200ms var(--ease-out);
}

.essays-list:has(.essays-row:is(:hover, :focus-visible))
  .essays-row:not(:is(:hover, :focus-visible)),
.essays-list:has(.essays-row:is(:hover, :focus-visible)) .essays-year {
  opacity: 0.38;
}

@media (prefers-reduced-motion: reduce) {
  .essays-row,
  .essays-year {
    transition: none;
  }
}
</style>
