export async function usePublicationSectionEntries(section: string) {
  const { data } = await useAsyncData(
    () => `publication-section:${section}`,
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
        .filter(entry => isPublicationEntry(entry.path, section))
        .map(entry => toLayerEntry(entry))
    },
  )
  return data
}
