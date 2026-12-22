<template>
  <span
    class="font-skeleton-text"
    aria-hidden="true"
    >&nbsp;</span
  >
</template>

<style scoped>
.font-skeleton-text {
  position: relative;
  display: block;
  color: transparent;
  pointer-events: none;
  user-select: none;
}

.font-skeleton-text::before {
  content: '';
  position: absolute;
  top: 50%;
  right: 0;
  left: 0;
  height: 0.68em;
  border-radius: 2px;
  background: color-mix(in srgb, var(--ink) 9%, transparent);
  transform: translateY(-50%);
  animation: font-skeleton-pulse 1.2s ease-in-out infinite alternate;
}

@keyframes font-skeleton-pulse {
  from {
    opacity: 0.55;
  }

  to {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .font-skeleton-text::before {
    animation: none;
  }
}
</style>
