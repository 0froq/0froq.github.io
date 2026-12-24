<script setup lang="ts">
useSeoMeta({
  title: 'Stack',
  ogTitle: 'Stack',
  twitterTitle: 'Stack',
  description: 'Tools and practices I use.',
  ogDescription: 'Tools and practices I use.',
  twitterDescription: 'Tools and practices I use.',
})

type Level = 'fluent' | 'daily' | 'used' | 'learning' | 'curious'

interface StackTool {
  name: string
  story: string
  joke?: boolean
}

const groups: {
  level: Level
  label: string
  tools: StackTool[]
}[] = [
  {
    level: 'fluent',
    label: 'Fluent',
    tools: [
      {
        name: 'Markdown',
        story: `
          I first picked up Markdown in my 1st year of university,
          for writing, publishing and an unhealthy fascination with PKM.
          Years of Obsidian, Typora, and web work later,
          I'm comfortable not only with the syntax itself,
          but also with GFM, CommonMark and the wider MD tooling ecosystem.
        `,
      },
      {
        name: 'Keyboard Layouts',
        story: `
          I stopped collecting keyboards fairly quickly after
          discovering split 40% layouts;
          the rabbit hole I stayed in was mapping.
          Colemak-DH, Home Row Mods, layers and combos are now muscle memory,
          backed by a fairly opinionated system
          for where keys and symbols should be.
        `,
      },
      {
        name: '3×3 Cube Speed-solving',
        story: `
          I spent a mildly unreasonable part of my middle school years
          speed-solving the 3×3 cubes, with a 10s PB and 18s Ao5 at my peak.
          I also managed to drag most of my class into cubing for a while,
          which may be my earliest documented case of accidental community building.
        `,
        joke: true,
      },
    ],
  },
  {
    level: 'daily',
    label: 'Daily',
    tools: [
      {
        name: 'Vue.js',
        story: `
          Vue 3 was my entrance into frontend development:
          I found it while trying to build a personal site,
          before I properly knew JavaScript or HTML.
          Since then I've used Vue for everything from personal projects
          to coursework that probably shouldn't have been done in web dev.
        `,
      },
      {
        name: 'TypeScript',
        story: `
          I moved from JavaScript to TypeScript
          because I simply prefer software to tell me when I'm wrong.
          It is now the default for almost every project I start;
          I'm comfortable writing application code with it,
          while still learning how to design elegant generic
          and type-level APIs instead of merely satisfying the checker.
        `,
      },
      {
        name: 'CSS/UnoCSS',
        story: `
          CSS actually predates JavaScript in my own timeline:
          I first used SCSS to build an Obsidian theme
          before I started frontend development properly.
          These day I'm comfortable with responsive layouts, Flexbox,
          Grid and the usual pseudo-elements and states,
          while UnoCSS has become the layer I reach for most often
          when actually building interfaces.
        `,
      },
      {
        name: 'Git',
        story: `
          I used to do almost everything in Git manually from the CLI,
          including hunk-level staging and the occasional reset,
          revert or cherry-pick.
          These days I delegate more of the mechanical work to AI agents,
          but the workflow is still mine: atomic conventional commits,
          and a strong dislike of using \`chore\` as a drawer
          for changes nobody bothered to classify.
        `,
      },
      {
        name: 'Neovim',
        story: `
          I moved from VS Code to Neovim after getting tired of
          performance issues and moving my hands away from the home row
          just to navigate text.
          My config eventually grew into its own ecosystem,
          including a small plugin called \`headup.nvim\`;
          I currently write most code in Cursor
          for the AI layer,
          but Neovim is still the editing model I actually prefer.
        `,
      },
      {
        name: 'AI Agents',
        story: `
          I've watched coding with AI evolve from copying errors into ChatGPT,
          through Tab completion and Copilot,
          into agents that can operate on entire repos.
          I now maintain my own prompts, commands and agent instructions,
          and have experimented with various harnesses,
          multi-agent orchestration and cross-session workflows;
          I understand the user-facing layer much better than the internals,
          and that boundary is something I'm still pushing on.
        `,
      },
      {
        name: 'Scraps',
        story: `
          Scraps exist because I once designed knowledge systems so elaborate
          that putting information into them became work.
          This is the opposite: thoughts, fragments and sometime
          completely useless words are allowed to exist without category,
          a future purpose or even the expectation that I will ever read them.
        `,
        joke: true,
      },
      {
        name: 'Deep Work',
        story: `
          I strongly prefer keeping one context loaded for hours at a time.
          A 6-hour session often feels cheaper than being interrupted twice;
          the expensive part is reconstructing the mental state
          after it has been evicted.
        `,
        joke: true,
      },
    ],
  },
  {
    level: 'used',
    label: 'Used',
    tools: [
      {
        name: 'Python',
        story: `
          Python was the first programming language I was formally taught,
          and I've written enough scripts, automation
          and fairly substantial data-processing code with it to know that
          I can use it.
          I just rarely want to:
          dynamic typing, indentation-as-syntax and parts of its tooling
          have never matched how I like software to feel.
        `,
      },
      {
        name: 'Personal Knowledge Management',
        story: `
          I spent a large part of my first two university years trying to
          organise knowledge properly, eventually building an Obsidian system
          around atomic Notes, Concepts and higher-level Topics.
          The system is gone, but the lesson stayed:
          the more aggressively information is classified,
          the easier it is to flatten the context that originally gave it meaning.
        `,
        joke: true,
      },
      {
        name: 'Writing',
        story: `
          I used to write more frequently, mostly personal and reflective essays
          rather than technical pieces.
          Woolf gave me an interest in stream-of-consciousness,
          Shi Tiesheng pushed me towards plainer and more restrained prose,
          while Camus affected the questions I ask more than the sentences I write.
        `,
        joke: true,
      },
      {
        name: 'Minecraft',
        story: `
          I've been playing Minecraft since the 1.7 era,
          almost entirely in survival.
          I'm much more interested in building believable spaces, farming and
          slow modded play than in redstone,automation and competitive PvP.
        `,
        joke: true,
      },
      {
        name: 'Pour Over',
        story: `
          I started making pour-over coffee a couple of years ago,
          but never turned into much of a ceremony.
          I grind my own beans and have settled into a brewing habit
          of questionable theoretical validity;
          fortunately, my palate is not sensitive enough to file a formal complaint.
        `,
        joke: true,
      },
    ],
  },
  {
    level: 'learning',
    label: 'Learning',
    tools: [
      {
        name: 'Nuxt',
        story: `
          I found Nuxt through the wider Vue ecosystem and was drawn to things
          like auto-imports, server APIs and Nitro
          long before I actually needed most of them.
          The personal site runs on Nuxt Content now.
          I'm still learning the corners I don't touch every day.
        `,
      },
      {
        name: 'Visual Design',
        story: `
          Most of what I know about visual design still comes from taste rather
          than formal training.
          I tend towards restrained colour, grayscale, serif typography
          and small accents,
          and I'm increasingly interested in turning that intuition into systems.
        `,
        joke: true,
      },
      {
        name: 'Espresso',
        story: `
          I recently moved from occasional pour-over to making three or four
          espresso shots a day on a small home machine.
          Extraction time, ratios, distribution, tamping and milk are all still
          very much in the "learning what I'm doing" phase.
        `,
        joke: true,
      },
      {
        name: 'Podcasting',
        story: `
          I started a podcast because I wanted another medium for thinking out loud,
          but there are not many published episodes yet.
          The part I already know I enjoy is expression;
          the craft around it-better topics, scripts, editing, guests and
          perhaps video-is still something I need to build deliberately.
        `,
        joke: true,
      },
    ],
  },
  {
    level: 'curious',
    label: 'Curious',
    tools: [
      {
        name: 'iOS Development',
        story: `
          I haven't written Swift yet. I live almost entirely inside Apple's
          hardware and software ecosystem,
          and building something native for the platforms I use every day
          feels less like an "if" than a "when".
        `,
      },
      {
        name: 'Game Design',
        story: `
          What interests me about games is not engines or rendering so much
          as rules, interactions and the behaviour they produce.
          I'm especially interested in how small mechanical constraints
          can create social dynamics, mistakes, conflict and comedy between players.
        `,
        joke: true,
      },
      {
        name: 'Creative Coding',
        story: `
          I'm drawn to the point where code stops being infrastructure and
          starts producing a visual language of its own.
          Procedural graphics, strict pixel-based systems and
          generative visual elements all appeal to me,
          although for now I'm still much closer to experimenting with hand-drawn
          web details than making actual generative art.
        `,
        joke: true,
      },
    ],
  },
]

