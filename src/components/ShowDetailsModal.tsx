import { CircleAlert, ExternalLink, LoaderCircle, Star, X } from 'lucide-react'
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { fetchShowDetails } from '../api/shows.ts'
import type { Show, ShowDetails } from '../types/show.ts'
import { DetailsPoster } from './DetailsPoster.tsx'
import { genreLabel, languageLabel, statusLabel } from './showLabels.ts'

interface ShowDetailsModalProps {
  /** The show from the selected card. Its name is used until details load. */
  show: Show
  onClose: () => void
}

type DetailsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; details: ShowDetails }

const NO_NAME = 'Без назви'

// Shows whose last request failed. It is outside the component, because the
// window loses its state when it closes.
const failedShowIds = new Set<number>()

export function ShowDetailsModal({ show, onClose }: ShowDetailsModalProps) {
  const [state, setState] = useState<DetailsState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const pressStartedOutside = useRef(false)
  const pressEndedOutside = useRef(false)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    // The browser also returns focus to the card here.
    return () => dialog?.close()
  }, [])

  useLayoutEffect(() => {
    const root = document.documentElement
    const { overflow, paddingRight } = root.style
    const scrollbarWidth = window.innerWidth - root.clientWidth

    root.style.overflow = 'hidden'
    // Keeps the page width, so the content does not move.
    if (scrollbarWidth > 0) root.style.paddingRight = `${scrollbarWidth}px`

    return () => {
      root.style.overflow = overflow
      root.style.paddingRight = paddingRight
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    // After an error, a retry or a new opening must not read the same bad
    // response from the browser cache.
    fetchShowDetails(
      show.id,
      controller.signal,
      failedShowIds.has(show.id) ? 'reload' : 'default',
    )
      .then((details) => {
        if (controller.signal.aborted) return
        failedShowIds.delete(show.id)
        setState({ status: 'success', details })
      })
      .catch(() => {
        if (controller.signal.aborted) return
        failedShowIds.add(show.id)
        setState({ status: 'error' })
      })

    return () => controller.abort()
  }, [show.id, attempt])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // A held Enter clicks again and again. The Enter that opened the window
      // or started a retry would then press the close button, which has focus
      // now.
      if (event.key === 'Enter' && event.repeat) event.preventDefault()

      // A native dialog lets Tab leave for the browser interface. Every Tab is
      // handled here, because a browser can skip some items, for example links
      // in Safari, and then focus never reaches the last one.
      if (event.key !== 'Tab') return
      event.preventDefault()

      const items = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>('button, a[href]') ??
          [],
      )
      // The index is -1 if focus is not on an item. Then Tab goes to the first
      // item and Shift+Tab to the last one.
      const index = items.findIndex((item) => item === document.activeElement)
      const previous = index > 0 ? index - 1 : items.length - 1
      const next = (index + 1) % items.length
      items[event.shiftKey ? previous : next]?.focus()
    }

    // Not on the dialog: after a click on text, focus can be on the body.
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  function handleRetry() {
    // The retry button disappears, so move focus before it is lost.
    closeButtonRef.current?.focus()
    setState({ status: 'loading' })
    setAttempt((current) => current + 1)
  }

  function handleClose() {
    // In StrictMode the close event of the first effect run comes after the
    // dialog is open again.
    if (!dialogRef.current?.open) onClose()
  }

  function handleMouseDown(event: MouseEvent) {
    pressStartedOutside.current = event.target === event.currentTarget
    pressEndedOutside.current = false
  }

  function handleMouseUp(event: MouseEvent) {
    pressEndedOutside.current = event.target === event.currentTarget
  }

  function handleClick(event: MouseEvent) {
    // A text selection that crosses the panel edge must not close the window.
    // The click target alone cannot show this: after such a drag it is the
    // dialog. The target is still needed, because a keyboard click on a button
    // has no mouse press and would use the result of an older one.
    if (
      event.target === event.currentTarget &&
      pressStartedOutside.current &&
      pressEndedOutside.current
    ) {
      dialogRef.current?.close()
    }
  }

  const name =
    (state.status === 'success' ? state.details.name : show.name) ?? NO_NAME

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onClick={handleClick}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none items-center justify-center bg-black/60 p-4 text-zinc-900 backdrop:bg-transparent open:flex md:p-8 dark:text-zinc-100"
    >
      <div className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-black/10 dark:bg-zinc-900 dark:ring-white/10">
        {/* "relative" keeps the sr-only text inside this scroll area. */}
        <div className="relative overflow-y-auto overscroll-contain">
          {/* The sticky button needs a parent as tall as all the content. */}
          <div className="p-4 md:p-6">
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="Закрити"
              onClick={() => dialogRef.current?.close()}
              className="sticky top-4 z-10 float-right md:top-6 ml-3 flex size-11 cursor-pointer items-center justify-center rounded-xl bg-white text-zinc-600 ring-1 ring-black/10 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:bg-zinc-900 dark:text-zinc-400 dark:ring-white/10 dark:hover:text-zinc-100 dark:focus-visible:outline-amber-400"
            >
              <X aria-hidden="true" className="size-5" />
            </button>

            <h2
              id={titleId}
              className="min-h-11 pt-1 text-2xl font-bold wrap-break-word md:text-3xl"
            >
              {name}
            </h2>

            <div className="clear-both pt-4">
              {state.status === 'loading' && (
                <div
                  role="status"
                  className="flex min-h-64 flex-col items-center justify-center gap-3 text-center text-zinc-600 dark:text-zinc-400"
                >
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-10 animate-spin"
                  />
                  <p>Завантажуємо інформацію…</p>
                </div>
              )}

              {state.status === 'error' && (
                <div className="flex min-h-64 flex-col items-center justify-center gap-4 text-center">
                  <div role="alert" className="flex flex-col items-center gap-3">
                    <CircleAlert
                      aria-hidden="true"
                      className="size-10 text-red-600 dark:text-red-400"
                    />
                    <p className="text-lg font-medium">
                      Не вдалося завантажити інформацію про серіал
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

              {state.status === 'success' && (
                <DetailsContent name={name} details={state.details} />
              )}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  )
}

