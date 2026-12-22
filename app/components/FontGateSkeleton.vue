<script setup lang="ts">
const route = useRoute()

const kind = computed(() => {
  const path = route.path.replace(/\/+$/, '') || '/'
  if (path === '/') return 'home'
  if (path === '/essays') return 'essays'
  if (path === '/cabinet') return 'cabinet'
  if (path === '/manuscript') return 'manuscript'
  if (path === '/tags') return 'tags'
  if (path.startsWith('/tags/')) return 'tag'
  if (/^\/(?:essays|manuscript|cabinet)\/.+/.test(path)) return 'article'
  if (path === '/contact') return 'contact'
  if (path === '/cv' || path.startsWith('/cv/')) return 'cv'
  return 'plain'
})

const essayWidths = ['58%', '74%', '66%', '52%', '79%', '61%', '48%', '70%', '56%']
const cabinetRows = [
  ['42%', '88%', '64%'],
  ['54%', '82%', '58%'],
  ['38%', '90%', '70%'],
  ['48%', '76%', '52%'],
]
const articleMeta = ['4.5rem', '4rem', '3.5rem', '4.4rem']
const plainLines = ['94%', '88%', '96%', '91%', '84%', '90%', '70%']
const articleParas = [
  ['94%', '78%'],
  ['96%', '90%', '64%'],
  ['92%', '86%', '70%', '46%'],
]
const tagEntryWidths = [
  ['54%', '86%'],
  ['38%', '74%'],
  ['62%', '90%'],
  ['45%', '78%'],
  ['50%', '84%'],
  ['34%', '68%'],
]
const cloudBlobs = [
  [50, 48, 18, 8],
  [36, 30, 14, 7],
  [64, 29, 15, 7],
  [24, 46, 12, 6],
  [76, 47, 11, 6],
  [37, 64, 16, 7],
  [62, 66, 14, 6],
  [49, 19, 10, 5],
  [50, 79, 17, 6],
  [21, 62, 9, 5],
  [79, 63, 10, 5],
  [16, 36, 8, 5],
  [84, 35, 8, 5],
  [30, 18, 8, 4],
  [70, 17, 9, 4],
  [29, 83, 8, 4],
  [69, 84, 10, 4],
  [12, 50, 7, 4],
  [88, 52, 7, 4],
]
</script>

