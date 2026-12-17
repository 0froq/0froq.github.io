<script setup lang="ts">
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    entry: LayerEntry
    /** `title` pins the pointer to the first line; default is the row midline. */
    arrow?: 'mid' | 'title'
    /** Open the article straight away instead of hovering or pinning a peek card. */
    direct?: boolean
  }>(),
  {
    arrow: 'mid',
    direct: false,
  },
)

const peek = usePublicationPeek()
const route = useRoute()
const { remember } = useIssueArticleReturn()

function onEnter() {
  if (!props.direct) peek.hover(props.entry)
}

function onLeave() {
  if (!props.direct) peek.leave()
}

function onClick(event: MouseEvent) {
  if (!props.direct) {
    peek.activate(props.entry, event)
    return
  }
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  remember(route.fullPath)
}
</script>

<template>
  <a
    v-bind="$attrs"
    un-relative
    un-p-block-2
    un-pl-12
    un-pr-4
    :href="props.entry.path"
    :data-void="props.entry.status === 'void' ? '' : undefined"
    :data-rest="!props.direct && peek.isShown(props.entry) ? '' : undefined"
    :data-pin="!props.direct && peek.isPinned(props.entry) ? '' : undefined"
    un-focus-visible="outline outline-1 outline-colored-ink outline-offset-[3px]"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
    @focusin="onEnter"
    @focusout="onLeave"
    @click="onClick"
  >
    <span
      class="entry-link__arrow"
      aria-hidden="true"
      :class="
        arrow === 'title'
          ? 'top-2 translate-y-[0.2rem] md:translate-y-[0.35rem]'
          : 'top-1/2 -translate-y-1/2'
      "
      un-absolute
      un-left-0
      un-pointer-events-none
      un-text-colored-ink
    >
      <InkPointer
        :seed="props.entry.path"
        dir="left"
        size="lg"
        pace="fast"
        :drawn="!props.direct && peek.isPinned(props.entry)"
      />
    </span>
    <slot
      :shown="peek.isShown(props.entry)"
      :pinned="peek.isPinned(props.entry)"
    />
  </a>
</template>

<style scoped>
.entry-link {
  position: relative;
  padding-block: 0.4rem;
  padding-left: 3.25rem;
}

.entry-link[data-pin]:focus-visible {
  outline: none;
}
</style>
