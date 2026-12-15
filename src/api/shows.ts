import type { Show } from '../types/show.ts'

const SHOWS_URL = 'https://api.tvmaze.com/shows?page=0'
// The API has no page size parameter, so the list is cut on the client.
const SHOWS_LIMIT = 20
const SEARCH_URL = 'https://api.tvmaze.com/search/shows'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function toText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null
}

/** Returns null without a valid id. Other invalid fields become null. */
function parseShow(value: unknown): Show | null {
  if (!isRecord(value)) return null

  const { id, name, premiered, rating, image } = value
  if (typeof id !== 'number' || !Number.isInteger(id)) return null

  const premieredText = toText(premiered)
  const average = isRecord(rating) ? rating.average : null

  return {
    id,
    name: toText(name),
    premiered:
      premieredText && /^\d{4}-\d{2}-\d{2}$/.test(premieredText)
        ? premieredText
        : null,
    rating: {
      average:
        typeof average === 'number' && Number.isFinite(average) ? average : null,
    },
    image: { medium: isRecord(image) ? toText(image.medium) : null },
  }
}

/** Counts fields that had a value but were rejected. Absent or null is valid. */
function countInvalidFields(raw: Record<string, unknown>, show: Show): number {
  const { name, premiered, rating, image } = raw
  const fields = [
    [name, show.name],
    [premiered, show.premiered],
    [isRecord(rating) ? rating.average : rating, show.rating?.average],
    [isRecord(image) ? image.medium : image, show.image?.medium],
  ]

  return fields.filter(([before, after]) => before != null && after == null)
    .length
}

async function fetchArray(
  url: string,
  signal: AbortSignal,
  cache: RequestCache,
): Promise<unknown[]> {
  const response = await fetch(url, { signal, cache })

  if (!response.ok) {
    throw new Error(`TVmaze request failed with status ${response.status}`)
  }

  const data: unknown = await response.json()
  if (!Array.isArray(data)) {
    throw new Error('TVmaze response is not an array')
  }

  return data
}

function parseShows(data: unknown[]): Show[] {
  const shows: Show[] = []
  let invalidFields = 0
  for (const item of data) {
    const show = parseShow(item)
    if (!show || !isRecord(item)) continue
    shows.push(show)
    invalidFields += countInvalidFields(item, show)
  }

  const skippedItems = data.length - shows.length
  if (skippedItems > 0 || invalidFields > 0) {
    console.warn(
      `TVmaze response has invalid data: ${skippedItems} skipped items, ${invalidFields} invalid fields`,
    )
  }

  // An unreadable response is an error, not an empty catalog.
  if (data.length > 0 && shows.length === 0) {
    throw new Error('TVmaze response has no valid shows')
  }

  return shows
}

export async function fetchShows(
  signal: AbortSignal,
  cache: RequestCache = 'default',
): Promise<Show[]> {
  const data = await fetchArray(SHOWS_URL, signal, cache)
  return parseShows(data).slice(0, SHOWS_LIMIT)
}

export async function searchShows(
  query: string,
  signal: AbortSignal,
  cache: RequestCache = 'default',
): Promise<Show[]> {
  const url = `${SEARCH_URL}?q=${encodeURIComponent(query)}`
  const data = await fetchArray(url, signal, cache)
  // Search results wrap each show: { score, show }.
  return parseShows(data.map((item) => (isRecord(item) ? item.show : item)))
}
