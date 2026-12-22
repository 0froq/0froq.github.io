<script setup lang="ts">
import { SITE_DESCRIPTION, SITE_NAME } from '~/utils/siteConstants'

const { data: page } = await useAsyncData('home', () => {
  return queryCollection('home').first()
})

const files = useRuntimeConfig().public.publicFiles
const override = computed(() => contentOgOverride(page.value, 'home', files))
if (override.value === undefined) {
  defineOgImage(
    ogComponentName(page.value),
    {
      title: () => paperFields(page.value).title || SITE_NAME,
      description: () => paperFields(page.value, SITE_DESCRIPTION).description,
      // The home card draws the site's opening prose instead of a title.
      home: () => true,
      evergreen: () => paperFields(page.value).evergreen,
      created: () => paperFields(page.value).created,
      updated: () => paperFields(page.value).updated,
      words: () => paperFields(page.value).words,
      ...ogExtraProps(page.value),
    },
    {
      alt: () => paperFields(page.value).title || SITE_NAME,
    },
  )
}
useShareCard({
  title: () => paperFields(page.value).title || SITE_NAME,
  description: () => paperFields(page.value, SITE_DESCRIPTION).description,
  image: () => (override.value === undefined ? false : override.value),
})

const routes = publicationSections.map(section => ({
  to: `/${section.slug}`,
  label: section.label,
  note: section.note,
  ink: section.ink,
}))

routes.push({
  to: `https://gallery.froq.me`,
  label: 'Gallery',
  note: '',
  ink: 'underline',
})
</script>

<template>
  <HomeSheet
    :page="page"
    :routes="routes"
  />
</template>
