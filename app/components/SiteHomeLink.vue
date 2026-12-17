<script setup lang="ts">
const { isHome, isHub } = useIssueFrame()
const { away } = useSiteChromeAway()
</script>

<template>
  <div
    v-if="isHub && !isHome"
    class="site-home-link"
    :data-away="away ? '' : undefined"
    un-fixed
    un-top="[0.5rem]"
    un-left="[var(--gutter)]"
    un-z-40
    un-flex
    un-h="[var(--site-chrome)]"
    un-items-center
  >
    <NuxtLink
      class="site-home-link__mark"
      to="/"
      aria-label="Home"
    >
      <SvgFroqLogo width="50px" />
    </NuxtLink>
  </div>
</template>

<style scoped>
.site-home-link {
  transition: transform 340ms var(--ease-out);
}

.site-home-link[data-away] {
  transform: translateY(-120%);
  pointer-events: none;
}

.site-home-link__mark {
  display: inline-flex;
  align-items: center;
  color: var(--logo);
  -webkit-user-drag: none;
  transition: color 180ms var(--ease-out);
}

.site-home-link__mark:hover,
.site-home-link__mark:focus-visible {
  color: var(--colored-ink);
}

.site-home-link__mark :deep(.froq-logo) {
  display: block;
  height: auto;
}
</style>
