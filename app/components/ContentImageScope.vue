<script setup lang="ts">
const props = defineProps<{
  path: string
}>()

provideContentImagePath(() => props.path)
</script>

<template>
  <div>
    <slot />
  </div>
</template>