const STACK_STORY_WS_RE = /\s+/g

function stackStory(text: string): string {
  return text.replace(STACK_STORY_WS_RE, ' ').trim()
}

function stackStoryParts(text: string) {
  return stackStory(text)
    .split('`')
    .map((chunk, i) => ({
      code: i % 2 === 1,
      chunk,
    }))
}

const view = groups.map(group => ({
  ...group,
  tools: group.tools.map(tool => ({
    ...tool,
    key: `${group.level}:${tool.name}`,
    parts: stackStoryParts(tool.story),
  })),
}))

const picks = view.flatMap(group =>
  group.tools.map(tool => ({
    label: group.label,
    key: tool.key,
    tool,
  })),
)

type StackPick = (typeof picks)[number]

const firstPick = picks[0] as StackPick
const openKey = ref(firstPick.key)
const open = computed<StackPick>(() => picks.find(pick => pick.key === openKey.value) ?? firstPick)

const narrow = useMax('md')
const storyPanel = ref<HTMLElement | null>(null)
const storyMinHeight = ref<number | null>(null)

function holdStoryHeight(): void {
  const panel = storyPanel.value
  if (!panel) return
  storyMinHeight.value = Math.ceil(panel.getBoundingClientRect().height)
}

function releaseStoryHeight(): void {
  storyMinHeight.value = null
}

