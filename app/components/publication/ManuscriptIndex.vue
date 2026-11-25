<script setup lang="ts">
const props = defineProps<{
  items: LayerEntry[]
}>()

provideManuscriptDeck(() => props.items)
</script>

<template>
  <PublicationHubShell
    class="manuscript-index"
    title="Manuscript"
    axis="wheel"
    fan
  >
    <PublicationManuscriptHeat :items="items" />
  </PublicationHubShell>
</template>

<style scoped>
.manuscript-index {
  min-height: 0;
}
</style>