<template>
  <div class="sk-page">
    <!-- Home: big signature, prose left, rooms right -->
    <template v-if="kind === 'home'">
      <div class="sk-home">
        <span class="sk sk-home__mark" />
        <div class="sk-home__body">
          <div class="sk-home__text">
            <span
              v-for="(w, i) in ['86%', '74%', '92%', '66%']"
              :key="i"
              class="sk"
              :style="{ width: w }"
            />
          </div>
          <div class="sk-home__side flex flex-col max-md:hidden">
            <div
              v-for="i in 4"
              :key="i"
              class="sk-home__link"
            >
              <span class="sk sk-line sk-line--title" />
              <span class="sk sk-line" />
              <span class="sk sk-line sk-line--short" />
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Essays / cabinet hub lists -->
    <template v-else-if="kind === 'essays' || kind === 'cabinet'">
      <span class="sk-sig sk" />
      <div class="sk-hub">
        <div class="sk-hub__list pt-11 pr-4 pb-8 pl-12 max-md:pl-0">
          <template v-if="kind === 'essays'">
            <div
              v-for="(w, i) in essayWidths"
              :key="i"
              class="sk-hub__row"
            >
              <span
                class="sk sk-row-title"
                :style="{ width: w }"
              />
              <span class="sk sk-row-date" />
            </div>
          </template>
          <template v-else>
            <div
              v-for="(row, i) in cabinetRows"
              :key="i"
              class="sk-cabinet-row"
            >
              <div class="sk-hub__row">
                <span
                  class="sk sk-row-title"
                  :style="{ width: row[0] }"
                />
                <span class="sk sk-row-date" />
              </div>
              <span class="sk sk-cabinet-rule" />
              <span
                class="sk sk-row-line"
                :style="{ width: row[1] }"
              />
              <span
                class="sk sk-row-line"
                :style="{ width: row[2] }"
              />
            </div>
          </template>
        </div>
      </div>
    </template>

    <!-- Manuscript: giant months, calendar grid, peek card -->
    <template v-else-if="kind === 'manuscript'">
      <span class="sk-sig sk" />
      <div class="sk-wheel gap-10 max-md:flex-col max-md:gap-6">
        <div class="sk-wheel__months flex flex-col items-end max-md:items-start">
          <span class="sk sk-wheel__year" />
          <span class="sk sk-wheel__month sk-wheel__month--one" />
          <span class="sk sk-wheel__month sk-wheel__month--two" />
        </div>
        <div class="sk-wheel__grid grid max-md:hidden">
          <span
            v-for="n in 35"
            :key="n"
            class="sk sk-wheel__cell"
          />
        </div>
        <div class="sk-wheel__card max-lg:hidden" />
      </div>
    </template>

    <!-- Tags index: header + circular word cloud -->
    <template v-else-if="kind === 'tags'">
      <span class="sk-sig sk" />
      <div class="sk-tags">
        <div class="sk-tags__head">
          <div class="sk-tags__mark">
            <span class="sk sk-tags__hash" />
            <span class="sk sk-tags__title" />
          </div>
          <span class="sk sk-tags__count" />
        </div>
        <div class="sk-tags__cloud">
          <span
            v-for="(blob, i) in cloudBlobs"
            :key="i"
            class="sk sk-tags__word"
            :style="{
              left: `${blob[0]}%`,
              top: `${blob[1]}%`,
              width: `${blob[2]}%`,
              height: `${blob[3]}%`,
            }"
          />
        </div>
      </div>
    </template>

    <!-- Tag detail: sidebar + entries -->
    <template v-else-if="kind === 'tag'">
      <span class="sk-sig sk" />
      <div class="sk-tag">
        <div
          class="sk-tag__grid grid grid-cols-[minmax(15rem,18rem)_minmax(0,1fr)] gap-20 max-md:grid-cols-1"
        >
          <aside class="sk-tag__side max-md:pb-4">
            <span class="sk sk-tag__back" />
            <span class="sk sk-tag__name" />
            <span class="sk sk-tag__meta" />
            <span class="sk sk-tag__meta sk-tag__meta--short" />
          </aside>
          <div class="sk-tag__entries">
            <div
              v-for="(row, i) in tagEntryWidths"
              :key="i"
              class="sk-tag__entry"
            >
              <div class="sk-tag__entry-head">
                <span
                  class="sk sk-row-title"
                  :style="{ width: row[0] }"
                />
                <span class="sk sk-row-date" />
              </div>
              <span
                class="sk sk-row-line"
                :style="{ width: row[1] }"
              />
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Article pages: vertical meta, headings, figures and left TOC ticks -->
    <template v-else-if="kind === 'article'">
      <div class="sk-topbar">
        <span class="sk sk-topbar__back" />
      </div>
      <div class="sk-toc">
        <span
          v-for="n in 7"
          :key="n"
          class="sk sk-toc__tick"
        />
      </div>
      <div class="sk-article">
        <div
          class="mx-auto flex w-[min(50rem,calc(100%-2*var(--gutter)))] flex-col max-md:w-[min(50rem,calc(100%-2rem))] lg:w-[min(62.5rem,calc(100%-2*var(--gutter)))]"
        >
          <div class="sk-article__mast">
            <span class="sk sk-article__title" />
            <div class="sk-article__info">
              <div class="sk-article__meta">
                <span
                  v-for="(w, i) in articleMeta"
                  :key="i"
                  class="sk sk-article__meta-row"
                  :style="{ width: w }"
                />
              </div>
              <span class="sk sk-article__tagrule" />
              <div class="sk-article__tags">
                <span class="sk sk-tag-mark" />
                <span class="sk sk-tag-word" />
              </div>
            </div>
          </div>
          <div class="sk-article__prose">
            <div class="sk-article__para">
              <span
                v-for="(w, i) in articleParas[0]"
                :key="i"
                class="sk sk-paragraph-line"
                :style="{ width: w }"
              />
            </div>
            <span class="sk sk-article__rule" />
            <span class="sk sk-article__heading" />
            <div class="sk-article__para">
              <span
                v-for="(w, i) in articleParas[1]"
                :key="i"
                class="sk sk-paragraph-line"
                :style="{ width: w }"
              />
            </div>
            <div class="sk sk-article__figure" />
            <div class="sk-article__para">
              <span
                v-for="(w, i) in articleParas[2]"
                :key="i"
                class="sk sk-paragraph-line"
                :style="{ width: w }"
              />
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Contact -->
    <template v-else-if="kind === 'contact'">
      <div class="sk-topbar">
        <span class="sk sk-topbar__back" />
      </div>
      <div class="sk-contact">
        <div
          class="sk-contact__grid grid grid-cols-[minmax(0,1fr)_14rem] gap-18 max-md:grid-cols-1"
        >
          <div class="sk-contact__text">
            <span class="sk sk-contact__title" />
            <span class="sk sk-contact__rule" />
            <div
              v-for="i in 3"
              :key="i"
              class="sk-contact__para"
            >
              <span class="sk sk-paragraph-line sk-paragraph-line--wide" />
              <span class="sk sk-paragraph-line" />
              <span class="sk sk-paragraph-line sk-paragraph-line--short" />
            </div>
          </div>
          <div class="sk-contact__links flex flex-col max-md:hidden">
            <span
              v-for="n in 5"
              :key="n"
              class="sk sk-contact__link"
            />
          </div>
        </div>
      </div>
    </template>

    <!-- CV sheet -->
    <template v-else-if="kind === 'cv'">
      <div class="sk-topbar">
        <span class="sk sk-topbar__back" />
        <div class="sk-topbar__tools">
          <span class="sk sk-line sk-line--tiny" />
          <span class="sk sk-line sk-line--tiny" />
          <span class="sk sk-line sk-line--tiny" />
        </div>
      </div>
      <div class="sk-cv">
        <div class="sk-cv__sheet">
          <div class="sk-cv__head">
            <div class="sk-cv__intro">
              <span class="sk sk-cv__logo" />
              <span class="sk sk-paragraph-line sk-paragraph-line--wide" />
              <span class="sk sk-paragraph-line" />
            </div>
            <div class="sk-cv__now flex flex-col max-md:hidden">
              <span class="sk sk-cv__now-title" />
              <span class="sk sk-line" />
              <span class="sk sk-line sk-line--short" />
              <span class="sk sk-line" />
            </div>
          </div>
          <span class="sk sk-cv__rule" />
          <div
            v-for="i in 3"
            :key="i"
            class="sk-cv__section"
          >
            <span class="sk sk-cv__section-title" />
            <span class="sk sk-paragraph-line sk-paragraph-line--wide" />
            <span class="sk sk-paragraph-line" />
          </div>
        </div>
      </div>
    </template>

    <!-- Fallback for other pages -->
    <template v-else>
      <span class="sk-sig sk" />
      <div class="sk-plain">
        <span class="sk sk-article__title" />
        <div class="sk-article__lines">
          <span
            v-for="(w, i) in plainLines"
            :key="i"
            class="sk sk-paragraph-line"
            :style="{ width: w }"
          />
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.sk-page {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.sk {
  display: block;
  border-radius: 2px;
  background: color-mix(in srgb, var(--ink) 9%, transparent);
  animation: sk-pulse 1.2s ease-in-out infinite alternate;
}

.sk-sig {
  position: absolute;
  top: 1rem;
  left: var(--gutter);
  width: 50px;
  height: 33px;
}

.sk-line {
  height: 0.45rem;
  width: 7.5rem;
}

.sk-line--title {
  height: 1.1rem;
  width: 5.5rem;
}

.sk-line--short {
  width: 5rem;
}

.sk-line--tiny {
  width: 4.5rem;
  height: 0.4rem;
}

.sk-row-title {
  height: 1.35rem;
  max-width: 100%;
}

.sk-row-date {
  width: 4.5rem;
  height: 0.45rem;
}

.sk-row-line {
  height: 0.45rem;
}

/* Home */
.sk-home {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 2.75rem;
  padding: 2.5rem var(--gutter);
}

.sk-home__mark {
  width: clamp(80px, 14vw, 140px);
  height: clamp(52px, 9.2vw, 92px);
}

.sk-home__body {
  display: flex;
  gap: 4rem;
  width: min(80rem, 100%);
  margin: 0 auto;
  flex: 1;
}

.sk-home__text {
  display: flex;
  flex: 1;
  max-width: 36em;
  flex-direction: column;
  gap: 1.1rem;
  padding-top: 2rem;
}

.sk-home__text .sk {
  height: 0.75rem;
}

.sk-home__side {
  width: 15rem;
  gap: 1.8rem;
  padding-top: 1.4rem;
}

.sk-home__link {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

/* Hub lists */
.sk-hub {
  position: absolute;
  inset: calc(var(--site-chrome) + 2.5rem) 0 var(--site-footer);
  padding: 0 var(--gutter);
}

.sk-hub__list {
  display: flex;
  width: min(44rem, 100%);
  flex-direction: column;
  gap: 1.55rem;
}

.sk-hub__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 2rem;
}

.sk-cabinet-row {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  margin-bottom: 1.15rem;
}

.sk-cabinet-rule {
  width: 2.5rem;
  height: 1px;
}

/* Manuscript wheel */
.sk-wheel {
  position: absolute;
  inset: calc(var(--site-chrome) + 2.5rem) 0 var(--site-footer);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 var(--gutter);
}

.sk-wheel__months {
  gap: 1.15rem;
}

.sk-wheel__year {
  width: 21rem;
  height: 4.6rem;
}

.sk-wheel__month {
  height: 3.8rem;
}

.sk-wheel__month--one {
  width: 12rem;
}

.sk-wheel__month--two {
  width: 9rem;
  height: 3.2rem;
}

.sk-wheel__grid {
  grid-template-columns: repeat(7, 1.35rem);
  gap: 0.35rem;
}

.sk-wheel__cell {
  width: 1.35rem;
  height: 1.35rem;
  border-radius: 1px;
}

.sk-wheel__card {
  width: 16rem;
  height: 9rem;
  border: 1px solid color-mix(in srgb, var(--line) 70%, transparent);
  border-radius: 3px;
  background: color-mix(in srgb, var(--ink) 5%, transparent);
  transform: rotate(-2deg);
  animation: none;
}

/* Tags */
.sk-tags {
  position: absolute;
  inset: calc(var(--site-chrome) + 2.5rem) 0 var(--site-footer);
  padding: 0 var(--gutter);
}

.sk-tags__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
}

