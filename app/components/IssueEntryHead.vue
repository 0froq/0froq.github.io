<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    entry: LayerEntry
    variant?: 'peek' | 'article' | 'manuscript' | 'cabinet'
    skeleton?: boolean
  }>(),
  {
    variant: 'peek',
    skeleton: false,
  },
)

const slots = useSlots()

const words = computed(() => {
  const n = props.entry.words
  if (!n) return ''
  return n === 1 ? '1 word' : `${formatCompact(n)} words`
})

const statusMark = computed(() => {
  const status = props.entry.status
  if (status === 'draft' || status === 'void') return status
  return ''
})

const evergreen = computed(() => isIssueEvergreen(props.entry))

const metaBits = computed(() => {
  const bits: { key: string; text: string; accent?: boolean }[] = []
  const hideDate = props.variant === 'manuscript' || props.variant === 'cabinet'
  if (props.entry.created && !hideDate)
    bits.push({ key: 'date', text: issueDate(props.entry.created) })
  const touched = issueTouchedDate(props.entry)
  if (evergreen.value && touched) bits.push({ key: 'touched', text: touched })
  if (words.value && props.variant !== 'cabinet') bits.push({ key: 'words', text: words.value })
  if (props.entry.aigc) bits.push({ key: 'aigc', text: 'aigc', accent: true })
  if (statusMark.value) bits.push({ key: 'status', text: statusMark.value, accent: true })
  return bits
})

const isArticle = computed(() => props.variant === 'article')
const isManuscript = computed(() => props.variant === 'manuscript')
const isCabinet = computed(() => props.variant === 'cabinet')
const isReading = computed(() => isArticle.value || isManuscript.value || isCabinet.value)

const hasMeta = computed(() => !!(metaBits.value.length || slots['meta-after']))

const hasTags = computed(() => !!props.entry.tags?.length && !isCabinet.value)

const hasPeekSecondary = computed(() => !!(props.entry.description || hasTags.value))

const hasArticleRail = computed(() => hasMeta.value || hasTags.value)
</script>

