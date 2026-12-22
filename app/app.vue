<script setup lang="ts">
import '@fontsource-variable/eb-garamond/wght-italic.css'
import '@fontsource-variable/eb-garamond/wght.css'
import '@fontsource-variable/instrument-sans/wdth-italic.css'
import '@fontsource-variable/instrument-sans/wdth.css'

useShareCard()

const fontGateOpen = ref(true)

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
      <span class="font-gate__bar font-gate__mark" />
      <span class="font-gate__bar font-gate__title" />
      <span class="font-gate__bar font-gate__line" />
      <span class="font-gate__bar font-gate__line font-gate__line--short" />
      <span class="font-gate__bar font-gate__line font-gate__line--shorter" />
    </div>
  </Transition>
</template>
