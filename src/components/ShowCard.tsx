import { ImageOff, Star } from 'lucide-react'
import { useState, type KeyboardEvent, type MouseEvent } from 'react'
import type { Show } from '../types/show.ts'

interface ShowCardProps {
  show: Show
  onOpen: (show: Show) => void
}

export function ShowCard({ show, onOpen }: ShowCardProps) {
  const [posterFailed, setPosterFailed] = useState(false)

  const name = show.name || 'Без назви'
  const year = show.premiered?.slice(0, 4) || 'Рік невідомий'
  const rating = show.rating?.average ?? null
  const posterUrl = show.image?.medium

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    // Safari does not focus a clicked button. The details window needs it to
    // return focus to this card.
    event.currentTarget.focus({ preventScroll: true })
    onOpen(show)
  }

  function handleKeyDown(event: KeyboardEvent) {
    // A held Enter clicks again and again. After it closes the details window,
    // focus is back here and the window would open again.
    if (event.key === 'Enter' && event.repeat) event.preventDefault()
  }

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-xl bg-white ring-1 ring-black/10 hover:ring-black/30 has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-offset-2 has-[button:focus-visible]:outline-amber-700 dark:bg-zinc-900 dark:ring-white/10 dark:hover:ring-white/30 dark:has-[button:focus-visible]:outline-amber-400">
      <div className="aspect-210/295 bg-zinc-200 dark:bg-zinc-800">
        {posterUrl && !posterFailed ? (
          <img
            src={posterUrl}
            alt={`Постер серіалу «${name}»`}
            loading="lazy"
            className="size-full object-cover"
            onError={() => setPosterFailed(true)}
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 p-2 text-center text-sm text-zinc-600 dark:text-zinc-400">
            <ImageOff aria-hidden="true" className="size-10" />
            <span>Немає постера</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <h2 className="font-semibold" title={name}>
          {/* The ::after layer makes the whole card clickable. */}
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={handleClick}
            onKeyDown={handleKeyDown}
            className="block w-full cursor-pointer text-left outline-none after:absolute after:inset-0"
          >
            <span className="line-clamp-2 wrap-break-word">{name}</span>
          </button>
        </h2>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
          <span>{year}</span>
          {rating === null ? (
            <span>Немає рейтингу</span>
          ) : (
            <span className="flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
              <Star aria-hidden="true" className="size-4 fill-current" />
              <span className="sr-only">Рейтинг: </span>
              {rating.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
