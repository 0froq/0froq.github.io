<script setup lang="ts">
withDefaults(
  defineProps<{
    skeleton?: boolean
  }>(),
  {
    skeleton: false,
  },
)

const deck = useManuscriptDeck()
const moving = computed(() => deck?.moving.value ?? false)
const monthItems = computed(() => deck?.monthItems.value ?? [])
const monthId = computed(() => deck?.centerId.value ?? undefined)
const focusPath = computed(() => deck?.focusPath.value ?? null)
const hasCards = computed(() => monthItems.value.length > 0)
const holding = computed(() => moving.value && hasCards.value)
const cover = ref(false)

watch(holding, on => {
  if (on) cover.value = true
})

function onActive(entry: LayerEntry | null) {
  deck?.setActive(entry)
}
</script>

<template>
  <aside
    v-if="deck || skeleton"
    class="manuscript-fan lg:[--fan-pad-bottom:var(--hub-pad-bottom)] lg:[--fan-pad-top:calc(var(--hub-pad-top)+var(--hub-body-pad-top))]"
    un-relative
    un-flex
    un-flex-col
    un-pointer-events-none
    un-min-w-0
    un-w-full
    un-box-border
    un-h="[18rem]"
    un-min-h="[18rem]"
    un-md:h="[20rem]"
    un-md:min-h="[20rem]"
    un-shrink-0
    un-pt="[var(--fan-pad-top)]"
    un-pb="[var(--fan-pad-bottom)]"
    un-lg:h-full
    un-lg:min-h-full
    un-lg:w-96
    un-lg:min-w-96
    un-lg:max-w-96
    un-lg:flex-none
    un-lg:self-stretch
    un-lg:justify-center
  >
    <div
      v-if="skeleton"
      class="manuscript-fan__hold"
      aria-hidden="true"
    >
      <div class="manuscript-fan__sheet manuscript-fan__sheet--skeleton">
        <SkeletonBar
          width="7rem"
          height="1.15rem"
        />
        <SkeletonBar
          width="4.2rem"
          height="0.42rem"
        />
      </div>
    </div>
    <div
      v-else-if="cover && hasCards"
      class="manuscript-fan__hold"
      aria-hidden="true"
    >
      <span class="manuscript-fan__sheet" />
    </div>
    <PublicationManuscriptMonthFolder
      v-if="!skeleton && hasCards && !moving"
      embedded
      :items="monthItems"
      :month="monthId"
      :focus-path="focusPath"
      @active="onActive"
      @inked="cover = false"
    />
  </aside>
</template>

<style scoped>
.manuscript-fan {
  --fan-pad-top: 0px;
  --fan-pad-bottom: var(--site-footer);
  pointer-events: none;
}

.manuscript-fan :deep(.month-folder) {
  position: relative;
  z-index: 1;
  pointer-events: auto;
}

.manuscript-fan__hold {
  position: absolute;
  z-index: 0;
  left: 0;
  right: 0;
  top: var(--fan-pad-top);
  bottom: var(--fan-pad-bottom);
  pointer-events: none;
}

.manuscript-fan__sheet {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 16rem;
  height: 9rem;
  border: 1px solid var(--line);
  background: var(--paper);
  transform: translate(-50%, -50%);
}

.manuscript-fan__sheet--skeleton {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 1rem 1.15rem 1.7rem;
  transform: translate(-50%, -50%) rotate(-1.4deg);
}
</style>
