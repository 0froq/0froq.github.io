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

const plainLines = ['94%', '88%', '96%', '91%', '84%', '90%', '70%']
const skeletonEntry: LayerEntry = { path: '/', title: '' }
const tagName = computed(() => {
  const raw = route.params.tag
  return Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? '')
})
const homeRoutes = [
  ...publicationSections.map(section => ({
    to: `/${section.slug}`,
    label: section.label,
    note: section.note,
    ink: section.ink,
  })),
  {
    to: 'https://gallery.froq.me',
    label: 'Gallery',
    note: '',
    ink: 'underline' as const,
  },
]
</script>

<template>
  <div class="sk-page">
    <!-- Home -->
    <template v-if="kind === 'home'">
      <HomeSheet
        :routes="homeRoutes"
        skeleton
      />
    </template>

    <!-- Hub lists -->
    <template v-else-if="kind === 'essays'">
      <span class="sk-sig sk" />
      <PublicationEssaysIndex
        :items="[]"
        skeleton
      />
    </template>
    <template v-else-if="kind === 'cabinet'">
      <span class="sk-sig sk" />
      <PublicationCabinetIndex
        :items="[]"
        skeleton
      />
    </template>

    <!-- Manuscript wheel -->
    <template v-else-if="kind === 'manuscript'">
      <span class="sk-sig sk" />
      <PublicationManuscriptIndex
        :items="[]"
        skeleton
      />
    </template>

    <!-- Tags index -->
    <template v-else-if="kind === 'tags'">
      <span class="sk-sig sk" />
      <PublicationTagIndex
        :items="[]"
        skeleton
      />
    </template>

    <!-- Tag detail -->
    <template v-else-if="kind === 'tag'">
      <span class="sk-sig sk" />
      <PublicationTagDetail
        :tag="tagName"
        :entries="[]"
        skeleton
      />
    </template>

    <!-- Article pages: reuse the reading layout and prose elements -->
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
        <IssueReading
          :entry="skeletonEntry"
          skeleton
        >
          <div aria-hidden="true">
            <p>
              <SkeletonText class="w-[94%]" />
              <SkeletonText class="w-[78%]" />
            </p>
            <div
              role="separator"
              un-flex
              un-h-2
              un-items-center
              un-justify-center
              un-my-12
              un-text-muted
            >
              <span class="sk sk-article__rule" />
            </div>
            <p>
              <SkeletonText class="w-[46%]" />
            </p>
            <h2>
              <SkeletonText class="w-[42%]" />
            </h2>
            <p>
              <SkeletonText class="w-[96%]" />
              <SkeletonText class="w-[90%]" />
              <SkeletonText class="w-[64%]" />
            </p>
            <p>
              <figure class="prose-figure">
                <span class="sk sk-article__figure" />
              </figure>
            </p>
            <p>
              <SkeletonText class="w-[92%]" />
              <SkeletonText class="w-[86%]" />
              <SkeletonText class="w-[70%]" />
              <SkeletonText class="w-[46%]" />
            </p>
            <h2>
              <SkeletonText class="w-[36%]" />
            </h2>
            <p>
              <SkeletonText class="w-[94%]" />
              <SkeletonText class="w-[88%]" />
              <SkeletonText class="w-[72%]" />
              <SkeletonText class="w-[52%]" />
            </p>
          </div>
        </IssueReading>
      </div>
    </template>

    <!-- Contact -->
    <template v-else-if="kind === 'contact'">
      <div class="sk-topbar">
        <span class="sk sk-topbar__back" />
      </div>
      <div class="sk-main">
        <ContactSheet skeleton />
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
      <div class="sk-main">
        <CvSheet skeleton />
      </div>
    </template>

    <!-- Fallback for other pages -->
    <template v-else>
      <span class="sk-sig sk" />
      <div class="sk-plain">
        <span class="sk sk-plain__title" />
        <div class="sk-plain__lines">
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
  z-index: 50;
  width: 50px;
  height: 33px;
  pointer-events: none;
}

.sk-line {
  width: 7.5rem;
  height: 0.45rem;
}

.sk-line--tiny {
  width: 4.5rem;
  height: 0.4rem;
}

.sk-topbar {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  display: flex;
  height: var(--site-chrome);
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

.sk-main {
  position: absolute;
  inset: var(--site-chrome) 0 0;
  padding: 0 var(--gutter);
  overflow: hidden;
}

.sk-article {
  position: absolute;
  inset: var(--site-chrome) 0 0;
  overflow: hidden;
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

.sk-article__rule {
  width: 7.5rem;
  height: 2px;
}

.sk-article__figure {
  display: block;
  width: 100%;
  aspect-ratio: 3124 / 1664;
  border-radius: 2px;
}

.sk-plain {
  position: absolute;
  inset: var(--site-chrome) 0 0;
  padding: 3rem var(--gutter) 0;
  overflow: hidden;
}

.sk-plain__title {
  width: 52%;
  max-width: 100%;
  height: clamp(1.85rem, 3.6vw, 2.75rem);
  margin-bottom: 1.8rem;
}

.sk-plain__lines {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.sk-paragraph-line {
  width: 88%;
  max-width: 100%;
  height: 0.62rem;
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
