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

const restWidths = ['46%', '62%', '54%', '41%', '70%', '49%', '58%', '37%', '65%', '52%', '44%']

const latest = computed(() => props.items[0] ?? null)
const rest = computed(() => props.items.slice(1))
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
      un-lg="grid-cols-[minmax(0,24rem)_minmax(0,34rem)] gap-x-20 gap-y-0"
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
            class="group/lead ink-host"
            un-mt-4
            un-block
            un-decoration-none
            un-focus-visible="outline outline-1 outline-colored-ink outline-offset-[3px]"
            @click="remember(route.fullPath)"
          >
            <span
              data-hover-ink="mark"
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
        un-m-0
        un-p-0
        un-min-w-0
        un-list-none
      >
        <template v-if="skeleton">
          <li
            v-for="(width, i) in restWidths"
            :key="i"
          >
            <div
              un-grid
              un-grid-cols="[minmax(0,1fr)_6.2rem]"
              un-gap-x-6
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
                un-font-mono
                un-text="[0.62rem] muted"
                un-tracking="[0.04em]"
                un-tabular-nums
              >
                <SkeletonText class="w-[4.5rem]" />
              </span>
            </div>
          </li>
        </template>

        <template v-else>
          <li
            v-for="(item, index) in rest"
            :key="item.path"
            data-enter
            :style="{ '--i': index + 1 }"
          >
            <NuxtLink
              :to="item.path"
              class="group/row ink-host"
              data-ink-frame
              un-grid
              un-grid-cols="[minmax(0,1fr)_6.2rem]"
              un-gap-x-6
              un-items-baseline
              un-py-1.5
              un-text-inherit
              un-decoration-none
              un-focus-visible="outline outline-1 outline-colored-ink outline-offset-[3px]"
              @click="remember(route.fullPath)"
            >
              <span
                data-hover-ink="mark"
                un-min-w-0
                un-font-serif
                un-text="[1.3rem]"
                un-leading="[1.3]"
                :class="
                  item.status === 'void'
                    ? 'text-muted/50'
                    : 'text-ink/80 transition-colors duration-200 group-hover/row:text-ink group-focus-visible/row:text-ink motion-reduce:transition-none'
                "
                >{{ item.title }}</span
              >
              <time
                class="transition-colors duration-[160ms] motion-reduce:transition-none"
                un-shrink-0
                un-font-mono
                un-text="[0.62rem] muted group-hover/row:ink group-focus-visible/row:ink"
                un-tracking="[0.04em]"
                un-tabular-nums
                un-text-right
                :datetime="item.created"
                >{{ issueDate(item.created) }}</time
              >
            </NuxtLink>
          </li>
        </template>
      </ol>
    </div>
  </PublicationHubShell>
</template>

<style scoped>
.essays-index {
  min-height: 0;
}
</style>