.sk-tags__mark {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.sk-tags__hash {
  width: 2.05rem;
  height: 2.05rem;
}

.sk-tags__title {
  width: 5.2rem;
  height: 2rem;
}

.sk-tags__count {
  width: 7.5rem;
  height: 0.5rem;
  margin-bottom: 0.35rem;
}

.sk-tags__cloud {
  position: relative;
  width: min(100%, 35rem, calc(100dvh - 18rem));
  aspect-ratio: 1;
  margin: 1.75rem auto 0;
}

.sk-tags__word {
  position: absolute;
  transform: translate(-50%, -50%);
  border-radius: 3px;
}

/* Tag detail */
.sk-tag {
  position: absolute;
  inset: calc(var(--site-chrome) + 1.5rem) 0 0;
  padding: 1.25rem var(--gutter) 0;
  overflow: hidden;
}

.sk-tag__grid {
}

.sk-tag__side {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.sk-tag__back {
  width: 3.2rem;
  height: 0.8rem;
  margin-bottom: 1.5rem;
}

.sk-tag__name {
  width: 10rem;
  height: 4rem;
  margin-bottom: 1.2rem;
}

.sk-tag__meta {
  width: 6.2rem;
  height: 0.45rem;
}

.sk-tag__meta--short {
  width: 4.8rem;
}

.sk-tag__entries {
  display: flex;
  flex-direction: column;
  gap: 1.4rem;
  padding-bottom: 4rem;
}

.sk-tag__entry {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.sk-tag__entry-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 2rem;
}

/* Article / plain */
.sk-topbar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: var(--site-chrome);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--gutter);
  border-bottom: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
}

