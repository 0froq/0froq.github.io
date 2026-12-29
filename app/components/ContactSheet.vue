<script setup lang="ts">
withDefaults(
  defineProps<{
    skeleton?: boolean
  }>(),
  {
    skeleton: false,
  },
)

interface ReachItem {
  id: string
  kind: InkGlyphKind
  label: string
  /** Visible handle / address in body copy. */
  handle: string
  /** External or mailto link. Empty = pending (glyph only). */
  href?: string
  /** If set, click copies this string instead of navigating. */
  copy?: string
  /** Optional margin-rail label (contact only). */
  margin?: string
}

/** Direct reach — fill href / copy / handle as needed. */
const contact: ReachItem[] = [
  {
    id: 'mail',
    kind: 'mail',
    label: 'Email',
    handle: 'sayhola@froq.me',
    href: 'mailto:sayhola@froq.me',
    margin: 'inbox',
  },
  {
    id: 'wechat',
    kind: 'wechat',
    label: 'WeChat',
    handle: '@_froq_',
    copy: '_froq_',
    margin: 'short ping',
  },
  {
    id: 'x',
    kind: 'x',
    label: 'X',
    handle: '@0froQ',
    href: 'https://x.com/0froq?s=11',
    margin: 'everything',
  },
]

/** Public find-me — add href when ready; leave empty for pending. */
const findme: ReachItem[] = [
  {
    id: 'github',
    kind: 'github',
    label: 'GitHub',
    handle: '@0froq',
    href: 'https://github.com/0froq',
  },
  {
    id: 'podcast',
    kind: 'podcast',
    label: 'Podcast (Xiaoyuzhou, 小宇宙, Chinese only for now) ',
    handle: '@ToQ',
    href: 'https://www.xiaoyuzhoufm.com/podcast/68fb1be73ffa38fac58d6bf2',
  },
  {
    id: 'instagram',
    kind: 'instagram',
    label: 'Instagram',
    handle: '@00froq',
    href: 'https://www.instagram.com/00froq',
  },
  {
    id: 'xiaohongshu',
    kind: 'xiaohongshu',
    label: 'Xiaohongshu (小红书, Chinese only for now)',
    handle: '@_froq_',
    href: 'https://www.xiaohongshu.com/user/profile/614428a8000000000201f216',
  },
  {
    id: 'bluesky',
    kind: 'bluesky',
    label: 'Bluesky',
    handle: '@fro-q.bsky.social',
    href: 'https://bsky.app/profile/fro-q.bsky.social',
  },
]

/** Project updates and chat — kept out of the public-writing / avoid-DMs list. */
const pool: ReachItem = {
  id: 'pool',
  kind: 'discord',
  label: "froQ's pool",
  handle: 'Discord',
  href: 'https://pool.froq.me',
}

const liveFindme = computed(() => findme.filter(i => i.href && i.handle))
const pendingFindme = computed(() => findme.filter(i => !i.href))

const copied = ref('')
let copyTimer: ReturnType<typeof setTimeout> | undefined

async function copyText(item: ReachItem) {
  if (!item.copy) return
  try {
    await navigator.clipboard.writeText(item.copy)
    copied.value = item.label
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = ''
    }, 1600)
  } catch {
    copied.value = ''
  }
}

onBeforeUnmount(() => {
  clearTimeout(copyTimer)
})
</script>

