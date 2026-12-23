import type { ComputedRef, InjectionKey, MaybeRefOrGetter } from 'vue'
import { toValue } from 'vue'

export interface ManuscriptDeck {
  readingEntry: ComputedRef<LayerEntry | null>
  readingPrev: ComputedRef<LayerEntry | null>
  readingNext: ComputedRef<LayerEntry | null>
  readingList: ComputedRef<LayerEntry[]>
  openReading: (entry: LayerEntry) => void
}

const manuscriptDeckKey: InjectionKey<ManuscriptDeck> = Symbol('manuscript-deck')

export function provideManuscriptDeck(items: MaybeRefOrGetter<LayerEntry[]>) {
  const readingPath = ref<string | null>(null)
  const ordered = computed(() => manuscriptReadingOrder(toValue(items)))

  const readingEntry = computed(() => {
    const list = ordered.value
    if (!list.length) return null
    if (readingPath.value) {
      const hit = list.find(item => item.path === readingPath.value)
      if (hit) return hit
    }
    return list.at(-1) ?? null
  })

  const neighbors = computed(() =>
    manuscriptReadingNeighbors(ordered.value, readingEntry.value?.path ?? null),
  )
  const readingPrev = computed(() => neighbors.value.prev)
  const readingNext = computed(() => neighbors.value.next)

  function openReading(entry: LayerEntry) {
    readingPath.value = entry.path
  }

  const deck: ManuscriptDeck = {
    readingEntry,
    readingPrev,
    readingNext,
    readingList: ordered,
    openReading,
  }
  provide(manuscriptDeckKey, deck)
  return deck
}

export function useManuscriptDeck() {
  return inject(manuscriptDeckKey, null)
}
