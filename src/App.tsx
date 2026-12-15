import { CircleAlert, LoaderCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { fetchShows } from './api/shows.ts'
import { ShowCard } from './components/ShowCard.tsx'
import type { Show } from './types/show.ts'

type CatalogState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; shows: Show[] }

function App() {
  const [state, setState] = useState<CatalogState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    // A retry must not read the same bad response from the browser cache.
    fetchShows(controller.signal, attempt > 0 ? 'reload' : 'default')
      .then((shows) => {
        if (!controller.signal.aborted) setState({ status: 'success', shows })
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error' })
      })

    return () => controller.abort()
  }, [attempt])

  function handleRetry() {
    setState({ status: 'loading' })
    setAttempt((current) => current + 1)
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-4 py-6 md:px-6 md:py-10">
      <header className="mb-6 md:mb-8">
        <h1 className="text-2xl font-bold md:text-4xl">Каталог серіалів</h1>
      </header>

      <main className="flex flex-1 flex-col">
        {state.status === 'loading' && (
          <div
            role="status"
            className="flex flex-1 flex-col items-center justify-center gap-3 text-zinc-400"
          >
            <LoaderCircle aria-hidden="true" className="size-10 animate-spin" />
            <p>Завантажуємо серіали…</p>
          </div>
        )}

        {state.status === 'error' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <div role="alert" className="flex flex-col items-center gap-3">
              <CircleAlert aria-hidden="true" className="size-10 text-red-400" />
              <p className="text-lg font-medium">Не вдалося завантажити серіали</p>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="cursor-pointer rounded-lg bg-zinc-100 px-4 py-2 font-medium text-zinc-900 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Спробувати ще раз
            </button>
          </div>
        )}

        {state.status === 'success' && state.shows.length === 0 && (
          <p
            role="status"
            className="flex flex-1 items-center justify-center text-center text-zinc-400"
          >
            Серіалів не знайдено
          </p>
        )}

        {state.status === 'success' && state.shows.length > 0 && (
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5 xl:grid-cols-5 xl:gap-6">
            {state.shows.map((show) => (
              <li key={show.id}>
                <ShowCard show={show} />
              </li>
            ))}
          </ul>
        )}
      </main>

      <footer className="mt-8 text-sm text-zinc-400">
        Дані:{' '}
        <a
          href="https://www.tvmaze.com"
          className="underline underline-offset-4 hover:text-zinc-100"
        >
          TVmaze
        </a>{' '}
        (CC BY-SA)
      </footer>
    </div>
  )
}

export default App
