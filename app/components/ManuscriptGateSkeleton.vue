<script setup lang="ts">
const items = await usePublicationSectionEntries('manuscript')
</script>

<template>
  <PublicationManuscriptIndex
    :items="items ?? []"
    skeleton
  />
</template>
