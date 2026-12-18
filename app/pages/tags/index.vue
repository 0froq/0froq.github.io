<script setup lang="ts">
const { data: items } = await usePublicationTagEntries()

useSeoMeta({
  title: 'Tags',
  ogTitle: 'Tags',
  twitterTitle: 'Tags',
  description: 'All tags filed across Essays, Manuscript, and Cabinet.',
  ogDescription: 'All tags filed across Essays, Manuscript, and Cabinet.',
  twitterDescription: 'All tags filed across Essays, Manuscript, and Cabinet.',
})
</script>

<template>
  <PublicationTagIndex :items="items ?? []" />
</template>
