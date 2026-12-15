import type { OgCovers } from '~/types/og-covers'

/**
 * Watermark and palette the paper card reads. Colors default to the site tokens inside
 * `app/components/OgImage/Paper.takumi.vue`, so only what a site wants to differ belongs here.
 */
const ogCovers: OgCovers = {
  mark: 'froQ',
}

export default defineAppConfig({ ogCovers })