<template>
  <section
    v-if="skeleton"
    un-box-border
    un-mx-auto
    un-flex
    un-justify-center
    un-w="[calc(100%-3rem)] max-md:[calc(100%-2rem)]"
    un-max-w-6xl
    un-pt="[clamp(2.25rem,8vh,4.5rem)]"
    un-pb-20
  >
    <article
      class="cc-sheet border border-line/75"
      un-relative
      un-w-full
      un-max-w="[36rem]"
      un-rounded="[2px]"
      un-pt="[2rem] md:[2.4rem]"
      un-pb="[2.2rem] md:[2.6rem]"
      un-pr="[1.5rem] md:[2.8rem]"
      un-pl="[2.6rem] md:[3.6rem]"
    >
      <span
        aria-hidden="true"
        un-absolute
        un-top-0
        un-bottom-0
        un-left="[1.35rem] md:[2.1rem]"
        un-w-px
        un-bg="[color-mix(in_srgb,var(--colored-ink)_30%,transparent)]"
        un-pointer-events-none
      />
      <p
        un-m-0
        un-font-mono
        un-text="[0.62rem] muted"
        un-tracking="[0.14em]"
        un-uppercase
        un-leading-none
      >
        <SkeletonText class="w-[3.4rem] text-[0.62rem]" />
      </p>
      <h1
        un-m-0
        un-mt-5
        un-mb-5
        un-font-serif
        un-font-normal
        un-italic
        un-text="[clamp(2.4rem,7vw,3.2rem)] strong"
        un-leading="[1]"
        un-tracking-tight
      >
        <SkeletonText class="w-[9rem]" />
      </h1>

      <p
        un-m-0
        un-mb-4
        un-font-serif
        un-text="[1.28rem]"
        un-leading="[1.6]"
        un-text-pretty
      >
        <SkeletonText class="w-[94%]" />
        <SkeletonText class="w-[86%]" />
        <SkeletonText class="w-[52%]" />
      </p>
      <p
        un-m-0
        un-font-serif
        un-text="[1.02rem] muted"
        un-italic
        un-leading="[1.6]"
        un-text-pretty
      >
        <SkeletonText class="w-[90%]" />
        <SkeletonText class="w-[68%]" />
      </p>
      <p
        un-m-0
        un-mt-4
        un-font-serif
        un-text="[1.02rem] muted"
        un-italic
        un-leading="[1.6]"
        un-text-pretty
      >
        <SkeletonText class="w-[78%]" />
      </p>

      <footer
        un-mt-8
        un-flex
        un-flex-col
        un-items-start
        un-gap-4
      >
        <div
          un-flex
          un-flex-wrap
          un-items-center
          un-gap-x-5
          un-gap-y-2.5
          un-font-serif
          un-italic
          un-text="[1rem] muted"
          un-leading-snug
        >
          <span
            v-for="width in ['4.8rem', '5.6rem', '6.2rem']"
            :key="width"
            class="reach-fill"
            un-inline-flex
            un-w-fit
            un-max-w-full
            un-items-center
            un-gap="[0.45em]"
            un-px="[0.1em]"
            un-py="[0.15em]"
          >
            <SkeletonBar
              width="1.25em"
              height="1.25em"
            />
            <SkeletonText :style="{ width }" />
          </span>
          <p
            class="reach-fill"
            un-m-0
            un-inline-flex
            un-items-center
            un-gap="[0.45em]"
            un-text-muted
          >
            <SkeletonBar
              width="1.25em"
              height="1.25em"
            />
            <SkeletonText class="w-[2.5rem]" />
          </p>
        </div>
        <div
          un-flex
          un-flex-wrap
          un-gap-x-4
          un-gap-y-3
        >
          <SkeletonBar
            v-for="n in 6"
            :key="n"
            width="1.35em"
            height="1.35em"
          />
        </div>
      </footer>
    </article>
  </section>

  <section
    v-else
    un-box-border
    un-mx-auto
    un-flex
    un-justify-center
    un-w="[calc(100%-3rem)] max-md:[calc(100%-2rem)]"
    un-max-w-6xl
    un-pt="[clamp(2.25rem,8vh,4.5rem)]"
    un-pb-20
  >
    <article
      class="cc-sheet border border-line/75"
      data-enter
      :style="{ '--i': 0 }"
      un-relative
      un-w-full
      un-max-w="[36rem]"
      un-rounded="[2px]"
      un-pt="[2rem] md:[2.4rem]"
      un-pb="[2.2rem] md:[2.6rem]"
      un-pr="[1.5rem] md:[2.8rem]"
      un-pl="[2.6rem] md:[3.6rem]"
    >
      <span
        aria-hidden="true"
        un-absolute
        un-top-0
        un-bottom-0
        un-left="[1.35rem] md:[2.1rem]"
        un-w-px
        un-bg="[color-mix(in_srgb,var(--colored-ink)_30%,transparent)]"
        un-pointer-events-none
      />
      <p
        un-m-0
        un-font-mono
        un-text="[0.62rem] muted"
        un-tracking="[0.14em]"
        un-uppercase
        un-leading-none
        data-enter
        :style="{ '--i': 1 }"
      >
        UTC+8
      </p>
      <h1
        un-m-0
        un-mt-5
        un-mb-5
        un-font-serif
        un-font-normal
        un-italic
        un-text="[clamp(2.4rem,7vw,3.2rem)] strong"
        un-leading="[1]"
        un-tracking-tight
        data-enter
        :style="{ '--i': 1 }"
      >
        Contact
      </h1>

      <p
        un-m-0
        un-mb-4
        un-font-serif
        un-text="[1.28rem]"
        un-leading="[1.6]"
        un-text-pretty
        data-enter
        :style="{ '--i': 2 }"
      >
        Email for anything that needs a thread:
        <template
          v-for="(item, i) in contact"
          :key="item.id"
        >
          <a
            v-if="item.href"
            class="reach-link reach-hit ink-host"
            :href="item.href"
            data-ink="underline"
            un-inline
            un-m-0
            un-cursor-pointer
            un-border-0
            un-bg-transparent
            un-p-0
            un-font-inherit
            un-italic
            un-whitespace-nowrap
            un-text-ink
            un-decoration-none
            un-transition-colors
            un-duration-160
            un-motion-reduce:transition-none
            un-touch-manipulation
            un-hover:text-colored-ink
            :aria-label="`${item.label} ${item.handle}`"
          >
            <span aria-hidden="true">
              <InkGlyph
                :seed="`body-${item.id}`"
                :kind="item.kind"
                :label="item.label"
              />
            </span>
            <span translate="no">{{ item.handle }}</span>
          </a>
          <button
            v-else-if="item.copy"
            type="button"
            class="reach-link reach-hit ink-host"
            data-ink="underline"
            un-inline
            un-m-0
            un-cursor-pointer
            un-border-0
            un-bg-transparent
            un-p-0
            un-font-inherit
            un-italic
            un-whitespace-nowrap
            un-text-ink
            un-decoration-none
            un-transition-colors
            un-duration-160
            un-motion-reduce:transition-none
            un-touch-manipulation
            un-hover:text-colored-ink
            :aria-label="`Copy ${item.label} ${item.handle}`"
            @click="copyText(item)"
          >
            <span aria-hidden="true">
              <InkGlyph
                :seed="`body-${item.id}`"
                :kind="item.kind"
                :label="item.label"
              />
            </span>
            <span translate="no">{{ item.handle }}</span>
          </button>
          <template v-if="i === 0"> . A few lines: </template>
          <template v-else> . </template>
        </template>
        I keep UTC+8. English or Chinese is fine. Replies usually land within a day; weekends are
        slower.
      </p>
      <p
        un-m-0
        un-font-serif
        un-text="[1.02rem] muted"
        un-italic
        un-leading="[1.6]"
        un-text-pretty
        data-enter
        :style="{ '--i': 3 }"
      >
        Public writing lives on
        <template
          v-for="(item, i) in liveFindme"
          :key="item.id"
        >
          <template v-if="i > 0">
            {{ i === liveFindme.length - 1 ? ' and ' : ', ' }}
          </template>
          <a
            class="reach-link reach-hit ink-host"
            :href="item.href"
            rel="noreferrer"
            target="_blank"
            data-ink="underline"
            un-inline
            un-m-0
            un-cursor-pointer
            un-border-0
            un-bg-transparent
            un-p-0
            un-font-inherit
            un-italic
            un-whitespace-normal
            un-text-ink
            un-decoration-none
            un-transition-colors
            un-duration-160
            un-motion-reduce:transition-none
            un-touch-manipulation
            un-sm:whitespace-nowrap
            un-hover:text-colored-ink
            :aria-label="`${item.label} ${item.handle}`"
          >
            <span aria-hidden="true">
              <InkGlyph
                :seed="`body-${item.id}`"
                :kind="item.kind"
                :label="item.label"
              />
            </span>
            <span translate="no">{{ item.label }}</span>
          </a> </template
        >. If not necessary, avoid DMs on these.
      </p>
      <p
        un-m-0
        un-mt-4
        un-font-serif
        un-text="[1.02rem] muted"
        un-italic
        un-leading="[1.6]"
        un-text-pretty
        data-enter
        :style="{ '--i': 4 }"
      >
        Project updates and chat happen in
        <a
          class="reach-link reach-hit ink-host"
          :href="pool.href"
          rel="noreferrer"
          target="_blank"
          data-ink="underline"
          un-inline
          un-m-0
          un-cursor-pointer
          un-border-0
          un-bg-transparent
          un-p-0
          un-font-inherit
          un-italic
          un-whitespace-nowrap
          un-text-ink
          un-decoration-none
          un-transition-colors
          un-duration-160
          un-motion-reduce:transition-none
          un-touch-manipulation
          un-hover:text-colored-ink
          :aria-label="`${pool.label} ${pool.handle}`"
        >
          <span aria-hidden="true">
            <InkGlyph
              :seed="`body-${pool.id}`"
              :kind="pool.kind"
              :label="pool.label"
            />
          </span>
          <span translate="no">{{ pool.label }}</span> </a
        >.
      </p>
      <p
        v-if="copied"
        un-mt-4
        un-mb-0
        un-font-mono
        un-text="xs muted"
        un-tracking-wide
        aria-live="polite"
      >
        {{ copied }} copied.
      </p>

      <footer
        un-mt-8
        un-flex
        un-flex-col
        un-items-start
        un-gap-4
      >
        <div
          un-flex
          un-flex-wrap
          un-items-center
          un-gap-x-5
          un-gap-y-2.5
          un-font-serif
          un-italic
          un-text="[1rem] muted"
          un-leading-snug
          data-enter
          :style="{ '--i': 5 }"
        >
          <template
            v-for="item in contact"
            :key="`m-${item.id}`"
          >
            <a
              v-if="item.href"
              class="reach-fill reach-hit ink-host"
              :href="item.href"
              data-ink="underline"
              un-inline-flex
              un-w-fit
              un-max-w-full
              un-items-center
              un-gap="[0.45em]"
              un-m-0
              un-cursor-pointer
              un-border-0
              un-bg-transparent
              un-px="[0.1em]"
              un-py="[0.15em]"
              un-font-inherit
              un-italic
              un-decoration-none
              un-transition-colors
              un-duration-160
              un-motion-reduce:transition-none
              un-touch-manipulation
              un-hover:text-colored-ink
              :aria-label="`${item.label} ${item.handle}`"
            >
              <span
                un-inline-flex
                un-h="[1.25em]"
                un-w="[1.25em]"
                un-shrink-0
                un-leading-none
                aria-hidden="true"
              >
                <InkGlyph
                  :seed="`margin-${item.id}`"
                  :kind="item.kind"
                  :label="item.label"
                />
              </span>
              <span>{{ item.margin || item.label }}</span>
            </a>
            <button
              v-else-if="item.copy"
              type="button"
              class="reach-fill reach-hit ink-host"
              data-ink="underline"
              un-inline-flex
              un-w-fit
              un-max-w-full
              un-items-center
              un-gap="[0.45em]"
              un-m-0
              un-cursor-pointer
              un-border-0
              un-bg-transparent
              un-px="[0.1em]"
              un-py="[0.15em]"
              un-font-inherit
              un-italic
              un-decoration-none
              un-transition-colors
              un-duration-160
              un-motion-reduce:transition-none
              un-touch-manipulation
              un-hover:text-colored-ink
              :aria-label="`Copy ${item.label} ${item.handle}`"
              @click="copyText(item)"
            >
              <span
                un-inline-flex
                un-h="[1.25em]"
                un-w="[1.25em]"
                un-shrink-0
                un-leading-none
                aria-hidden="true"
              >
                <InkGlyph
                  :seed="`margin-${item.id}`"
                  :kind="item.kind"
                  :label="item.label"
                />
              </span>
              <span>{{ item.margin || item.label }}</span>
            </button>
          </template>

          <p
            class="reach-fill"
            un-m-0
            un-inline-flex
            un-items-center
            un-gap="[0.45em]"
            un-text-muted
          >
            <span
              un-inline-flex
              un-h="[1.25em]"
              un-w="[1.25em]"
              un-shrink-0
              un-leading-none
              aria-hidden="true"
            >
              <InkGlyph
                seed="margin-clock"
                kind="clock"
                label="Timezone"
              />
            </span>
            <span>UTC+8</span>
          </p>
        </div>

        <div
          un-flex
          un-flex-wrap
          un-gap-x-4
          un-gap-y-3
          data-enter
          :style="{ '--i': 6 }"
        >
          <a
            v-for="item in liveFindme"
            :key="`g-${item.id}`"
            class="reach-fill reach-hit ink-host"
            :href="item.href"
            rel="noreferrer"
            target="_blank"
            data-ink="underline"
            un-inline-flex
            un-h="[1.35em]"
            un-w="[1.35em]"
            un-text-colored-ink
            un-decoration-none
            :aria-label="`${item.label} ${item.handle}`"
          >
            <InkGlyph
              :seed="`margin-${item.id}`"
              :kind="item.kind"
              :label="item.label"
            />
          </a>
          <a
            class="reach-fill reach-hit ink-host"
            :href="pool.href"
            rel="noreferrer"
            target="_blank"
            data-ink="underline"
            un-inline-flex
            un-h="[1.35em]"
            un-w="[1.35em]"
            un-text-colored-ink
            un-decoration-none
            :aria-label="`${pool.label} ${pool.handle}`"
          >
            <InkGlyph
              :seed="`margin-${pool.id}`"
              :kind="pool.kind"
              :label="pool.label"
            />
          </a>
          <span
            v-for="item in pendingFindme"
            :key="`p-${item.id}`"
            class="reach-fill reach-hit"
            un-inline-flex
            un-h="[1.35em]"
            un-w="[1.35em]"
            un-pointer-events-none
            un-text-colored-ink
            un-opacity-45
            :aria-label="`${item.label} handle pending`"
          >
            <InkGlyph
              :seed="`margin-${item.id}`"
              :kind="item.kind"
              :label="item.label"
            />
          </span>
        </div>
      </footer>
    </article>
  </section>
</template>

<style scoped>
.cc-sheet {
  --ct-sheet: light-dark(#fcfaf5, #19191a);
  background: var(--ct-sheet);
  box-shadow:
    0 1px 2px light-dark(rgb(0 0 0 / 0.08), rgb(0 0 0 / 0.5)),
    0 16px 30px -14px light-dark(rgb(0 0 0 / 0.25), rgb(0 0 0 / 0.8));
  transform: rotate(-0.35deg);
}

.reach-link > [aria-hidden='true'] {
  display: inline-block;
  width: 0.78em;
  height: 0.78em;
  margin-right: 0.28em;
  vertical-align: -0.18em;
  line-height: 0;
  overflow: visible;
}

@supports (width: 1cap) {
  .reach-link > [aria-hidden='true'] {
    width: 1.15cap;
    height: 1.15cap;
    vertical-align: -0.26cap;
  }
}

.reach-link,
.reach-fill {
  font: inherit;
  -webkit-tap-highlight-color: transparent;
}

.reach-link :deep(.ink-glyph),
.reach-link :deep(.ink-glyph svg),
.reach-fill :deep(.ink-glyph),
.reach-fill :deep(.ink-glyph svg) {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
