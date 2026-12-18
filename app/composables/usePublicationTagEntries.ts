export function usePublicationTagEntries() {
  return useAsyncData('publication-tag-entries', async () => {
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
      .filter(entry =>
        publicationSections.some(section => isPublicationEntry(entry.path, section.slug)),
      )
      .map(entry => toLayerEntry(entry))
  })
}