function selectTool(key: string): void {
  openKey.value = key
  if (!narrow.value) return
  const panel = storyPanel.value
  if (!panel) return
  const rect = panel.getBoundingClientRect()
  if (rect.top < 0 || rect.top >= window.innerHeight) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    panel.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
  }
}
</script>

<template>
  <section
    un-box-border
    un-mx-auto
    un-w="[calc(100%-3rem)] max-md:[calc(100%-2rem)]"
    un-max-w-5xl
    un-pt="[clamp(2.25rem,8vh,4.5rem)]"
    un-pb-20
  >
    <header>
      <h1
        un-m-0
        un-font-serif
        un-text="[clamp(2.2rem,4.6vw,3rem)]"
        un-font-medium
        un-tracking-tighter
        un-leading-tight
        class="text-balance"
      >
        Stack
      </h1>
      <InkRule
        seed="stack"
        un-block
        un-max-w-20
        un-mt-2.5
      />
    </header>

    <div
      un-mt-10
      un-grid
      un-items-start
      un-gap-y-8
      un-grid-cols="1 md:[minmax(0,17fr)_minmax(0,12fr)]"
      un-md:gap-x-16
      un-lg:gap-x-24
    >
      <div
        un-flex
        un-flex-col
        un-gap-6
      >
        <section
          v-for="(group, index) in view"
          :key="group.level"
          data-enter
          :style="{ '--i': index }"
          un-grid
          un-grid-cols="[5.4rem_minmax(0,1fr)] max-sm:[4rem_minmax(0,1fr)]"
          un-gap-x-4
          un-items-baseline
          un-max-sm:gap-x-3
        >
          <h2
            un-m-0
            un-pt-1.5
            un-font-mono
            un-text="[0.62rem] muted"
            un-font-normal
            un-uppercase
            un-tracking="[0.14em]"
            un-leading-none
          >
            {{ group.label }}
          </h2>
          <ul
            un-m-0
            un-flex
            un-flex-wrap
            un-list-none
            un-p-0
            un-gap-x="[1.3rem]"
          >
            <li
              v-for="tool in group.tools"
              :key="tool.key"
              un-max-w-full
            >
              <button
                type="button"
                class="reach-hit ink-host"
                :class="[
                  tool.joke ? 'italic' : null,
                  tool.key === openKey
                    ? 'text-colored-ink'
                    : tool.joke
                      ? 'text-wry hover:text-colored-ink'
                      : 'text-ink hover:text-colored-ink',
                ]"
                :aria-pressed="tool.key === openKey"
                aria-controls="stack-story"
                un-m-0
                un-max-w-full
                un-appearance-none
                un-cursor-pointer
                un-border-0
                un-bg-transparent
                un-p-0
                un-text-left
                un-font-serif
                un-text="[1.3rem]"
                un-font-normal
                un-leading-[1.5]
                un-transition-colors
                un-duration-150
                un-ease-paper
                @click="selectTool(tool.key)"
              >
                <span
                  :class="tool.joke ? 'stack-wry' : undefined"
                  :data-ink="tool.key === openKey ? 'underline' : undefined"
                  :data-hover-ink="tool.key === openKey ? undefined : 'underline'"
                >
                  {{ tool.name }}
                </span>
              </button>
            </li>
          </ul>
        </section>
      </div>

      <aside
        id="stack-story"
        ref="storyPanel"
        :style="storyMinHeight === null ? undefined : { minHeight: `${storyMinHeight}px` }"
        un-m-0
        un-pt-5
        un-pl-6
        un-border-l
        un-border-line
        un-md:sticky
        un-md:top-0
        aria-live="polite"
      >
        <Transition
          name="stack-story"
          mode="out-in"
          @before-leave="holdStoryHeight"
          @after-enter="releaseStoryHeight"
        >
          <div :key="open.key">
            <p
              un-m-0
              un-font-mono
              un-text="[0.62rem] muted"
              un-font-normal
              un-uppercase
              un-tracking="[0.14em]"
              un-leading-none
            >
              {{ open.label }}
            </p>
            <h2
              un-m-0
              un-mt-3
              un-mb-3.5
              un-font-serif
              un-text="[2rem] strong"
              un-font-normal
              un-leading-[1.1]
              un-tracking-tight
              un-italic
            >
              {{ open.tool.name }}
            </h2>
            <p
              un-m-0
              un-max-w="[36rem]"
              un-font-serif
              un-text="[1.08rem] ink"
              un-leading-[1.65]
              un-text-pretty
              data-md-content
            >
              <template
                v-for="(part, i) in open.tool.parts"
                :key="i"
              >
                <code v-if="part.code">{{ part.chunk }}</code>
                <template v-else>{{ part.chunk }}</template>
              </template>
            </p>
          </div>
        </Transition>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.stack-story-enter-active,
