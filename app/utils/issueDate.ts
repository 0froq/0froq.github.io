const DATE_REGEX = /(\d{4})-(\d{2})-(\d{2})/

export function issueDate(value?: string): string {
  if (!value) return ''
  const match = value.match(DATE_REGEX)
  if (match) return `${match[1]}/${match[2]}/${match[3]}`
  return value
}

export function issueDateStamp(value?: string): string {
  return value?.match(DATE_REGEX)?.slice(1, 4).join('') ?? ''
}

export function issueTouchedDate(entry: { created?: string; last_modified?: string }): string {
  const touched = issueDate(entry.last_modified)
  if (!touched) return ''
  if (issueDateStamp(entry.last_modified) === issueDateStamp(entry.created)) return ''
  return touched
}

export function issueMonthDay(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${month} / ${day}`
}