function formatRuntime({ runtime, averageRuntime }: ShowDetails): string {
  if (runtime !== null) return `${runtime} хв`
  if (averageRuntime !== null) return `у середньому ${averageRuntime} хв`
  return 'Тривалість невідома'
}

function DetailsContent({
  name,
  details,
}: {
  name: string
  details: ShowDetails
}) {
  const { genres, status, language, summary, url } = details
  const rating = details.rating?.average ?? null

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <DetailsPoster
        name={name}
        medium={details.image?.medium ?? null}
        original={details.image?.original ?? null}
      />

      <div className="flex min-w-0 flex-col gap-6">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Fact label="Рейтинг">
            {rating === null ? (
              'Немає рейтингу'
            ) : (
              <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400">
                <Star aria-hidden="true" className="size-4 fill-current" />
                {rating.toFixed(1)}
              </span>
            )}
          </Fact>
          <Fact label="Рік прем'єри">
            {details.premiered?.slice(0, 4) ?? 'Рік невідомий'}
          </Fact>
          <Fact label="Статус">
            {status === null ? 'Статус невідомий' : statusLabel(status)}
          </Fact>
          <Fact label="Тривалість серії">{formatRuntime(details)}</Fact>
          <Fact label="Мова">
            {language === null ? 'Мова невідома' : languageLabel(language)}
          </Fact>
          <Fact label="Жанри">
            {genres.length === 0
              ? 'Жанри не вказані'
              : genres.map(genreLabel).join(', ')}
          </Fact>
        </dl>

        <section>
          <h3 className="mb-2 text-lg font-semibold">Опис</h3>
          {summary.length === 0 ? (
            <p className="text-zinc-600 dark:text-zinc-400">Опис відсутній</p>
          ) : (
            <div className="flex flex-col gap-3 leading-relaxed wrap-break-word whitespace-pre-line">
              {summary.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          )}
        </section>

        {url === null ? (
          <p className="text-zinc-600 dark:text-zinc-400">
            Посилання недоступне
          </p>
        ) : (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 self-start rounded font-medium underline underline-offset-4 hover:text-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:hover:text-zinc-300 dark:focus-visible:outline-amber-400"
          >
            Сторінка на TVmaze
            <ExternalLink aria-hidden="true" className="size-4" />
            <span className="sr-only">(відкриється в новій вкладці)</span>
          </a>
        )}
      </div>
    </div>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-zinc-600 dark:text-zinc-400">{label}</dt>
      <dd className="font-medium wrap-break-word">{children}</dd>
    </div>
  )
}