.stack-story-leave-active {
  transition:
    opacity 240ms var(--ease-out),
    translate 240ms var(--ease-out);
}

.stack-story-enter-from {
  opacity: 0;
  translate: 0 4px;
}

.stack-story-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .stack-story-enter-active,
  .stack-story-leave-active {
    transition: none;
  }
}

.stack-wry {
  display: inline-block;
}

@media (prefers-reduced-motion: no-preference) {
  @supports (background-clip: text) or (-webkit-background-clip: text) {
    button:is(:hover, :focus-visible) .stack-wry {
      background-image:
        linear-gradient(
          105deg,
          transparent 0 42%,
          color-mix(in oklab, var(--wry) 42%, white) 50%,
          transparent 58% 100%
        ),
        linear-gradient(var(--wry), var(--wry));
      background-size:
        240% 100%,
        100% 100%;
      background-position:
        140% 0,
        0 0;
      background-repeat: no-repeat;
      background-clip: text;
      -webkit-background-clip: text;
      color: transparent;
      -webkit-text-fill-color: transparent;
      animation: stack-wry-gleam 460ms var(--ease-out);
    }
  }
}

@keyframes stack-wry-gleam {
  from {
    background-position:
      140% 0,
      0 0;
  }

  to {
    background-position:
      -40% 0,
      0 0;
  }
}
</style>