<template>
  <header
    class="issue-head"
    un-m-0
    :data-reading="isReading ? '' : undefined"
  >
    <template v-if="skeleton">
      <div un-min-w-0>
        <h1
          class="issue-head__title"
          un-m-0
          un-font-serif
          un-font-normal
          :data-variant="variant"
          :data-kind="entry.kind"
        >
          <SkeletonText
            v-if="isArticle"
            class="w-[min(72vw,26rem)] sm:w-[min(52vw,26rem)]"
          />
          <SkeletonText
            v-else
            class="w-[min(68vw,22rem)]"
          />
        </h1>
      </div>
      <div
        v-if="isReading"
        un-min-w-0
        un-pt="[0.15rem]"
        un-flex="~ col"
        un-gap="[0.85rem]"
        un-font-mono
        un-text="xs muted"
        un-tracking="[0.04em]"
        un-leading-normal
      >
        <div
          un-flex="~ col"
          un-gap="[0.55rem]"
          un-tabular-nums
        >
          <SkeletonText class="w-[4.5rem]" />
          <SkeletonText class="w-[4.05rem]" />
          <SkeletonText class="w-[3.8rem] leading-4" />
          <SkeletonText class="w-[3.1rem] leading-[0.875rem]" />
        </div>
        <hr
          un-m-0
          un-h-0
          un-w-9
          un-border-0
          un-border-t
          un-border-line
        />
        <div
          un-flex="~ col"
          un-gap="[0.45rem]"
        >
          <SkeletonText class="w-[3.35rem]" />
        </div>
      </div>
    </template>

    <template v-else>
      <div un-min-w-0>
        <time
          v-if="isManuscript && entry.created"
          un-m-0
          un-mb-3
          un-block
          un-font-mono
          un-text="[clamp(1.4rem,3vw,2rem)] muted"
          un-tracking-tight
          un-tabular-nums
          :datetime="entry.created"
          >{{ issueDate(entry.created) }}</time
        >
        <h1
          class="issue-head__title"
          un-m-0
          un-font-serif
          un-font-normal
          :data-variant="variant"
          :data-kind="entry.kind"
        >
          {{ entry.title }}
        </h1>
        <span
          v-if="evergreen"
          aria-hidden="true"
          class="mt-3 bg-ink/25 h-px w-16 block"
        />
        <p
          v-if="!isReading && hasMeta"
          un-flex="~ wrap items-baseline"
          un-m-0
          un-mt-3
          un-font-mono
          un-text="xs muted"
          un-tracking="[0.04em]"
          un-tabular-nums
        >
          <template
            v-for="(bit, i) in metaBits"
            :key="bit.key"
          >
            <span
              v-if="i"
              aria-hidden="true"
              un-mx="[0.45em]"
              un-opacity-70
              >·</span
            >
            <time v-if="bit.key === 'date' || bit.key === 'touched'">{{ bit.text }}</time>
            <span
              v-else-if="bit.accent"
              un-text-colored-ink
              >{{ bit.text }}</span
            >
            <span v-else>{{ bit.text }}</span>
          </template>
          <slot name="meta-after" />
        </p>
      </div>

      <template v-if="!isReading && hasPeekSecondary">
        <hr
          un-w-9
          un-h-0
          un-m-0
          un-mt="[0.85rem]"
          un-border-0
          un-border-t
          un-border-line
        />
        <div un-min-w-0>
          <p
            v-if="entry.description"
            un-m-0
            un-mt="[0.85rem]"
            un-font-serif
            un-leading="[1.55]"
            un-text="sm muted"
          >
            {{ entry.description }}
          </p>
          <hr
            v-if="entry.description && hasTags"
            un-w-9
            un-h-0
            un-m-0
            un-mt="[0.85rem]"
            un-border-0
            un-border-t
            un-border-line
          />
          <div
            v-if="hasTags"
            un-flex="~ col"
            un-gap="[0.35rem]"
            un-m-0
            un-mt="[0.85rem]"
            un-font-mono
            un-text="xs muted"
            un-tracking="[0.04em]"
            un-leading-normal
          >
            <NuxtLink
              v-for="tag in entry.tags"
              :key="tag"
              :to="tagPath(tag)"
              class="transition-colors hover:text-colored-ink focus-visible:text-colored-ink"
              un-inline-flex
              un-items-center
              un-text-inherit
              un-decoration-none
            >
              <InkHash :seed="`${entry.path}:${tag}`" />
              <span>{{ tag }}</span>
            </NuxtLink>
          </div>
        </div>
      </template>

      <div
        v-else-if="isReading && hasArticleRail"
        un-min-w-0
        un-pt="[0.15rem]"
        un-flex="~ col"
        un-gap="[0.85rem]"
        un-font-mono
        un-text="xs muted"
        un-tracking="[0.04em]"
        un-leading-normal
      >
        <div
          v-if="hasMeta"
          un-flex="~ col"
          un-gap="[0.55rem]"
          un-tabular-nums
        >
          <template
            v-for="bit in metaBits"
            :key="bit.key"
          >
            <time v-if="bit.key === 'date' || bit.key === 'touched'">{{ bit.text }}</time>
            <span
              v-else-if="bit.accent"
              un-text-colored-ink
              >{{ bit.text }}</span
            >
            <span v-else>{{ bit.text }}</span>
          </template>
          <slot name="meta-after" />
        </div>
        <hr
          v-if="hasMeta && hasTags"
          un-w-9
          un-h-0
          un-m-0
          un-border-0
          un-border-t
          un-border-line
        />
        <div
          v-if="hasTags"
          un-flex="~ col"
          un-gap="[0.45rem]"
        >
          <NuxtLink
            v-for="tag in entry.tags"
            :key="tag"
            :to="tagPath(tag)"
            class="transition-colors hover:text-colored-ink focus-visible:text-colored-ink"
            un-inline-flex
            un-items-center
            un-text-inherit
            un-decoration-none
          >
            <InkHash :seed="`${entry.path}:${tag}`" />
            <span>{{ tag }}</span>
          </NuxtLink>
        </div>
      </div>
    </template>
  </header>
</template>

<style scoped>
.issue-head[data-reading] {
  margin-bottom: 2.5rem;
}

.issue-head__title[data-variant='peek'] {
  font-size: 1.5rem;
}

.issue-head__title[data-variant='article'] {
  font-size: clamp(1.85rem, 3.6vw, 2.75rem);
}

.issue-head__title[data-variant='manuscript'] {
  font-size: clamp(1.45rem, 2.8vw, 1.95rem);
}

.issue-head__title[data-variant='cabinet'] {
  font-size: clamp(1.6rem, 3vw, 2.2rem);
}

.issue-head__title[data-kind='evergreen'] {
  font-style: italic;
}
</style>
