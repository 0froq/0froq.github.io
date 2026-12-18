<script setup lang="ts">
const route = useRoute()
const tag = computed(() => {
  const raw = route.params.tag
  return Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? '')
})

const { data: items } = await usePublicationTagEntries()
const entries = computed(() => entriesForTag(items.value ?? [], tag.value))

if (!entries.value.length) {
  throw createError({ statusCode: 404, statusMessage: 'Tag not found', fatal: true })
}

useSeoMeta({
  title: () => `#${tag.value} · Tags`,
  ogTitle: () => `#${tag.value} · Tags`,
  twitterTitle: () => `#${tag.value} · Tags`,
  description: () => `Entries tagged ${tag.value} across Essays, Manuscript, and Cabinet.`,
  ogDescription: () => `Entries tagged ${tag.value} across Essays, Manuscript, and Cabinet.`,
  twitterDescription: () => `Entries tagged ${tag.value} across Essays, Manuscript, and Cabinet.`,
})
</script>

<template>
  <PublicationTagDetail
    v-if="entries.length"
    :tag="tag"
    :entries="entries"
  />
</template>
