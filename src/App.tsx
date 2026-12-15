import { CircleAlert, LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { fetchShows, searchShows } from './api/shows.ts'
import { SearchField } from './components/SearchField.tsx'
import { ShowCard } from './components/ShowCard.tsx'
import { ShowDetailsModal } from './components/ShowDetailsModal.tsx'
import { ThemeToggle } from './components/ThemeToggle.tsx'
import type { Show } from './types/show.ts'

type CatalogState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; shows: Show[] }

interface SearchRequest {
  /** Unique for each query change and retry, because a query can repeat. */
  id: number
  query: string
}

interface SearchResult {
  requestId: number
  state: CatalogState
}

const SEARCH_DEBOUNCE_MS = 300

// Queries whose last request failed. The key is the exact text that goes to
// the API, so it matches one URL and one browser cache entry.
const failedQueries = new Set<string>()

function App() {
  const [catalog, setCatalog] = useState<CatalogState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [searchText, setSearchText] = useState('')
  const [request, setRequest] = useState<SearchRequest>({ id: 0, query: '' })
  const [result, setResult] = useState<SearchResult | null>(null)
  const [selectedShow, setSelectedShow] = useState<Show | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    // A retry must not read the same bad response from the browser cache.
    fetchShows(controller.signal, attempt > 0 ? 'reload' : 'default')
      .then((shows) => {
        if (!controller.signal.aborted) setCatalog({ status: 'success', shows })
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalog({ status: 'error' })
      })

    return () => controller.abort()
  }, [attempt])

  useEffect(() => {
    const { id, query } = request
    if (query === '') return

    const controller = new AbortController()

    function finish(state: CatalogState) {
      if (controller.signal.aborted) return
      if (state.status === 'error') failedQueries.add(query)
      else failedQueries.delete(query)
      setResult({ requestId: id, state })
    }

    const timer = setTimeout(() => {
      // After an error, a retry or the same text typed again must not read the
      // same bad response from the browser cache.
      const cache = failedQueries.has(query) ? 'reload' : 'default'
      searchShows(query, controller.signal, cache)
        .then((shows) => finish({ status: 'success', shows }))
        .catch(() => finish({ status: 'error' }))
    }, SEARCH_DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [request])

  function handleSearchChange(text: string) {
    const query = text.trim()
    setSearchText(text)
    setRequest((current) =>
      current.query === query
        ? current
        : { id: current.id + 1, query },
    )
  }

  function handleRetry() {
    if (isSearching) {
      setRequest((current) => ({ ...current, id: current.id + 1 }))
      return
    }

    setCatalog({ status: 'loading' })
    setAttempt((current) => current + 1)
  }

  const isSearching = request.query !== ''
  const searchState: CatalogState =
    result?.requestId === request.id ? result.state : { status: 'loading' }
  const state = isSearching ? searchState : catalog

  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-4 py-6 md:px-6 md:py-10">
      <header className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-center md:justify-between md:gap-6">
        <h1 className="text-2xl font-bold md:shrink-0 md:text-4xl">
          Каталог серіалів
        </h1>
        <div className="flex w-full items-center gap-3 md:max-w-md">
          <SearchField value={searchText} onChange={handleSearchChange} />
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        {state.status === 'loading' && (
          <div
            role="status"
            className="flex flex-1 flex-col items-center justify-center gap-3 text-zinc-600 dark:text-zinc-400"
          >
            <LoaderCircle aria-hidden="true" className="size-10 animate-spin" />
            <p>{isSearching ? 'Шукаємо серіали…' : 'Завантажуємо серіали…'}</p>
          </div>
        )}

        {state.status === 'error' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <div role="alert" className="flex flex-col items-center gap-3">
              <CircleAlert
                aria-hidden="true"
                className="size-10 text-red-600 dark:text-red-400"
              />
              <p className="text-lg font-medium">
                {isSearching
                  ? 'Не вдалося виконати пошук'
                  : 'Не вдалося завантажити серіали'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="cursor-pointer rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white dark:focus-visible:outline-amber-400"
            >
              Спробувати ще раз
            </button>
          </div>
        )}

        {state.status === 'success' && state.shows.length === 0 && (
          <p
            role="status"
            className="flex flex-1 items-center justify-center text-center text-zinc-600 dark:text-zinc-400"
          >
            Серіалів не знайдено
          </p>
        )}

        {state.status === 'success' && state.shows.length > 0 && (
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5 xl:grid-cols-5 xl:gap-6">
            {state.shows.map((show) => (
              <li key={show.id}>
                <ShowCard show={show} onOpen={setSelectedShow} />
              </li>
            ))}
          </ul>
        )}
      </main>

      <footer className="mt-8 text-sm text-zinc-600 dark:text-zinc-400">
        Дані:{' '}
        <a
          href="https://www.tvmaze.com"
          className="underline underline-offset-4 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          TVmaze
        </a>{' '}
        (CC BY-SA)
      </footer>

      {selectedShow && (
        <ShowDetailsModal
          key={selectedShow.id}
          show={selectedShow}
          onClose={() => setSelectedShow(null)}
        />
      )}
    </div>
  )
}

export default App
