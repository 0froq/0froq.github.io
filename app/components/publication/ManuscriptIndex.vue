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

provideManuscriptDeck(() => props.items)
</script>

<template>
  <PublicationHubShell
    class="manuscript-index"
    title="Manuscript"
    axis="wheel"
    notebook
    :skeleton="skeleton"
  >
    <PublicationManuscriptHeat
      :items="items"
      :skeleton="skeleton"
    />
  </PublicationHubShell>
</template>

<style scoped>
.manuscript-index {
  min-height: 0;
}
</style>
