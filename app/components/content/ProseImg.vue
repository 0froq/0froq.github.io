<script setup lang="ts">
import { resolveContentImage } from '~/utils/contentImage'

const props = defineProps<{
  src?: string
  alt?: string
  title?: string
  width?: string | number
  height?: string | number
}>()

const route = useRoute()
const documentPath = useContentImagePath()

const resolved = computed(() => {
  const src = props.src || ''
  return resolveContentImage(src, documentPath?.() || route.path)
})

const caption = computed(() => props.title || '')
</script>

<template>
  <figure class="prose-figure">
    <img
      :src="resolved"
      :alt="alt || caption"
      :title="title"
      :width="width"
      :height="height"
      loading="lazy"
      decoding="async"
    />
    <figcaption
      v-if="caption"
      class="prose-caption"
    >
      {{ caption }}
    </figcaption>
  </figure>
</template>
