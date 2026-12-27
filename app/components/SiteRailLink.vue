<script setup lang="ts">
import { morphRoughInk, paintRoughInk } from '~/utils/roughInk'

const props = withDefaults(
  defineProps<{
    to: string
    label: string
    note?: string
    active?: boolean
    ink?: 'underline' | 'mark'
    hoverInk?: 'underline' | 'mark'
    voice?: 'italic' | 'roman'
    size?: 'display' | 'chrome'
    skeleton?: boolean
  }>(),
  {
    voice: 'italic',
    size: 'display',
    skeleton: false,
  },
)

const skeletonLabelWidth = computed(
  () => `${Math.max(2.5, props.label.length * 0.52).toFixed(1)}em`,
)
const skeletonNoteWidths = computed(() => {
  const length = props.note?.length ?? 0
  if (!length) return []
  if (length > 30) return ['100%', `${Math.max(3, Math.min(14, (length - 30) * 0.5)).toFixed(1)}em`]
  return [`${Math.max(2, Math.min(15, length * 0.5)).toFixed(1)}em`]
})

const labelRef = ref<HTMLElement | null>(null)
const hoverKind = computed(() => props.hoverInk ?? props.ink ?? 'underline')
const liveKind = computed(() => props.ink ?? 'underline')

watch(
  () => props.active,
  async (_active, prev) => {
    await nextTick()
    const el = labelRef.value
    if (!el || import.meta.server) return
    if (prev === undefined || hoverKind.value === liveKind.value) paintRoughInk(el)
    else morphRoughInk(el)
  },
)

const isExternal = computed(() => props.to.startsWith('http'))
</script>

<template>
  <NuxtLink
    :to="to"
    class="ink-host"
    active-class=""
    exact-active-class=""
    un-flex
    un-flex-col
    un-gap-1
    un-decoration-none
    un-outline-none
    un-transition-transform
    un-duration-200
    :aria-current="active ? 'page' : undefined"
  >
    <span
      ref="labelRef"
      class="label data-[size=chrome]:text-[0.9375rem] data-[size=display]:text-[clamp(1.15rem,1.7vw,1.45rem)] data-[voice=italic]:tracking-tight data-[voice=roman]:tracking-wide data-[voice=italic]:italic data-[voice=roman]:not-italic max-md:data-[size=display]:text-[clamp(1.45rem,5.2vw,1.85rem)]"
      :data-ink="active ? liveKind : undefined"
      :data-hover-ink="active ? undefined : hoverKind"
      :data-current="active ? '' : undefined"
      un-relative
      un-font-serif
      un-leading-none
      un-text="strong data-[current]:ink"
      un-transition-colors
      :data-size="size"
      :data-voice="voice"
    >
      <SkeletonText
        v-if="skeleton"
        :style="{ width: skeletonLabelWidth }"
      />
      <span v-else>
        {{ label }}
        <span
          v-if="isExternal"
          un-i-solar-arrow-to-top-left-line-duotone
          un-inline-block
          un-text-base
          aria-hidden="true"
        />
      </span>
    </span>
    <span
      v-if="note"
      class="note"
      un-font-sans
      un-text="xs muted/80"
      un-tracking-wide
      un-leading-snug
    >
      <span
        v-if="skeleton"
        class="block"
      >
        <SkeletonText
          v-for="(width, i) in skeletonNoteWidths"
          :key="i"
          :style="{ width }"
        />
      </span>
      <span v-else>{{ note }}</span>
    </span>
  </NuxtLink>
</template>
