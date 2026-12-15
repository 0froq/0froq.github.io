<script setup lang="ts">
/**
 * Inline "like this site" atom for prose: the doodle heart is the button. A like fills
 * the glyph and colors it, and the same site-like total drives the footer counter, so
 * both surfaces stay in step. Without a configured API it is an inert disabled button.
 * The whole button is one stream atom: TextStream reveals it as a single glyph at its
 * turn in the line, and the doodle draw waits for that reveal instead of running at
 * mount behind a hidden element. Keep per-state styling off the root class (use
 * `:data-*` plus variants inside an attributify value, like `un-text="data-[x]:…"`):
 * a bound `:class` on this root wipes the class TextStream adds, and the atom then shows
 * before its turn.
 * :doodle-like{doodle="heart" draw boil}[love]
 */
withDefaults(
  defineProps<{
    /** Doodle glyph name, see DoodleIcon. */
    doodle?: string
    /** Pass-through to DoodleIcon. */
    draw?: boolean | 'true' | 'false' | ''
    /** Pass-through to DoodleIcon. */
    boil?: boolean | 'true' | 'false' | ''
  }>(),
  {
    doodle: 'heart',
  },
)

const { like, configured } = useFroqApi()
const anonId = useAnonId()
const stats = useSiteStats()
const busy = ref(false)
const liked = ref(false)
/** Per-browser record of a like already given: the API counts anonymous likes, so a reload
 * can only know this from us, and without it the heart goes hollow again. */
const LIKED_KEY = 'froq-site-liked'
/** Flips after hydration: the anonymous id only exists on the client, and rendering the
 * enabled button on the first client pass would mismatch the server's disabled one. */
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
  liked.value = localStorage.getItem(LIKED_KEY) === '1'
})

const live = computed(() => Boolean(mounted.value && configured.value && anonId.value))

/** Why the last click did nothing: the API rate-limits anonymous likes, and a silent no-op
 * reads as a broken button. */
const notice = ref<'' | 'rate' | 'error'>('')
const retryMin = ref(0)
const nudge = ref(0)
let noticeTimer: ReturnType<typeof setTimeout> | null = null
/** Two identical keyframes alternate per refusal: restarting one animation on the same
 * element needs its name to change. */
const nudgeKind = computed(() => (nudge.value ? (nudge.value % 2 ? 'a' : 'b') : undefined))

const hint = computed(() => {
  if (notice.value === 'rate') {
    if (retryMin.value) return `Liked too fast, try again in about ${retryMin.value} min`
    return 'Liked too fast, try again a bit later'
  }
  if (notice.value === 'error') return 'That like did not go through, try again'
  return 'Like this site'
})

function refuse(kind: 'rate' | 'error', retryAfterMs = 0) {
  notice.value = kind
  retryMin.value = retryAfterMs > 0 ? Math.max(1, Math.ceil(retryAfterMs / 60_000)) : 0
  nudge.value += 1
  if (noticeTimer) clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => {
    notice.value = ''
  }, 3000)
}

onBeforeUnmount(() => {
  if (noticeTimer) clearTimeout(noticeTimer)
})

function markLiked() {
  liked.value = true
  localStorage.setItem(LIKED_KEY, '1')
}

async function onLike() {
  if (busy.value || !live.value) return
  busy.value = true
  try {
    const result = await like(anonId.value)
    if (!result) {
      refuse('error')
      return
    }
    if (typeof result.siteLikes === 'number') stats.siteLikes.value = result.siteLikes
    if (!result.ok) {
      // Only a spent rate window answers ok:false, so this browser has liked before.
      markLiked()
      refuse('rate', result.retryAfterMs)
      return
    }
    markLiked()
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <button
    type="button"
    data-stream-atom
    :disabled="!live || busy"
    aria-label="Like this site"
    :aria-pressed="liked"
    :title="hint"
    :data-liked="liked ? '' : undefined"
    :data-live="live ? '' : undefined"
    :data-notice="nudgeKind"
    un-m-0
    un-inline-flex
    un-items-baseline
    un-gap-1
    un-border-0
    un-bg-transparent
    un-p-0
    un-font-inherit
    un-leading-inherit
    un-text="inherit data-[liked]:colored-ink"
    un-cursor="data-[live]:pointer"
    un-appearance-none
    un-select-none
    un-transition="transform, color"
    un-duration-200
    un-ease-out
    @click="onLike"
  >
    <DoodleIcon
      :name="doodle"
      :draw="draw"
      :boil="boil"
      :fill="liked ? 'currentColor' : 'none'"
      :class="liked ? 'scale-110' : undefined"
      un-transition-transform
      un-duration-200
      un-ease-out
    />
    <span
      class="doodle-like__label"
      data-hover-ink="mark"
      ><slot
    /></span>
    <span
      un-sr-only
      aria-live="polite"
      >{{ notice ? hint : '' }}</span
    >
  </button>
</template>

<style scoped>
/* The heart sketches itself first, the word lands after it: the ask reads as a drawing and
   then a line. Inside a stream the whole animation waits for the atom's reveal. */
.doodle-like__label {
  animation: doodle-like-label 200ms var(--ease-out) 0.28s backwards;
}

@keyframes doodle-like-label {
  from {
    opacity: 0;
    filter: blur(2px);
  }
}

/* The heart shakes when a like is refused. Two identical keyframes alternate per refusal,
   because restarting one animation on the same element needs its name to change. */
button[data-notice] :deep(.doodle-icon) {
  animation-duration: 340ms;
  animation-timing-function: var(--ease-out);
}

button[data-notice='a'] :deep(.doodle-icon) {
  animation-name: doodle-like-nudge-a;
}

button[data-notice='b'] :deep(.doodle-icon) {
  animation-name: doodle-like-nudge-b;
}

@keyframes doodle-like-nudge-a {
  25% {
    transform: translateX(-0.14em);
  }

  55% {
    transform: translateX(0.14em);
  }

  80% {
    transform: translateX(-0.06em);
  }
}

@keyframes doodle-like-nudge-b {
  25% {
    transform: translateX(-0.14em);
  }

  55% {
    transform: translateX(0.14em);
  }

  80% {
    transform: translateX(-0.06em);
  }
}

@media (prefers-reduced-motion: reduce) {
  .doodle-like__label {
    animation: none;
  }

  button[data-notice] :deep(.doodle-icon) {
    animation: none;
  }
}
</style>
