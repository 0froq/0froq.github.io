/** Paper card palette, set in `app.config` under `ogCovers.colors`. */
export interface OgCoversColors {
  title?: string
  ink?: string
  paper?: string
  border?: string
  mark?: string
  meta?: string
  evergreen?: string
}

/** What the paper card reads from `app.config`. The layer ships no defaults of its own. */
export interface OgCovers {
  /** Bottom-right watermark text. */
  mark?: string
  colors?: OgCoversColors
}

declare module 'nuxt/schema' {
  interface AppConfigInput {
    ogCovers?: OgCovers
  }
}
