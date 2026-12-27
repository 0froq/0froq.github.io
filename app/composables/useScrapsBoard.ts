import { ref, watch } from 'vue'
import type { ScrapReactionState } from '../utils/scraps'
import type { ScrapNote, ScrapStack } from '../utils/scrapsModel'
import { buildStacks } from '../utils/scrapsModel'
import { loadScrapsData } from '../utils/loadScraps'
import { useAnonId } from './useAnonId'
import { useFroqApi } from './useFroqApi'

export function useScrapsBoard() {
  const data = loadScrapsData()
  const notes: ScrapNote[] = data.notes
  const stacks: ScrapStack[] = buildStacks(data)
  const anonId = useAnonId()
  const { getScrapReactions, reactToScrap } = useFroqApi()
  const reactions = ref<Record<string, ScrapReactionState>>({})
  const pending = ref(false)
  const requested = new Set<string>()
  let wantedIds: string[] = []

  async function hydrate(ids: string[]) {
    const visitor = anonId.value
    if (!visitor) return
    const missing = ids.filter(id => id && !requested.has(id))
    if (!missing.length) return
    for (const id of missing) requested.add(id)
    const next = await getScrapReactions(missing, visitor)
    if (Object.keys(next).length > 0) {
      reactions.value = { ...reactions.value, ...next }
    }
  }

  function wantReactions(ids: string[]) {
    wantedIds = ids
    void hydrate(ids)
  }

  async function onReact(scrapId: string, emoji: string) {
    if (!anonId.value || pending.value) return
    pending.value = true
    const state = await reactToScrap(scrapId, emoji, anonId.value)
    pending.value = false
    if (state) reactions.value = { ...reactions.value, [scrapId]: state }
  }

  watch(anonId, () => void hydrate(wantedIds), { immediate: true })

  return { notes, stacks, reactions, pending, onReact, wantReactions }
}
