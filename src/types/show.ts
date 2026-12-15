/** The subset of the TVmaze show object that the catalog uses. */
export interface Show {
  id: number
  name: string | null
  /** ISO date, for example "2013-06-24". */
  premiered: string | null
  rating: { average: number | null } | null
  image: { medium: string | null } | null
}

/** The full information that the details window shows. */
export interface ShowDetails extends Show {
  image: { medium: string | null; original: string | null } | null
  genres: string[]
  status: string | null
  language: string | null
  /** Episode length in minutes. */
  runtime: number | null
  averageRuntime: number | null
  /** Plain text paragraphs, without HTML. */
  summary: string[]
  /** The show page on tvmaze.com. */
  url: string | null
}
