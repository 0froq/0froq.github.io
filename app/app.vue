<script setup lang="ts">
import '@fontsource-variable/eb-garamond/wght-italic.css'
import '@fontsource-variable/eb-garamond/wght.css'
import '@fontsource-variable/instrument-sans/wdth-italic.css'
import '@fontsource-variable/instrument-sans/wdth.css'

useShareCard()

const fontGateOpen = ref(true)
const ENTER_TAIL_MS = 1200

onMounted(async () => {
  const timeout = new Promise<void>(resolve => {
    setTimeout(() => resolve(), 5000)
  })
  await new Promise<void>(resolve => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve())
    })
  })
  try {
    await Promise.race([document.fonts.ready.then(() => undefined), timeout])
  } finally {
    fontGateOpen.value = false
    document.documentElement.dataset.ready = ''
    window.setTimeout(() => {
      document.documentElement.dataset.entered = ''
    }, ENTER_TAIL_MS)
  }
})
</script>

<template>
  <NuxtLayout>
    <IssuePage />
  </NuxtLayout>
  <Transition name="font-gate">
    <div
      v-if="fontGateOpen"
      class="font-gate"
      aria-hidden="true"
    >
      <FontGateSkeleton />
    </div>
  </Transition>
</template>
