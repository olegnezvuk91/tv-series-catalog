import type { Show, ShowDetails } from '../types/show.ts'
import { summaryToParagraphs } from './summary.ts'

const SHOWS_URL = 'https://api.tvmaze.com/shows?page=0'
// The API has no page size parameter, so the list is cut on the client.
const SHOWS_LIMIT = 20
const SEARCH_URL = 'https://api.tvmaze.com/search/shows'
const DETAILS_URL = 'https://api.tvmaze.com/shows'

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

async function fetchJson(
  url: string,
  signal: AbortSignal,
  cache: RequestCache,
): Promise<unknown> {
  const response = await fetch(url, { signal, cache })

  if (!response.ok) {
    throw new Error(`TVmaze request failed with status ${response.status}`)
  }

  return response.json()
}

async function fetchArray(
  url: string,
  signal: AbortSignal,
  cache: RequestCache,
): Promise<unknown[]> {
  const data = await fetchJson(url, signal, cache)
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

function toMinutes(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : null
}

/** Accepts only tvmaze.com links, so "javascript:" and other sites are out. */
function toTvmazeUrl(value: unknown): string | null {
  const text = toText(value)
  if (!text) return null

  try {
    const { protocol, hostname, href } = new URL(text)
    const isWeb = protocol === 'https:' || protocol === 'http:'
    const isTvmaze =
      hostname === 'tvmaze.com' || hostname.endsWith('.tvmaze.com')
    return isWeb && isTvmaze ? href : null
  } catch {
    // Not a valid URL. URL.canParse is missing in some supported browsers.
    return null
  }
}

function parseShowDetails(raw: unknown, id: number): ShowDetails {
  const show = parseShow(raw)
  if (!show || !isRecord(raw) || show.id !== id) {
    throw new Error('TVmaze response is not the requested show')
  }

  const { image, genres, summary } = raw
  const rawGenres: unknown[] = Array.isArray(genres) ? genres : []
  const summaryText = toText(summary)
  const original = isRecord(image) ? toText(image.original) : null

  const details: ShowDetails = {
    ...show,
    image: { medium: show.image?.medium ?? null, original },
    genres: rawGenres.map(toText).filter((genre) => genre !== null),
    status: toText(raw.status),
    language: toText(raw.language),
    runtime: toMinutes(raw.runtime),
    averageRuntime: toMinutes(raw.averageRuntime),
    summary: summaryText ? summaryToParagraphs(summaryText) : [],
    url: toTvmazeUrl(raw.url),
  }

  const fields = [
    [isRecord(image) ? image.original : null, original],
    [genres, Array.isArray(genres) ? genres : null],
    [raw.status, details.status],
    [raw.language, details.language],
    [raw.runtime, details.runtime],
    [raw.averageRuntime, details.averageRuntime],
    [summary, summaryText],
    [raw.url, details.url],
  ]
  const invalidFields =
    countInvalidFields(raw, show) +
    fields.filter(([before, after]) => before != null && after == null).length +
    (rawGenres.length - details.genres.length)
  if (invalidFields > 0) {
    console.warn(
      `TVmaze show ${id} has invalid data: ${invalidFields} invalid fields`,
    )
  }

  return details
}

export async function fetchShowDetails(
  id: number,
  signal: AbortSignal,
  cache: RequestCache = 'default',
): Promise<ShowDetails> {
  const data = await fetchJson(`${DETAILS_URL}/${id}`, signal, cache)
  return parseShowDetails(data, id)
}
