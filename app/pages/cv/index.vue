<script setup lang="ts">
const route = useRoute()
const lang = computed(() => cvLangOf(route.query.lang))
const doc = computed(() => cv[lang.value])
const pageTitle = computed(() => `${doc.value.legal} · CV`)

useSeoMeta({
  title: pageTitle,
  ogTitle: pageTitle,
  twitterTitle: pageTitle,
  description: computed(() => doc.value.hello),
  ogDescription: computed(() => doc.value.hello),
  twitterDescription: computed(() => doc.value.hello),
})
</script>

<template>
  <CvSheet />
</template>
