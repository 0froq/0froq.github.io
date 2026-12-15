<script setup lang="ts">
// Host-app override of the layer card from `github:0froq/og-layer#v0.3.1`, kept on the same
// component name (`Paper.takumi`) so `ogComponentName()` still returns 'Paper'. Nuxt resolves
// `app/` before layers, so this copy wins over the layer's. It is a working copy for
// iterating: push the change back to the og-layer repo and delete this file, or the two go
// out of sync. Preview a card with the `og:image` URL of any page plus `?purge`, and tweak
// `title_` / `description_` / `home_` / `evergreen_` / `words_` right in that URL.
//
// The look follows the site's peek card (`IssuePeekCard.vue`): EB Garamond title at 60% ink,
// the summary line the card's back face carries, a 1px `--line` frame, mono meta pinned to
// the bottom, the big italic `froQ` mark bottom right. Type is re-sized for 1200×630 rather
// than scaled up from the 16rem card, so the proportions of the composition stay put while
// the words stay readable at thumbnail size.
//
// Takumi, not Satori. Latin faces are unicode-range slices. Noto Serif SC keeps the
// chinese-simplified file in page CSS, and the card also receives every unicode-range slice
// of the full 400 face. Takumi walks that chain and reads woff2. Satori does not read woff2,
// and one family name keeps a single slice, so a Han title loses the rest of its glyphs.

import homeSource from '~~/docs/index.md?raw'

/** The home page has no title to draw, so its card carries the opening prose. Imported at
 * build time rather than passed as a prop: a prop of this size ends up percent-encoded in
 * the `og:image` URL. */
const HOME_INTRO = introParagraphs(homeSource, 460, 'Core member')

const props = withDefaults(
  defineProps<{
    title?: string
    /** Drawn under the title, the way the card's back face sets its summary. */
    description?: string
    /** Draw the site's opening prose instead of title and description (the home card). */
    home?: boolean | string
    evergreen?: boolean | string
    created?: string
    updated?: string
    words?: number | string
  }>(),
  {
    title: 'void',
    description: '',
    home: false,
    evergreen: false,
    created: '',
    updated: '',
    words: 0,
  },
)

/** Site tokens from `app/assets/css/tokens.css`, light theme: the card is always light. */
const defaultColors = {
  title: 'rgba(52, 50, 44, 0.6)', // --ink at 60%, the card's resting title
  ink: '#34322c', // --ink, the summary on the card's back face
  paper: '#f4f2ec', // --paper
  border: '#c9c4b8', // --line
  mark: 'rgba(52, 50, 44, 0.11)', // --ink at 11%
  meta: '#5c5a54', // --muted
  evergreen: 'rgba(22, 163, 74, 0.8)', // green-600 at 80%
} as const

const ogCovers = useAppConfig().ogCovers
const colors = { ...defaultColors, ...ogCovers?.colors }
const markText = ogCovers?.mark ?? 'froQ'
const serif = 'EB Garamond, YshiPen-ShutiTC'
const mono = 'LXGW Bright Code Card'

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/

function formatCardDate(value?: string): string {
  if (!value?.trim()) return ''
  const match = DATE_RE.exec(value)
  if (!match) return value.trim()
  return `${match[1]}/${match[2]}/${match[3]}`
}

function dateStamp(value?: string): string {
  return value?.match(DATE_RE)?.slice(1, 4).join('') ?? ''
}

function formatCompact(n: number): string {
  return new Intl.NumberFormat('en', {
    notation: n >= 10000 ? 'compact' : 'standard',
    maximumFractionDigits: 1,
  }).format(n)
}

const showEvergreen = computed(() => props.evergreen === true || props.evergreen === 'true')

/** The card's back face carries this line, so the front of a share card does too. */
const descriptionText = computed(() => cardDescription(props.description))

const showHome = computed(() => props.home === true || props.home === 'true')

const wordCount = computed(() => {
  const value = typeof props.words === 'string' ? Number(props.words) : props.words
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
})

/** Same bits as the peek card's `metaBits`. The home card carries prose only: a word count
 * under the intro says nothing a reader wants from a share card. */
const meta = computed(() => {
  if (showHome.value) return []
  const bits: string[] = []
  const created = formatCardDate(props.created)
  if (created) bits.push(created)
  if (showEvergreen.value) {
    const updated = formatCardDate(props.updated)
    const sameDay =
      dateStamp(props.updated) !== '' && dateStamp(props.updated) === dateStamp(props.created)
    if (updated && !sameDay) bits.push(updated)
  }
  if (wordCount.value > 0) bits.push(`${formatCompact(wordCount.value)} words`)
  return bits
})

