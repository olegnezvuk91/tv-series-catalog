/** The subset of the TVmaze show object that the catalog uses. */
export interface Show {
  id: number
  name: string | null
  /** ISO date, for example "2013-06-24". */
  premiered: string | null
  rating: { average: number | null } | null
  image: { medium: string | null } | null
}
