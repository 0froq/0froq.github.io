<script setup lang="ts">
withDefaults(
  defineProps<{
    width?: string
    height?: string
  }>(),
  {
    width: '100%',
    height: '0.68em',
  },
)
</script>

<template>
  <span
    class="font-skeleton-bar"
    aria-hidden="true"
    :style="{ width, height }"
  />
</template>

<style scoped>
.font-skeleton-bar {
  display: block;
  flex-shrink: 0;
  border-radius: 2px;
  background: color-mix(in srgb, var(--ink) 9%, transparent);
  animation: font-skeleton-bar-pulse 1.2s ease-in-out infinite alternate;
}

@keyframes font-skeleton-bar-pulse {
  from {
    opacity: 0.55;
  }

  to {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .font-skeleton-bar {
    animation: none;
  }
}
</style>