.sk-topbar__back {
  width: 4.2rem;
  height: 0.65rem;
}

.sk-topbar__tools {
  display: flex;
  gap: 1rem;
}

.sk-plain {
  position: absolute;
  inset: var(--site-chrome) 0 0;
  padding: 3rem var(--gutter) 0;
  overflow: hidden;
}

.sk-plain .sk-article__title {
  margin-bottom: 1.8rem;
}

.sk-toc {
  position: absolute;
  top: 33.333%;
  left: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.sk-toc__tick {
  width: 0.85rem;
  height: 2px;
}

.sk-toc__tick:nth-child(3n + 1) {
  width: 1.15rem;
}

.sk-article {
  position: absolute;
  inset: var(--site-chrome) 0 0;
  padding: 2rem 0 0;
  overflow: hidden;
}

.sk-article__mast {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: clamp(1.5rem, 3vw, 2.25rem);
  margin-bottom: 2.5rem;
}

.sk-article__title {
  width: 52%;
  height: clamp(1.85rem, 3.6vw, 2.75rem);
}

.sk-article__info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.85rem;
}

.sk-article__meta {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.sk-article__meta-row {
  height: 0.45rem;
}

.sk-article__tagrule {
  width: 2.25rem;
  height: 1px;
}

.sk-article__tags {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

.sk-tag-mark {
  width: 0.65rem;
  height: 0.65rem;
}

.sk-tag-word {
  width: 3.2rem;
  height: 0.5rem;
}

.sk-article__prose {
  display: flex;
  width: 100%;
  max-width: 50rem;
  flex-direction: column;
  gap: 1.35rem;
}

.sk-article__para {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.sk-paragraph-line {
  height: 0.62rem;
  width: 88%;
}

.sk-article__rule {
  width: 6rem;
  height: 1px;
  margin: 0.45rem auto;
}

.sk-article__heading {
  width: 46%;
  height: 1.55rem;
}

.sk-article__figure {
  width: 78%;
  aspect-ratio: 1.9;
  border-radius: 2px;
}

/* Contact */
.sk-contact {
  position: absolute;
  inset: var(--site-chrome) 0 0;
  padding: 3rem var(--gutter) 0;
}

.sk-contact__grid {
}

.sk-contact__text {
  display: flex;
  max-width: 38rem;
  flex-direction: column;
  gap: 1rem;
}

.sk-contact__title {
  width: 8rem;
  height: 2.6rem;
}

.sk-contact__rule {
  width: 4.5rem;
  height: 1px;
}

.sk-contact__para {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  margin-top: 1.1rem;
}

.sk-contact__links {
  gap: 1.55rem;
  padding-top: 1rem;
}

.sk-contact__link {
  width: 7.5rem;
  height: 0.85rem;
}

/* CV */
.sk-cv {
  position: absolute;
  inset: var(--site-chrome) 0 0;
  padding: 1.5rem var(--gutter) 0;
  overflow: hidden;
}

.sk-cv__sheet {
  display: flex;
  width: min(52rem, 100%);
  height: calc(100% - 1.5rem);
  margin: 0 auto;
  flex-direction: column;
  gap: 2rem;
  padding: 3rem;
  border: 1px solid color-mix(in srgb, var(--line) 70%, transparent);
}

.sk-cv__head {
  display: flex;
  gap: 3rem;
}

.sk-cv__intro {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1rem;
}

.sk-cv__logo {
  width: 8rem;
  height: 5rem;
  margin-bottom: 0.5rem;
}

.sk-cv__now {
  width: 12rem;
  gap: 0.8rem;
  padding-top: 1rem;
}

.sk-cv__now-title {
  width: 6rem;
  height: 0.8rem;
  margin-bottom: 0.6rem;
}

.sk-cv__rule {
  width: 100%;
  height: 1px;
}

.sk-cv__section {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.sk-cv__section-title {
  width: 7rem;
  height: 1rem;
}

.sk-paragraph-line,
.sk-article__title,
.sk-tag__name,
.sk-home__mark,
.sk-wheel__year,
.sk-wheel__month,
.sk-tags__title,
.sk-contact__title,
.sk-cv__logo {
  max-width: 100%;
}

@keyframes sk-pulse {
  from {
    opacity: 0.55;
  }
  to {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sk {
    animation: none;
  }
}
</style>
