<script setup lang="ts">
const props = defineProps<{
  section: string
}>()

const route = useRoute()
const isArticle = computed(() => {
  const slug = route.params.slug
  return Array.isArray(slug) ? slug.filter(Boolean).length > 0 : Boolean(slug)
})
const definition = computed(() => findPublicationSection(props.section))

if (!definition.value) {
  throw createError({ statusCode: 404, statusMessage: 'Publication section not found' })
}

const room = computed((): PublicationRoom => {
  const slug = definition.value!.slug
  switch (slug) {
    case 'essays':
    case 'manuscript':
    case 'cabinet':
      return slug
    default: {
      const _never: never = slug
      return _never
    }
  }
})

const { data: entries } = await useAsyncData(
  () => `publication-section:${props.section}`,
  async () => {
    const all = await queryCollection('publication')
      .select(
        'path',
        'title',
        'created',
        'last_modified',
        'status',
        'locale',
        'description',
        'kind',
        'body',
      )
      .order('created', 'DESC')
      .all()
    return all
      .filter(entry => isPublicationEntry(entry.path, props.section))
      .map(entry => toLayerEntry(entry))
  },
)

const visibleEntries = computed(() => entries.value ?? [])

useSeoMeta({
  title: () => (isArticle.value ? undefined : (definition.value?.label ?? SITE_NAME)),
  ogTitle: () => (isArticle.value ? undefined : (definition.value?.label ?? SITE_NAME)),
  twitterTitle: () => (isArticle.value ? undefined : (definition.value?.label ?? SITE_NAME)),
  description: () => (isArticle.value ? undefined : definition.value?.note),
  ogDescription: () => (isArticle.value ? undefined : definition.value?.note),
  twitterDescription: () => (isArticle.value ? undefined : definition.value?.note),
  ogType: () => (isArticle.value ? undefined : 'website'),
})

onBeforeUnmount(releaseIssueSheetChrome)
</script>

<template>
  <Transition
    name="issue-sheet"
    mode="out-in"
    @after-leave="releaseIssueSheetChrome"
  >
    <div
      v-if="isArticle"
      :key="route.path"
      un-min-w-0
    >
      <NuxtPage />
    </div>
    <PublicationEssaysIndex
      v-else-if="room === 'essays'"
      key="essays"
      :items="visibleEntries"
    />
    <PublicationManuscriptIndex
      v-else-if="room === 'manuscript'"
      key="manuscript"
      :items="visibleEntries"
    />
    <PublicationCabinetIndex
      v-else-if="room === 'cabinet'"
      key="cabinet"
      :items="visibleEntries"
    />
  </Transition>
</template>