const rootStyle = {
  width: '100%',
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  backgroundColor: colors.paper,
  border: `2px solid ${colors.border}`,
  boxSizing: 'border-box',
  padding: '64px 88px 56px',
  position: 'relative',
  overflow: 'hidden',
} as const

// EB Garamond italic 400. The Q tail drops below the baseline, so the box keeps a wider
// inset than the roman needs and `overflow: hidden` on the root trims what hangs past it.
// The home card fills the canvas with prose, so the mark steps back: smaller and fainter,
// because a 240px italic across six paragraphs reads as a collision rather than a watermark.
const markStyle = {
  position: 'absolute',
  right: showHome.value ? '40px' : '48px',
  bottom: showHome.value ? '38px' : '50px',
  display: 'flex',
  fontFamily: serif,
  fontStyle: 'italic',
  fontWeight: 400,
  fontSize: showHome.value ? '190px' : '240px',
  lineHeight: 1,
  letterSpacing: '-0.04em',
  color: showHome.value ? 'rgba(52, 50, 44, 0.07)' : colors.mark,
  zIndex: 0,
} as const

const headingStyle = {
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  flexShrink: 0,
  position: 'relative',
  zIndex: 1,
} as const

const titleStyle = {
  display: 'block',
  width: '100%',
  overflow: 'hidden',
  fontFamily: serif,
  fontStyle: 'normal',
  fontWeight: 400,
  fontSize: '92px',
  lineHeight: 1.2,
  letterSpacing: '-0.02em',
  color: colors.title,
  lineClamp: 3,
  flexShrink: 0,
  textFit: 'none',
} as const

// The card's back face sets the summary in `font-serif text-sm text-ink leading-relaxed`:
// full ink, smaller than the title, roomy leading. Scaled up for the canvas and clamped.
const descriptionStyle = {
  display: 'block',
  width: '100%',
  marginTop: '26px',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  fontFamily: serif,
  fontStyle: 'normal',
  fontWeight: 400,
  fontSize: '38px',
  lineHeight: 1.5,
  color: colors.ink,
  lineClamp: 2,
  flexShrink: 0,
  textFit: 'none',
} as const

// The home card sets the site's opening prose in the title's tone, at a size that fits a few
// sentences, one block per paragraph so the page's own line breaks survive.
const introStyle = {
  display: 'block',
  width: '100%',
  overflow: 'hidden',
  fontFamily: serif,
  fontStyle: 'normal',
  fontWeight: 400,
  fontSize: '34px',
  lineHeight: 1.5,
  letterSpacing: '-0.01em',
  color: colors.title,
  lineClamp: 7,
  flexShrink: 0,
  textFit: 'none',
} as const

const introGapStyle = { ...introStyle, marginTop: '16px' } as const

const footerStyle = {
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  flexShrink: 0,
  position: 'relative',
  zIndex: 1,
} as const

const evergreenStyle = {
  display: 'flex',
  fontFamily: serif,
  fontStyle: 'italic',
  fontSize: '30px',
  lineHeight: 1,
  color: colors.evergreen,
  letterSpacing: '0.04em',
  marginBottom: '14px',
} as const

const metaStyle = {
  display: 'flex',
  alignItems: 'center',
  fontFamily: mono,
  fontSize: '22px',
  lineHeight: 1,
  color: colors.meta,
  letterSpacing: '0.08em',
} as const

const dotStyle = {
  display: 'flex',
  marginLeft: '14px',
  marginRight: '14px',
  opacity: 0.7,
} as const

const bitStyle = { display: 'flex' } as const
</script>

<template>
  <div :style="rootStyle">
    <div
      style="font-style: italic"
      :style="markStyle"
    >
      {{ markText }}
    </div>
    <div :style="headingStyle">
      <template v-if="showHome">
        <div
          v-for="(paragraph, index) in HOME_INTRO"
          :key="index"
          :style="index ? introGapStyle : introStyle"
        >
          {{ paragraph }}
        </div>
      </template>
      <template v-else>
        <div :style="titleStyle">
          {{ title }}
        </div>
        <div
          v-if="descriptionText"
          :style="descriptionStyle"
        >
          {{ descriptionText }}
        </div>
      </template>
    </div>
    <div :style="footerStyle">
      <div
        v-if="showEvergreen"
        style="font-style: italic"
        :style="evergreenStyle"
      >
        evergreen
      </div>
      <div
        v-if="meta.length"
        :style="metaStyle"
      >
        <template
          v-for="(bit, index) in meta"
          :key="`${index}-${bit}`"
        >
          <div
            v-if="index"
            :style="dotStyle"
          >
            ·
          </div>
          <div :style="bitStyle">
            {{ bit }}
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
